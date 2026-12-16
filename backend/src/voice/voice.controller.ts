import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Request,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { IsNumber, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OpenAiAudioService } from './openai-audio.service';

class TtsDto {
  @IsString()
  @MinLength(1)
  text: string;

  @IsOptional()
  @IsNumber()
  @Min(0.25)
  @Max(4)
  speed?: number;
}

class UnlockDto {
  @IsOptional()
  @IsString()
  pin?: string;

  @IsOptional()
  @IsString()
  password?: string;
}

class EnrollDto extends UnlockDto {
  @IsOptional()
  @IsString()
  newPin?: string;
}

/** OpenAI's transcription limit; recordings from the app are far smaller. */
const audioUpload = FileInterceptor('audio', { limits: { fileSize: 25 * 1024 * 1024 } });

@Controller('voice')
@UseGuards(JwtAuthGuard)
export class VoiceController {
  constructor(private audio: OpenAiAudioService) {}

  @Post('speech-to-text')
  @UseInterceptors(audioUpload)
  speechToText(
    @UploadedFile() file: Express.Multer.File,
    @Request() req: { user: { id: string } },
  ) {
    if (!file?.buffer?.length) throw new BadRequestException('لم يتم إرسال ملف صوتي');
    return this.audio.transcribe(file, req.user.id);
  }

  @Post('text-to-speech')
  async textToSpeech(@Body() dto: TtsDto, @Res({ passthrough: true }) res: Response) {
    const mp3 = await this.audio.speak(dto.text, dto.speed);
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': 'inline; filename="speech.mp3"',
    });
    return new StreamableFile(mp3);
  }

  /** Saves the signed-in user's voiceprint so only their voice is transcribed. */
  @Post('voiceprint')
  @UseInterceptors(audioUpload)
  enrollVoiceprint(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: EnrollDto,
    @Request() req: { user: { id: string } },
  ) {
    if (!file?.buffer?.length) throw new BadRequestException('لم يتم إرسال ملف صوتي');
    return this.audio.enroll(req.user.id, file.buffer, dto, dto.newPin);
  }

  @Get('voiceprint')
  voiceprintStatus(@Request() req: { user: { id: string } }) {
    return this.audio.voiceprintStatus(req.user.id);
  }

  /** Checks the lock code before the app starts a new recording. */
  @Post('voiceprint/unlock')
  unlockVoiceprint(
    @Body() dto: UnlockDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.audio.unlockVoiceprint(req.user.id, dto);
  }

  /** POST, not DELETE: it carries the lock code in its body. */
  @Post('voiceprint/delete')
  deleteVoiceprint(
    @Body() dto: UnlockDto,
    @Request() req: { user: { id: string } },
  ) {
    return this.audio.deleteVoiceprint(req.user.id, dto);
  }

  @Get('health')
  health() {
    return { ok: true, provider: 'openai' };
  }
}
