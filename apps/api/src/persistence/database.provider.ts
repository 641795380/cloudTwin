import { Provider, ServiceUnavailableException } from '@nestjs/common';
import * as mysql from 'mysql2/promise';
import { Pool } from 'mysql2/promise';

export const DATABASE_POOL = Symbol('DATABASE_POOL');

export const databaseProvider: Provider = {
  provide: DATABASE_POOL,
  useFactory: (): Pool | null => {
    const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
    if (!required.every((key) => process.env[key])) return null;
    return mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
      charset: 'utf8mb4',
      timezone: '+08:00',
      ssl: process.env.DB_SSL === 'true' ? {} : undefined,
    });
  },
};

export function requirePool(pool: Pool | null): Pool {
  if (!pool) throw new ServiceUnavailableException('数据库未配置');
  return pool;
}
