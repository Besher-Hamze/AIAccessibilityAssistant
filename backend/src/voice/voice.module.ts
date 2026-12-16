import { Module } from '@nestjs/common';
import { VoiceController } from './voice.controller';
import { OpenAiAudioService } from './openai-audio.service';

@Module({
  controllers: [VoiceController],
  providers: [OpenAiAudioService],
})
export class VoiceModule {}
