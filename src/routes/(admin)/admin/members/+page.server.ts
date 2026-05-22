import { db } from '$lib/server/db';
import { editorialMember, memberRole, type MemberRole } from '$lib/server/db/schema';
import { authDb } from '$lib/server/db/auth-db';
import { user as authUser } from '$lib/server/db/auth.schema.mysql';
import { requireEditor } from '$lib/server/members';
import { desc, eq, inArray } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	requireEditor(locals);
	const rows = await db.select().from(editorialMember).orderBy(desc(editorialMember.joinedAt));
	const ids = rows.map((r) => r.userId);
	const users = ids.length
		? await authDb.query.user.findMany({ where: inArray(authUser.id, ids) })
		: [];
	const userMap = new Map(users.map((u) => [u.id, u]));
	return {
		members: rows.map((r) => ({
			...r,
			name: userMap.get(r.userId)?.name ?? r.displayName ?? 'Unknown',
			email: userMap.get(r.userId)?.email ?? '',
			image: userMap.get(r.userId)?.image ?? null
		}))
	};
};

function asRole(v: string | null): MemberRole | null {
	return (memberRole as readonly string[]).includes(v ?? '') ? (v as MemberRole) : null;
}

export const actions: Actions = {
	grant: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const email = String(fd.get('email') ?? '').trim().toLowerCase();
		const role = asRole(String(fd.get('role') ?? ''));
		if (!email) return fail(400, { error: 'Email is required' });
		if (!role) return fail(400, { error: 'Pick a role' });
		const u = await authDb.query.user.findFirst({ where: eq(authUser.email, email) });
		if (!u) {
			return fail(400, {
				error: `No user found for ${email}. Ask them to sign in once at /login first.`
			});
		}
		const existing = await db.query.editorialMember.findFirst({
			where: eq(editorialMember.userId, u.id)
		});
		if (existing) {
			await db
				.update(editorialMember)
				.set({ role, displayName: u.name })
				.where(eq(editorialMember.userId, u.id));
		} else {
			await db.insert(editorialMember).values({
				userId: u.id,
				role,
				displayName: u.name,
				invitedBy: locals.user?.id ?? null
			});
		}
		return { ok: true };
	},
	setRole: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const userId = String(fd.get('userId') ?? '');
		const role = asRole(String(fd.get('role') ?? ''));
		if (!userId || !role) return fail(400, { error: 'Missing input' });
		await db.update(editorialMember).set({ role }).where(eq(editorialMember.userId, userId));
		return { ok: true };
	},
	remove: async ({ request, locals }) => {
		requireEditor(locals);
		const fd = await request.formData();
		const userId = String(fd.get('userId') ?? '');
		if (!userId) return fail(400, { error: 'Missing user id' });
		if (userId === locals.user?.id) return fail(400, { error: "You can't remove yourself" });
		await db.delete(editorialMember).where(eq(editorialMember.userId, userId));
		return { ok: true };
	}
};
