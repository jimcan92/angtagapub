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

// The declared MIME type comes from the client; the leading bytes must agree with it.
function matchesMagic(buf: Buffer, mime: string): boolean {
	const starts = (bytes: number[], offset = 0) =>
		buf.length >= offset + bytes.length && bytes.every((b, i) => buf[offset + i] === b);
	switch (mime) {
		case 'image/jpeg':
			return starts([0xff, 0xd8, 0xff]);
		case 'image/png':
			return starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
		case 'image/gif':
			// GIF87a / GIF89a
			return starts([0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) || starts([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
		case 'image/webp':
			// RIFF....WEBP
			return starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8);
		default:
			return false;
	}
}

export async function saveUpload(file: File, userId: string) {
	if (!ALLOWED.has(file.type)) error(400, 'Unsupported file type');
	if (file.size > MAX_BYTES) error(400, 'File too large (max 8 MB)');
	const buf = Buffer.from(await file.arrayBuffer());
	if (!matchesMagic(buf, file.type)) error(400, 'File content does not match its image type');

	const now = new Date();
	const yyyy = now.getUTCFullYear().toString();
	const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
	const dir = path.join(UPLOAD_ROOT, yyyy, mm);
	await mkdir(dir, { recursive: true });

	const id = randomUUID();
	const ext = extFor(file.type);
	const filename = `${id}${ext}`;
	const diskPath = path.join(dir, filename);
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
