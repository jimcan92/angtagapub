import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './auth.schema.mysql';
import { env } from '$env/dynamic/private';

if (!env.AUTH_DATABASE_URL) throw new Error('AUTH_DATABASE_URL is not set');

const pool = mysql.createPool(env.AUTH_DATABASE_URL);

export const authDb = drizzle(pool, { schema, mode: 'default' });
