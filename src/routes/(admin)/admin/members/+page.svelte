<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '$lib/utils';

	let { data, form } = $props();

	let granting = $state(false);
	let email = $state('');
	let role = $state<'writer' | 'editor'>('writer');
</script>

<header class="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between" style="border-color:var(--color-line);">
	<div>
		<div class="kicker">Members</div>
		<h1 class="headline text-2xl" style="letter-spacing:-0.015em;">Editorial board</h1>
		<p class="byline mt-1">Grant access by email. Users must sign in once at /login before they can be added.</p>
	</div>
	{#if !granting}
		<button type="button" class="abtn abtn-primary" onclick={() => (granting = true)}>+ Grant access</button>
	{/if}
</header>

{#if form?.error}
	<p class="mt-4 text-sm" style="color:#b3261e;">{form.error}</p>
{/if}

{#if granting}
	<form
		method="post"
		action="?/grant"
		class="mt-4 rounded-lg border bg-white p-5"
		style="border-color:var(--color-line);"
		use:enhance={() => async ({ update }) => {
			await update();
			if (!form?.error) {
				granting = false;
				email = '';
			}
		}}
	>
		<div class="grid gap-3 sm:grid-cols-[2fr_1fr_auto]">
			<div class="field">
				<label for="member-email">User email</label>
				<input id="member-email" name="email" type="email" bind:value={email} required />
			</div>
			<div class="field">
				<label for="member-role">Role</label>
				<select id="member-role" name="role" bind:value={role}>
					<option value="writer">Writer</option>
					<option value="editor">Editor</option>
				</select>
			</div>
			<div class="flex items-end gap-2">
				<button type="button" class="abtn abtn-ghost" onclick={() => (granting = false)}>Cancel</button>
				<button type="submit" class="abtn abtn-primary">Grant</button>
			</div>
		</div>
	</form>
{/if}

<div class="mt-5 panel" style="padding:0;">
	<table class="w-full border-collapse text-[13px]">
		<thead>
			<tr>
				{#each ['User', 'Role', 'Joined', ''] as h}
					<th
						class="text-left uppercase"
						style="padding:10px 14px;border-bottom:1px solid var(--color-line);font-family:var(--font-mono);font-size:10px;letter-spacing:0.14em;color:var(--color-muted);"
					>
						{h}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each data.members as m (m.userId)}
				<tr style="border-bottom:1px solid var(--color-line-2);">
					<td style="padding:14px;">
						<div class="flex items-center gap-3">
							{#if m.image}
								<img src={m.image} alt="" class="h-8 w-8 rounded-full object-cover" />
							{:else}
								<div
									class="grid h-8 w-8 place-items-center rounded-full text-xs font-bold text-white"
									style="background:var(--color-orange);"
								>
									{(m.name || '?').slice(0, 1).toUpperCase()}
								</div>
							{/if}
							<div>
								<div class="font-medium" style="color:var(--color-ink);">{m.name}</div>
								<div class="byline">{m.email}</div>
							</div>
						</div>
					</td>
					<td style="padding:14px;">
						<form method="post" action="?/setRole" use:enhance>
							<input type="hidden" name="userId" value={m.userId} />
							<select name="role" value={m.role} onchange={(e) => (e.currentTarget.form as HTMLFormElement).requestSubmit()}>
								<option value="writer">Writer</option>
								<option value="editor">Editor</option>
							</select>
						</form>
					</td>
					<td style="padding:14px;color:var(--color-muted);font-family:var(--font-mono);font-size:11.5px;">
						{formatDate(m.joinedAt)}
					</td>
					<td style="padding:14px;text-align:right;">
						<form method="post" action="?/remove" use:enhance>
							<input type="hidden" name="userId" value={m.userId} />
							<button
								type="submit"
								class="abtn abtn-ghost"
								style="color:#b3261e;"
								onclick={(e) => {
									if (!confirm(`Remove ${m.name} from the board?`)) e.preventDefault();
								}}
							>
								Remove
							</button>
						</form>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
