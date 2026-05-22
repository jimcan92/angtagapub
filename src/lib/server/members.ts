import { eq } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { editorialMember, type MemberRole } from '$lib/server/db/schema';

export async function getMember(userId: string) {
	return db.query.editorialMember.findFirst({ where: eq(editorialMember.userId, userId) });
}

export async function isEditor(userId: string | null | undefined): Promise<boolean> {
	if (!userId) return false;
	const m = await getMember(userId);
	return m?.role === 'editor';
}

export async function isMember(userId: string | null | undefined): Promise<MemberRole | null> {
	if (!userId) return null;
	const m = await getMember(userId);
	return (m?.role as MemberRole | undefined) ?? null;
}

type LocalsWithUser = { user?: { id: string; role: MemberRole | null } };

export function requireMember(locals: LocalsWithUser): {
	userId: string;
	role: MemberRole;
} {
	if (!locals.user) error(401, 'Sign in required');
	if (!locals.user.role) error(403, 'Editorial board membership required');
	return { userId: locals.user.id, role: locals.user.role };
}

export function requireEditor(locals: LocalsWithUser): { userId: string } {
	const { userId, role } = requireMember(locals);
	if (role !== 'editor') error(403, 'Editor role required');
	return { userId };
}
