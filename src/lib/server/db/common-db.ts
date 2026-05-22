import { env } from '$env/dynamic/private';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './common.schema.mysql';

if (!env.COMMON_DATABASE_URL) throw new Error('COMMON_DATABASE_URL is not set');

const pool = mysql.createPool(env.COMMON_DATABASE_URL);
export const commonDb = drizzle(pool, { schema, mode: 'default' });
