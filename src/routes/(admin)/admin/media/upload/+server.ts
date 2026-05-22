import { json } from '@sveltejs/kit';
import { requireMember } from '$lib/server/members';
import { saveUpload } from '$lib/server/upload';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	const { userId } = requireMember(locals);
	const fd = await request.formData();
	const file = fd.get('file');
	if (!(file instanceof File)) return json({ error: 'No file provided' }, { status: 400 });
	const result = await saveUpload(file, userId);
	return json(result);
};
