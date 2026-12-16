import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { APP_KEYWORDS, isHallucination } from './transcript-filter';
import { buildWav, parseWav, voiceprintClip } from './wav';

const API = 'https://api.openai.com/v1';
/** OpenAI accepts 2–10 s reference clips for a known speaker. */
const VOICEPRINT_MAX_S = 9.5;
const VOICEPRINT_MIN_SPEECH_S = 2.5;
const KNOWN_SPEAKER = 'user';

const PIN_FORMAT = /^\d{4,8}$/;
const MAX_PIN_FAILS = 5;
const PIN_LOCK_MS = 5 * 60_000;

/** Opens the voiceprint lock: its code, or the account password if forgotten. */
export interface UnlockSecret {
  pin?: string;
  password?: string;
}

export interface SttResult {
  text: string;
  raw_text: string;
  confidence: number | null;
  language: string;
  /** off = plain transcription, profile = matched against the voiceprint. */
  speaker_focus: 'off' | 'profile' | 'no_speech';
  speaker_rejected: boolean;
}

/**
 * Speech in and out through OpenAI: transcription (gpt-transcribe), the
 * spoken replies (TTS) and "listen only to me" (speaker diarization with the
 * user's voiceprint as a known speaker).
 */
@Injectable()
export class OpenAiAudioService {
  private readonly logger = new Logger(OpenAiAudioService.name);
  private readonly apiKey: string;
  private readonly transcribeModel: string;
  private readonly diarizeModel: string;
  private readonly ttsModel: string;
  private readonly ttsVoice: string;
  private vocabulary: { words: string[]; at: number } | null = null;

  constructor(
    config: ConfigService,
    private prisma: PrismaService,
  ) {
    this.apiKey = config.get('OPENAI_API_KEY', '').trim();
    this.transcribeModel = config.get('OPENAI_TRANSCRIBE_MODEL', 'gpt-transcribe');
    this.diarizeModel = config.get('OPENAI_DIARIZE_MODEL', 'gpt-4o-transcribe-diarize');
    this.ttsModel = config.get('OPENAI_TTS_MODEL', 'gpt-4o-mini-tts');
    this.ttsVoice = config.get('OPENAI_TTS_VOICE', 'marin');
  }

  private get headers() {
    if (!this.apiKey) {
      throw new ServiceUnavailableException('مفتاح OpenAI غير موجود في إعدادات الخادم');
    }
    return { Authorization: `Bearer ${this.apiKey}` };
  }

  async transcribe(file: Express.Multer.File, userId: string): Promise<SttResult> {
    const voiceprint = await this.prisma.voicePrint.findUnique({ where: { userId } });
    if (voiceprint) {
      try {
        return await this.transcribeOnlyUser(file, voiceprint.audio);
      } catch (err) {
        // The diarization model is scheduled for retirement; plain
        // transcription is better than no transcription.
        this.logger.warn(`Voiceprint transcription failed, falling back: ${describe(err)}`);
      }
    }

    const form = this.audioForm(file, this.transcribeModel);
    form.append('languages[]', 'ar');
    for (const word of await this.keywords()) form.append('keywords[]', word);
    const data = await this.post<{ text?: string }>('/audio/transcriptions', form);
    return this.result(data.text ?? '', 'off');
  }

  /** Transcribes, keeping only what the enrolled user said. */
  private async transcribeOnlyUser(
    file: Express.Multer.File,
    reference: Uint8Array,
  ): Promise<SttResult> {
    const form = this.audioForm(file, this.diarizeModel);
    form.append('response_format', 'diarized_json');
    form.append('chunking_strategy', 'auto');
    form.append('known_speaker_names[]', KNOWN_SPEAKER);
    form.append(
      'known_speaker_references[]',
      `data:audio/wav;base64,${Buffer.from(reference).toString('base64')}`,
    );
    const data = await this.post<{
      text?: string;
      segments?: Array<{ speaker?: string; text?: string }>;
    }>('/audio/transcriptions', form);
    const segments = data.segments ?? [];
    const mine = segments
      .filter((s) => s.speaker === KNOWN_SPEAKER)
      .map((s) => (s.text ?? '').trim())
      .filter(Boolean)
      .join(' ');
    const someoneSpoke = segments.some((s) => (s.text ?? '').trim());
    const result = this.result(mine, 'profile');
    result.raw_text = data.text ?? '';
    result.speaker_rejected = !mine && someoneSpoke;
    return result;
  }

  private result(text: string, focus: 'off' | 'profile'): SttResult {
    const raw = text.trim();
    const clean = isHallucination(raw, APP_KEYWORDS) ? '' : raw;
    return {
      text: clean,
      raw_text: raw,
      confidence: null,
      language: 'ar',
      speaker_focus: clean ? focus : 'no_speech',
      speaker_rejected: false,
    };
  }

  /** App words plus the real customer and product names, so names are spelled right. */
  private async keywords(): Promise<string[]> {
    if (this.vocabulary && Date.now() - this.vocabulary.at < 60_000) {
      return this.vocabulary.words;
    }
    const [customers, products] = await Promise.all([
      this.prisma.customer.findMany({ select: { name: true }, take: 60 }),
      this.prisma.product.findMany({ select: { name: true }, take: 60 }),
    ]);
    const words = [
      ...APP_KEYWORDS,
      ...customers.map((c) => c.name),
      ...products.map((p) => p.name),
    ]
      // Keywords must be single-line and free of angle brackets.
      .map((w) => w.replace(/[<>\r\n]/g, ' ').trim())
      .filter(Boolean);
    this.vocabulary = { words: [...new Set(words)], at: Date.now() };
    return this.vocabulary.words;
  }

