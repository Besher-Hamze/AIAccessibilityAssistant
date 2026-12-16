import { isHallucination } from './transcript-filter';
import { buildWav, parseWav, voiceprintClip } from './wav';

/** 16 kHz mono: [silenceS] quiet, then [toneS] of a 200 Hz tone, then quiet. */
function recording(silenceS: number, toneS: number, tailS = 0.5): Buffer {
  const rate = 16000;
  const total = Math.round((silenceS + toneS + tailS) * rate);
  const data = Buffer.alloc(total * 2);
  for (let i = 0; i < total; i++) {
    const t = i / rate;
    const loud = t >= silenceS && t < silenceS + toneS;
    const v = loud ? Math.sin(2 * Math.PI * 200 * t) * 0.4 : (Math.random() - 0.5) * 0.002;
    data.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  return buildWav({ sampleRate: rate, channels: 1, bitsPerSample: 16, data });
}

describe('wav voiceprint clip', () => {
  it('parses what it builds', () => {
    const wav = parseWav(recording(0.2, 1));
    expect(wav).not.toBeNull();
    expect(wav!.sampleRate).toBe(16000);
    expect(wav!.channels).toBe(1);
  });

  it('rejects non-wav data', () => {
    expect(parseWav(Buffer.from('not a wav file at all'))).toBeNull();
  });

  it('starts near the speech and is at most the allowed length', () => {
    const pcm = parseWav(recording(3, 14))!;
    const { clip, speechSeconds } = voiceprintClip(pcm, 9.5);
    const seconds = clip.data.length / 2 / 16000;
    expect(seconds).toBeLessThanOrEqual(9.5);
    expect(seconds).toBeGreaterThan(9);
    // Leading 3 s of silence was skipped (only ~0.2 s kept before speech).
    expect(speechSeconds).toBeGreaterThan(8.5);
  });

  it('measures short speech as short', () => {
    const { speechSeconds } = voiceprintClip(parseWav(recording(1, 1.2))!, 9.5);
    expect(speechSeconds).toBeLessThan(2.5);
  });
});

describe('isHallucination', () => {
  it('catches an echo of the app vocabulary (seen on a device)', () => {
    expect(
      isHallucination(
        'الفواتير المعلقة، ملخص المحاسبة، ملخص المحاسبة، العملاء، الفواتير، المنتجات، الإعدادات، ملخص المحاسبة',
      ),
    ).toBe(true);
  });

  it('catches a looping phrase', () => {
    expect(isHallucination('شكرا لكم شكرا لكم شكرا لكم شكرا لكم')).toBe(true);
  });

  it('lets real commands through', () => {
    for (const text of [
      'افتح العملاء',
      'اعرض الفواتير المعلقة',
      'أضف عميل اسمه سارة ورقمها 0944001122',
      'افتح الفواتير المدفوعة وانزل للاخير',
      'أنشئ فاتورة لمحمد الأحمد بمنتج برنامج محاسبة كمية اثنين',
    ]) {
      expect(isHallucination(text)).toBe(false);
    }
  });
});
