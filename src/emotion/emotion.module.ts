import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { Emotion } from './emotion.entity';
import { EmotionService } from './emotion.service';
import { EmotionController } from './emotion.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Emotion]),
    MulterModule.register({
      dest: './uploads/emotions',
    }),
  ],
  providers: [EmotionService],
  controllers: [EmotionController],
  exports: [EmotionService],
})
export class EmotionModule {}
