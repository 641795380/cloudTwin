import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TutorModule } from './tutor/tutor.module';
import { CloudTwinModule } from './cloudtwin/cloudtwin.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TutorModule,
    CloudTwinModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
