import { CloudTwinStoreV2, Mission, TrainingModule } from '@language-tutor/shared-types';

const now = '2026-08-19T00:00:00.000Z';
export const demoMission: Mission = {
  id: 'mission-indonesia-ecs', title: '印尼零售客户 ECS 技术会议', deadline: '2026-08-26',
  userRole: '解决方案架构师', meetingType: '技术会议', customerCompany: null,
  customerRegion: '印度尼西亚', customerIndustry: '零售', customerRole: '技术负责人',
  products: ['ECS'], topics: ['弹性伸缩', '高可用', '报价'],
  rawRequirement: '下周三与印尼零售客户召开英文技术会议，介绍 ECS 弹性伸缩方案。',
  status: 'active', progress: 0, createdAt: now, updatedAt: now,
};

const titles = ['开场与自我介绍','介绍阿里云','介绍 ECS','讲解弹性伸缩','讲解高可用','报价与成本讨论','需求挖掘','技术问答','异议处理','完整会议模拟'];
export const demoModules: TrainingModule[] = titles.map((title, index) => ({
  id: `module-ecs-${index + 1}`, missionId: demoMission.id, title,
  description: index === 9 ? '综合模拟完整客户会议。' : `掌握${title}所需的英文表达与业务要点。`,
  estimatedMinutes: index === 9 ? 20 : 10, status: index === 0 ? 'available' : 'locked',
  priority: index === 3 || index === 7 ? 'recommended' : 'normal',
  learningObjectives: [`能够用英文清晰完成${title}`], keyPoints: [title], order: index + 1,
  kind: index === 9 ? 'full-simulation' : 'standard',
}));

export const demoStore: CloudTwinStoreV2 = {
  version: 2,
  profile: { id: 'alex-wang', name: 'Alex Wang', role: '解决方案架构师', englishBaseline: '中级', strengths: ['产品知识'], weaknesses: ['技术问答', '专业词汇'] },
  missions: [demoMission], modules: demoModules, pendingDraft: null, attempts: [], planNotices: [],
};
