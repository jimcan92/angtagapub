import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { error } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { media } from '$lib/server/db/schema';

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_BYTES = 8 * 1024 * 1024;
const UPLOAD_ROOT = path.join(process.cwd(), 'static', 'uploads');

function extFor(mime: string): string {
	switch (mime) {
		case 'image/jpeg':
			return '.jpg';
		case 'image/png':
			return '.png';
		case 'image/webp':
			return '.webp';
		case 'image/gif':
			return '.gif';
		default:
			return '.bin';
	}
}

export async function saveUpload(file: File, userId: string) {
	if (!ALLOWED.has(file.type)) error(400, 'Unsupported file type');
	if (file.size > MAX_BYTES) error(400, 'File too large (max 8 MB)');

	const now = new Date();
	const yyyy = now.getUTCFullYear().toString();
	const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
	const dir = path.join(UPLOAD_ROOT, yyyy, mm);
	await mkdir(dir, { recursive: true });

	const id = randomUUID();
	const ext = extFor(file.type);
	const filename = `${id}${ext}`;
	const diskPath = path.join(dir, filename);
	const buf = Buffer.from(await file.arrayBuffer());
	await writeFile(diskPath, buf);

	const url = `/uploads/${yyyy}/${mm}/${filename}`;
	const [res] = await db
		.insert(media)
		.values({
			url,
			filename: file.name || filename,
			mimeType: file.type,
			sizeBytes: file.size,
			uploadedBy: userId
		})
		.$returningId();

	return { id: res?.id, url };
}
