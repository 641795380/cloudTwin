import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { CloudTwinController } from './cloudtwin.controller';
import { MissionService } from './mission.service';
import { TrainingService } from './training.service';

@Module({ imports: [AiModule], controllers: [CloudTwinController], providers: [MissionService, TrainingService] })
export class CloudTwinModule {}
