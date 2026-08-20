import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { CloudTwinController } from './cloudtwin.controller';
import { MissionService } from './mission.service';
import { TrainingService } from './training.service';
import { ConversationService } from './conversation.service';
import { SpeechModule } from '../speech/speech.module';
import { PersistenceModule } from '../persistence/persistence.module';

@Module({ imports: [AiModule, SpeechModule, PersistenceModule], controllers: [CloudTwinController], providers: [MissionService, TrainingService, ConversationService] })
export class CloudTwinModule {}
