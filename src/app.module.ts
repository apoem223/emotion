import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { EmotionModule } from './emotion/emotion.module';
import { User } from './user/user.entity';
import { Emotion } from './emotion/emotion.entity';
import { ChatModule } from './chat/chat.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: 'Cm13295710288',
      database: 'emotion_app',
      entities: [User, Emotion],
      synchronize: true,
    }),
    AuthModule,
    UserModule,
    EmotionModule,
    ChatModule,
  ],
})
export class AppModule {}
