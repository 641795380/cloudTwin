import { Body, Controller, Headers, Post, UseGuards } from '@nestjs/common';
import { EmployeeProfile, MissionDraft } from '@language-tutor/shared-types';
import { RateLimitGuard } from '../tutor/guards/rate-limit.guard';
import { MissionService } from './mission.service';
import { TrainingService } from './training.service';
import { ConversationService } from './conversation.service';
import { CloudTwinConversationTurn, Mission, TrainingModule } from '@language-tutor/shared-types';
import { toCloudTwinProviderException } from './provider-error';

@Controller('cloudtwin')
@UseGuards(RateLimitGuard)
export class CloudTwinController {
  constructor(private readonly missions: MissionService, private readonly training: TrainingService, private readonly conversation: ConversationService) {}
  @Post('missions/analyze') analyze(@Body() body: { rawRequirement: string }, @Headers('x-api-key') key?: string) { return this.missions.analyze(body.rawRequirement, key); }
  @Post('missions/plan') plan(@Body() body: { mission: MissionDraft; profile: EmployeeProfile }, @Headers('x-api-key') key?: string) { return this.training.plan(body.mission, body.profile, key); }
  @Post('coach/turn') coach(@Body() body: {mission:Mission;module:TrainingModule;history:CloudTwinConversationTurn[];audioBase64:string;mimeType?:string;voice?:string},@Headers('x-api-key')key?:string){return this.conversation.coach(body,key).catch(toCloudTwinProviderException);}
  @Post('challenge/turn') challenge(@Body() body: {mission:Mission;module:TrainingModule;history:CloudTwinConversationTurn[];audioBase64:string;mimeType?:string;voice?:string;simulationPhase?:string},@Headers('x-api-key')key?:string){return this.conversation.challenge(body,key).catch(toCloudTwinProviderException);}
  @Post('challenge/evaluate') evaluate(@Body() body:{mission:Mission;module:TrainingModule;history:CloudTwinConversationTurn[];userId?:string;sessionId?:string},@Headers('x-api-key')key?:string){return this.conversation.evaluate(body,key).catch(toCloudTwinProviderException);}
}
