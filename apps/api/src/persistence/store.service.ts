import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CloudTwinStoreV2 } from '@language-tutor/shared-types';
import { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { createHash } from 'node:crypto';
import { DATABASE_POOL, requirePool } from './database.provider';

@Injectable()
export class StoreService {
  constructor(@Inject(DATABASE_POOL) private readonly configuredPool: Pool | null) {}

  async load(userPublicId: string, clientKey: string): Promise<CloudTwinStoreV2> {
    const clientKeyHash = this.hashClientKey(clientKey);
    const pool = requirePool(this.configuredPool);
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT s.store_json FROM user_store_snapshots s
       JOIN users u ON u.id=s.user_id WHERE u.public_id=? AND u.client_key_hash=?`, [userPublicId, clientKeyHash]);
    if (!rows[0]) throw new NotFoundException('尚无云端学习数据');
    const value = rows[0].store_json;
    return (typeof value === 'string' ? JSON.parse(value) : value) as CloudTwinStoreV2;
  }

  async save(userPublicId: string, clientKey: string, store: CloudTwinStoreV2) {
    const clientKeyHash = this.hashClientKey(clientKey);
    this.validate(userPublicId, store);
    const pool = requirePool(this.configuredPool);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const organizationId = await this.ensureOrganization(connection);
      const userId = await this.upsertUser(connection, organizationId, clientKeyHash, store);
      await this.replaceProfile(connection, userId, store);
      await connection.execute('DELETE FROM missions WHERE user_id=?', [userId]);
      const missionIds = new Map<string, number>();
      const moduleIds = new Map<string, number>();
      for (const mission of store.missions) {
        const [result] = await connection.execute<ResultSetHeader>(
          `INSERT INTO missions
           (public_id,user_id,title,deadline,user_role,meeting_type,customer_company,customer_region,
            customer_industry,customer_role,raw_requirement,status,progress,created_at,updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [mission.id,userId,mission.title,mission.deadline,mission.userRole,mission.meetingType,
            mission.customerCompany,mission.customerRegion,mission.customerIndustry,mission.customerRole,
            mission.rawRequirement,mission.status,mission.progress,new Date(mission.createdAt),new Date(mission.updatedAt)]);
        missionIds.set(mission.id, result.insertId);
        await this.insertList(connection, 'mission_products', 'mission_id', result.insertId, mission.products);
        await this.insertList(connection, 'mission_topics', 'mission_id', result.insertId, mission.topics);
      }
      for (const module of store.modules) {
        const missionId = missionIds.get(module.missionId);
        if (!missionId) continue;
        const [result] = await connection.execute<ResultSetHeader>(
          `INSERT INTO training_modules
           (public_id,mission_id,title,description,estimated_minutes,status,priority,module_order,kind)
           VALUES (?,?,?,?,?,?,?,?,?)`,
          [module.id,missionId,module.title,module.description,module.estimatedMinutes,module.status,
            module.priority,module.order,module.kind]);
        moduleIds.set(module.id, result.insertId);
        await this.insertList(connection, 'module_learning_objectives', 'module_id', result.insertId, module.learningObjectives);
        await this.insertList(connection, 'module_key_points', 'module_id', result.insertId, module.keyPoints);
      }
      const evaluationIds = new Map<string, number>();
      const attempts = [...store.attempts].sort((a,b) => new Date(a.completedAt || a.startedAt).getTime() - new Date(b.completedAt || b.startedAt).getTime());
      for (const attempt of attempts) {
        const missionId = missionIds.get(attempt.missionId);
        const moduleId = moduleIds.get(attempt.moduleId);
        if (!missionId || !moduleId) continue;
        const [session] = await connection.execute<ResultSetHeader>(
          `INSERT INTO training_sessions
           (public_id,user_id,mission_id,module_id,started_at,completed_at,overall_score,result_status,evaluation_status,evaluation_error)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
          [attempt.sessionId,userId,missionId,moduleId,new Date(attempt.startedAt),
            attempt.completedAt ? new Date(attempt.completedAt) : null,attempt.overallScore,attempt.resultStatus,
            attempt.evaluationStatus,attempt.evaluationError || null]);
        for (const [index, turn] of attempt.conversation.entries()) {
          await connection.execute(
            `INSERT INTO conversation_turns (session_id,sequence_no,speaker_role,text_content,created_at)
             VALUES (?,?,?,?,?)`,
            [session.insertId,index + 1,turn.role,turn.text,turn.timestamp ? new Date(turn.timestamp) : new Date(attempt.startedAt)]);
        }
        if (attempt.evaluation) {
          const previousEvaluationId = attempt.evaluation.comparison
            ? evaluationIds.get(attempt.evaluation.comparison.previousSessionId) || null
            : null;
          const evaluationId = await this.insertEvaluation(connection, session.insertId, attempt.evaluation, previousEvaluationId);
          evaluationIds.set(attempt.sessionId, evaluationId);
        }
      }
      for (const notice of store.planNotices) {
        const missionId = missionIds.get(notice.missionId);
        if (missionId) await connection.execute(
          'INSERT INTO training_plan_notices (mission_id,message,created_at) VALUES (?,?,?)',
          [missionId,notice.message,new Date(notice.createdAt)]);
      }
      const json = JSON.stringify(store);
      const hash = createHash('sha256').update(json).digest('hex');
      await connection.execute(
        `INSERT INTO user_store_snapshots (user_id,store_version,store_json,content_hash)
         VALUES (?,?,?,?) AS new ON DUPLICATE KEY UPDATE store_version=new.store_version,
         store_json=new.store_json,content_hash=new.content_hash`, [userId,store.version,json,hash]);
      await connection.commit();
      return { userId: userPublicId, version: store.version, contentHash: hash };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally { connection.release(); }
  }

  private validate(userPublicId: string, store: CloudTwinStoreV2) {
    if (!store || store.version !== 2 || !store.profile || !Array.isArray(store.missions) || !Array.isArray(store.modules))
      throw new BadRequestException('CloudTwinStoreV2 数据结构无效');
    if (store.profile.id !== userPublicId) throw new BadRequestException('用户 ID 与数据档案不一致');
  }

  private async ensureOrganization(c: PoolConnection) {
    await c.execute(`INSERT INTO organizations (public_id,name) VALUES ('cloudtwin-default','CloudTwin Default')
      AS new ON DUPLICATE KEY UPDATE name=new.name`);
    const [rows] = await c.execute<RowDataPacket[]>('SELECT id FROM organizations WHERE public_id=?', ['cloudtwin-default']);
    return Number(rows[0].id);
  }

  private async upsertUser(c: PoolConnection, organizationId: number, clientKeyHash: string, store: CloudTwinStoreV2) {
    const [existing] = await c.execute<RowDataPacket[]>('SELECT id,client_key_hash FROM users WHERE public_id=? FOR UPDATE', [store.profile.id]);
    if (existing[0] && existing[0].client_key_hash !== clientKeyHash) throw new ForbiddenException('客户端密钥与用户不匹配');
    if (!existing[0]) await c.execute(
      'INSERT INTO users (public_id,organization_id,display_name,client_key_hash) VALUES (?,?,?,?)',
      [store.profile.id,organizationId,store.profile.name,clientKeyHash]);
    else await c.execute('UPDATE users SET organization_id=?,display_name=? WHERE id=?',
      [organizationId,store.profile.name,existing[0].id]);
    const [rows] = await c.execute<RowDataPacket[]>('SELECT id FROM users WHERE public_id=?', [store.profile.id]);
    return Number(rows[0].id);
  }

  private hashClientKey(clientKey: string) {
    if (!clientKey || clientKey.length < 32) throw new UnauthorizedException('缺少有效客户端密钥');
    return createHash('sha256').update(clientKey).digest('hex');
  }

  private async replaceProfile(c: PoolConnection, userId: number, store: CloudTwinStoreV2) {
    await c.execute(`INSERT INTO employee_profiles (user_id,role_name,department,english_baseline)
      VALUES (?,?,?,?) AS new ON DUPLICATE KEY UPDATE role_name=new.role_name,
      department=new.department,english_baseline=new.english_baseline`,
      [userId,store.profile.role,store.profile.department || null,store.profile.englishBaseline]);
    const [rows] = await c.execute<RowDataPacket[]>('SELECT id FROM employee_profiles WHERE user_id=?', [userId]);
    const profileId = Number(rows[0].id);
    await c.execute('DELETE FROM profile_capabilities WHERE profile_id=?', [profileId]);
    for (const [type, values] of Object.entries({ strength: store.profile.strengths, weakness: store.profile.weaknesses }))
      for (const [index, content] of values.entries()) await c.execute(
        'INSERT INTO profile_capabilities (profile_id,capability_type,content,sort_order) VALUES (?,?,?,?)',
        [profileId,type,content,index]);
  }

  private async insertList(c: PoolConnection, table: string, ownerColumn: string, ownerId: number, values: string[]) {
    const allowed = new Set(['mission_products','mission_topics','module_learning_objectives','module_key_points']);
    if (!allowed.has(table)) throw new Error('不允许的明细表');
    for (const [index, value] of values.entries()) await c.execute(
      `INSERT INTO ${table} (${ownerColumn},${table.startsWith('mission_') ? 'value' : 'content'},sort_order) VALUES (?,?,?)`,
      [ownerId,value,index]);
  }

  private async insertEvaluation(c: PoolConnection, sessionId: number, evaluation: NonNullable<CloudTwinStoreV2['attempts'][number]['evaluation']>, previousEvaluationId: number | null) {
    const comparison = evaluation.comparison;
    const sourceHash = createHash('sha256').update(JSON.stringify(evaluation)).digest('hex');
    const [result] = await c.execute<ResultSetHeader>(
      `INSERT INTO evaluations
       (session_id,previous_evaluation_id,overall_score,previous_overall_score,score_change,
        task_completion,professional_accuracy,customer_handling,professional_vocabulary,fluency,grammar,
        summary,progress_summary,next_training_focus,agent_version,source_data_hash,raw_response)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [sessionId,previousEvaluationId,evaluation.overallScore,comparison?.previousOverallScore ?? null,
        comparison?.overallScoreChange ?? null,evaluation.jobCapability.taskCompletion,
        evaluation.jobCapability.professionalAccuracy,evaluation.jobCapability.customerHandling,
        evaluation.language.professionalVocabulary,evaluation.language.fluency,evaluation.language.grammar,
        evaluation.summary,evaluation.progressSummary || null,JSON.stringify(evaluation.nextTrainingFocus || []),
        'session-review-v2',sourceHash,JSON.stringify(evaluation)]);
    for (const [type, values] of Object.entries({
      strength:evaluation.strengths, improvement:evaluation.improvements, missed_key_point:evaluation.missedKeyPoints }))
      for (const [index, content] of values.entries()) await c.execute(
        'INSERT INTO evaluation_feedback_items (evaluation_id,item_type,content,sort_order) VALUES (?,?,?,?)',
        [result.insertId,type,content,index]);
    for (const [index, item] of evaluation.betterExpressions.entries()) await c.execute(
      `INSERT INTO evaluation_better_expressions
       (evaluation_id,original_text,improved_text,explanation,sort_order) VALUES (?,?,?,?,?)`,
      [result.insertId,item.original,item.improved,item.explanation,index]);
    return result.insertId;
  }
}
