// See https://svelte.dev/docs/kit/types#app.d.ts
import type { MemberRole } from '$lib/server/db/schema';

declare global {
	namespace App {
		interface Locals {
			session?: {
				id: string;
				userId: string;
				expiresAt: Date;
				token: string;
			};
			user?: {
				id: string;
				name: string;
				email: string;
				image?: string | null;
				role: MemberRole | null;
			};
		}
	}
}

export {};
