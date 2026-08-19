import { Mission, TrainingModule } from '@language-tutor/shared-types';
const mission:Mission={id:'m',title:'Meeting',deadline:null,userRole:'SA',meetingType:'Technical',customerCompany:null,customerRegion:null,customerIndustry:null,customerRole:null,products:['ECS'],topics:['Scaling'],rawRequirement:'x',status:'active',progress:0,createdAt:'x',updatedAt:'x'};
const trainingModule:TrainingModule={id:'mod',missionId:'m',title:'Scaling',description:'',estimatedMinutes:10,status:'available',priority:'normal',learningObjectives:['Explain'],keyPoints:['point'],order:1,kind:'standard'};
export const demo={mission,module:trainingModule,history:[]};