  async speak(text: string, speed = 1): Promise<Buffer> {
    const { data } = await axios
      .post<ArrayBuffer>(
        `${API}/audio/speech`,
        {
          model: this.ttsModel,
          voice: this.ttsVoice,
          input: text.slice(0, 4000),
          instructions:
            'تحدث باللغة العربية الفصحى بنطق واضح وبنبرة ودودة وهادئة، كمساعد يساعد شخصاً من ذوي الإعاقة.',
          speed: Math.min(4, Math.max(0.25, speed)),
          response_format: 'mp3',
        },
        { headers: this.headers, responseType: 'arraybuffer', timeout: 30000 },
      )
      .catch((err: unknown) => {
        throw this.fail('TTS', err);
      });
    return Buffer.from(data);
  }

  /**
   * The lock is checked here, not in the app, so nobody holding the phone can
   * remove or replace the voiceprint. 403, never 401: the app signs out on 401.
   */
  async unlockVoiceprint(userId: string, secret: UnlockSecret) {
    const found = await this.prisma.voicePrint.findUnique({
      where: { userId },
      include: { user: { select: { password: true } } },
    });
    if (!found) return { ok: true };
    if (found.lockedUntil && found.lockedUntil > new Date()) {
      throw new ForbiddenException('محاولات كثيرة خاطئة. انتظر خمس دقائق ثم حاول.');
    }

    let opened = false;
    if (secret.pin && found.pinHash) {
      opened = await bcrypt.compare(secret.pin, found.pinHash);
    } else if (secret.password) {
      opened = await bcrypt.compare(secret.password, found.user.password);
    } else {
      throw new ForbiddenException(
        found.pinHash
          ? 'أدخل رمز القفل'
          : 'هذه البصمة بلا رمز قفل. أدخل كلمة مرور الحساب.',
      );
    }

    if (!opened) {
      const { pinFails } = await this.prisma.voicePrint.update({
        where: { userId },
        data: { pinFails: { increment: 1 } },
      });
      if (pinFails >= MAX_PIN_FAILS) {
        await this.prisma.voicePrint.update({
          where: { userId },
          data: { pinFails: 0, lockedUntil: new Date(Date.now() + PIN_LOCK_MS) },
        });
      }
      throw new ForbiddenException(
        secret.pin ? 'رمز القفل غير صحيح' : 'كلمة المرور غير صحيحة',
      );
    }
    await this.prisma.voicePrint.update({
      where: { userId },
      data: { pinFails: 0, lockedUntil: null },
    });
    return { ok: true };
  }

  /** [newPin] is needed the first time, or to change the code. */
  async enroll(
    userId: string,
    audio: Buffer,
    secret: UnlockSecret,
    newPin?: string,
  ) {
    const existing = await this.prisma.voicePrint.findUnique({
      where: { userId },
      select: { pinHash: true },
    });
    if (existing) await this.unlockVoiceprint(userId, secret);
    if (newPin ? !PIN_FORMAT.test(newPin) : !existing?.pinHash) {
      throw new BadRequestException('رمز القفل يجب أن يكون من 4 إلى 8 أرقام');
    }
    const pinHash = newPin ? await bcrypt.hash(newPin, 10) : existing?.pinHash;
    const pcm = parseWav(audio);
    if (!pcm) {
      throw new BadRequestException('يجب أن يكون التسجيل بصيغة WAV');
    }
    const { clip, speechSeconds } = voiceprintClip(pcm, VOICEPRINT_MAX_S);
    if (speechSeconds < VOICEPRINT_MIN_SPEECH_S) {
      return { ok: false, speech_seconds: Number(speechSeconds.toFixed(2)) };
    }
    const wav = buildWav(clip);
    await this.prisma.voicePrint.upsert({
      where: { userId },
      update: { audio: wav, pinHash, createdAt: new Date() },
      create: { userId, audio: wav, pinHash },
    });
    return { ok: true, speech_seconds: Number(speechSeconds.toFixed(2)) };
  }

  async voiceprintStatus(userId: string) {
    const found = await this.prisma.voicePrint.findUnique({
      where: { userId },
      select: { pinHash: true },
    });
    return {
      enrolled: !!found,
      has_pin: !!found?.pinHash,
      available: !!this.apiKey,
    };
  }

  async deleteVoiceprint(userId: string, secret: UnlockSecret) {
    await this.unlockVoiceprint(userId, secret);
    const { count } = await this.prisma.voicePrint.deleteMany({ where: { userId } });
    return { deleted: count > 0 };
  }

  private audioForm(file: Express.Multer.File, model: string) {
    const form = new FormData();
    const blob = new Blob([new Uint8Array(file.buffer)], {
      type: file.mimetype || 'audio/wav',
    });
    form.append('file', blob, file.originalname || 'audio.wav');
    form.append('model', model);
    return form;
  }

  private async post<T>(path: string, form: FormData): Promise<T> {
    try {
      const { data } = await axios.post<T>(`${API}${path}`, form, {
        headers: this.headers,
        timeout: 45000,
      });
      return data;
    } catch (err) {
      throw this.fail('STT', err);
    }
  }

  private fail(what: string, err: unknown) {
    if (err instanceof ServiceUnavailableException) return err;
    this.logger.warn(`OpenAI ${what} failed: ${describe(err)}`);
    return new ServiceUnavailableException('تعذر الاتصال بخدمة الصوت في OpenAI');
  }
}

function describe(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const body = err.response?.data as unknown;
    const message =
      body instanceof ArrayBuffer || Buffer.isBuffer(body)
        ? Buffer.from(body as ArrayBuffer).toString('utf8').slice(0, 300)
        : JSON.stringify(body ?? {}).slice(0, 300);
    return `${err.response?.status ?? ''} ${message || err.message}`;
  }
  return String(err);
}
