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
      // Nx may start Nest from either the repository root or apps/api.
      // Load both layouts so server-only credentials survive watch rebuilds.
      envFilePath: ['.env', 'apps/api/.env', '../../.env'],
    }),
    TutorModule,
    CloudTwinModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
