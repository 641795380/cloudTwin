import { CloudTwinStoreV2, Mission, TrainingModule } from '@language-tutor/shared-types';

const now = '2026-08-19T00:00:00.000Z';
export const demoMission: Mission = {
  id: 'mission-indonesia-ecs', title: '印尼零售客户 ECS 技术会议', deadline: '2026-08-26',
  userRole: 'Solution Architect', meetingType: 'Technical Meeting', customerCompany: null,
  customerRegion: 'Indonesia', customerIndustry: 'Retail', customerRole: 'Technical Lead',
  products: ['ECS'], topics: ['Elastic Scaling', 'High Availability', 'Pricing'],
  rawRequirement: '下周三与印尼零售客户召开英文技术会议，介绍 ECS 弹性伸缩方案。',
  status: 'active', progress: 0, createdAt: now, updatedAt: now,
};

const titles = ['Opening & Self Introduction','Introduce Alibaba Cloud','Introduce ECS','Explain Elastic Scaling','Explain High Availability','Pricing & Cost Discussion','Requirement Discovery','Technical Q&A','Objection Handling','Full Meeting Simulation'];
export const demoModules: TrainingModule[] = titles.map((title, index) => ({
  id: `module-ecs-${index + 1}`, missionId: demoMission.id, title,
  description: index === 9 ? '综合模拟完整客户会议。' : `掌握 ${title} 所需的表达与业务要点。`,
  estimatedMinutes: index === 9 ? 20 : 10, status: index === 0 ? 'available' : 'locked',
  priority: index === 3 || index === 7 ? 'recommended' : 'normal',
  learningObjectives: [`能够清晰完成 ${title}`], keyPoints: [title], order: index + 1,
  kind: index === 9 ? 'full-simulation' : 'standard',
}));

export const demoStore: CloudTwinStoreV2 = {
  version: 2,
  profile: { id: 'alex-wang', name: 'Alex Wang', role: 'Solution Architect', englishBaseline: 'Intermediate', strengths: ['Product Knowledge'], weaknesses: ['Technical Q&A', 'Professional Vocabulary'] },
  missions: [demoMission], modules: demoModules, pendingDraft: null, attempts: [], planNotices: [],
};
