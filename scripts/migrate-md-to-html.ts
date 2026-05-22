// One-shot migration:
//  1. Rename post.body_md → post.body (and same for page) if not already renamed.
//  2. Convert each row's body from markdown → HTML via renderMarkdown(),
//     unless the value already looks like HTML (starts with '<').
// Idempotent — safe to re-run.
//
// Run with: pnpm tsx scripts/migrate-md-to-html.ts

import 'dotenv/config';
import mysql from 'mysql2/promise';
import { renderMarkdown } from '../src/lib/markdown';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
	console.error('DATABASE_URL not set');
	process.exit(1);
}

const pool = mysql.createPool(DATABASE_URL);

async function columnName(table: string): Promise<'body' | 'body_md' | null> {
	const [rows] = await pool.query<mysql.RowDataPacket[]>(
		`SELECT COLUMN_NAME FROM information_schema.COLUMNS
		 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
		 AND COLUMN_NAME IN ('body', 'body_md')`,
		[table]
	);
	if (rows.length === 0) return null;
	if (rows.some((r) => r.COLUMN_NAME === 'body')) return 'body';
	return 'body_md';
}

async function renameColumn(table: string) {
	const col = await columnName(table);
	if (col === 'body') {
		console.log(`✓ ${table}.body already renamed`);
		return;
	}
	if (col === null) {
		console.warn(`⚠ ${table} has no body/body_md column`);
		return;
	}
	console.log(`→ Renaming ${table}.body_md → ${table}.body`);
	await pool.query(`ALTER TABLE \`${table}\` CHANGE \`body_md\` \`body\` text NOT NULL`);
	console.log(`✓ ${table} renamed`);
}

async function convertRows(table: string) {
	const [rows] = await pool.query<mysql.RowDataPacket[]>(
		`SELECT id, body FROM \`${table}\``
	);
	let converted = 0;
	let skipped = 0;
	for (const row of rows) {
		const body = String(row.body ?? '');
		if (body.trimStart().startsWith('<')) {
			skipped++;
			continue;
		}
		const html = renderMarkdown(body);
		await pool.query(`UPDATE \`${table}\` SET body = ? WHERE id = ?`, [html, row.id]);
		converted++;
	}
	console.log(`✓ ${table}: ${converted} converted, ${skipped} already HTML`);
}

async function main() {
	await renameColumn('post');
	await renameColumn('page');
	await convertRows('post');
	await convertRows('page');
	await pool.end();
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
