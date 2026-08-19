import { Body, Controller, Headers, Post, UseGuards } from '@nestjs/common';
import { EmployeeProfile, MissionDraft } from '@language-tutor/shared-types';
import { RateLimitGuard } from '../tutor/guards/rate-limit.guard';
import { MissionService } from './mission.service';
import { TrainingService } from './training.service';

@Controller('cloudtwin')
@UseGuards(RateLimitGuard)
export class CloudTwinController {
  constructor(private readonly missions: MissionService, private readonly training: TrainingService) {}
  @Post('missions/analyze') analyze(@Body() body: { rawRequirement: string }, @Headers('x-api-key') key?: string) { return this.missions.analyze(body.rawRequirement, key); }
  @Post('missions/plan') plan(@Body() body: { mission: MissionDraft; profile: EmployeeProfile }, @Headers('x-api-key') key?: string) { return this.training.plan(body.mission, body.profile, key); }
}
