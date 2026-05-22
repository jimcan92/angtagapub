<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '$lib/utils';
	import { slugify } from '$lib/slug';

	let { data, form } = $props();
	let creating = $state(false);
	let title = $state('');
	let slug = $state('');
	let slugLocked = $state(false);

	$effect(() => {
		if (!slugLocked) slug = slugify(title);
	});
</script>

<header class="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between" style="border-color:var(--color-line);">
	<div>
		<div class="kicker">Pages</div>
		<h1 class="headline text-2xl" style="letter-spacing:-0.015em;">Static pages</h1>
		<p class="byline mt-1">Masthead, editorial policy, letters — anything that lives outside the news feed.</p>
	</div>
	{#if !creating}
		<button type="button" class="abtn abtn-primary" onclick={() => (creating = true)}>+ New page</button>
	{/if}
</header>

{#if form?.error}
	<p class="mt-4 text-sm" style="color:#b3261e;">{form.error}</p>
{/if}

{#if creating}
	<form
		method="post"
		action="?/create"
		class="mt-4 rounded-lg border bg-white p-5"
		style="border-color:var(--color-line);"
		use:enhance
	>
		<div class="grid gap-3 sm:grid-cols-2">
			<div class="field">
				<label for="page-title">Title</label>
				<input id="page-title" name="title" type="text" bind:value={title} required />
			</div>
			<div class="field">
				<label for="page-slug">Slug</label>
				<input
					id="page-slug"
					name="slug"
					type="text"
					bind:value={slug}
					oninput={() => (slugLocked = true)}
				/>
			</div>
		</div>
		<div class="mt-3 flex justify-end gap-2">
			<button
				type="button"
				class="abtn abtn-ghost"
				onclick={() => {
					creating = false;
					title = '';
					slug = '';
					slugLocked = false;
				}}
			>
				Cancel
			</button>
			<button type="submit" class="abtn abtn-primary">Create page</button>
		</div>
	</form>
{/if}

<div class="mt-5 panel" style="padding:0;">
	<table class="w-full border-collapse text-[13px]">
		<thead>
			<tr>
				{#each ['Title', 'Slug', 'Status', 'Updated', ''] as h}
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
			{#each data.pages as p (p.id)}
				<tr style="border-bottom:1px solid var(--color-line-2);">
					<td style="padding:14px;">
						<a href="/admin/pages/{p.id}" class="font-medium hover:underline" style="color:var(--color-ink);">
							{p.title}
						</a>
					</td>
					<td style="padding:14px;font-family:var(--font-mono);color:var(--color-muted);">/p/{p.slug}</td>
					<td style="padding:14px;">
						<span class="status status-{p.status === 'published' ? 'published' : 'draft'}">{p.status}</span>
					</td>
					<td style="padding:14px;color:var(--color-muted);font-family:var(--font-mono);font-size:11.5px;">
						{formatDate(p.updatedAt)}
					</td>
					<td style="padding:14px;text-align:right;">
						<a href="/admin/pages/{p.id}" class="abtn abtn-ghost">Edit</a>
						{#if p.status === 'published'}
							<a href="/p/{p.slug}" target="_blank" rel="noopener" class="abtn abtn-ghost">View ↗</a>
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
