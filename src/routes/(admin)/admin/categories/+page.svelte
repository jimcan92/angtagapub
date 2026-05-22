<script lang="ts">
	import { enhance } from '$app/forms';
	import { slugify } from '$lib/slug';

	let { data, form } = $props();

	let editingId = $state<number | null>(null);
	let creating = $state(false);

	let newName = $state('');
	let newSlug = $state('');
	let newSlugLocked = $state(false);
	let newNameEnglish = $state('');
	let newDescription = $state('');

	$effect(() => {
		if (!newSlugLocked) newSlug = slugify(newName);
	});

	function cancelCreate() {
		creating = false;
		newName = '';
		newSlug = '';
		newSlugLocked = false;
		newNameEnglish = '';
		newDescription = '';
	}
</script>

<header class="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between" style="border-color:var(--color-line);">
	<div>
		<div class="kicker">Desks & tags</div>
		<h1 class="headline text-2xl" style="letter-spacing:-0.015em;">Section management</h1>
		<p class="byline mt-1">Add, edit, and reorder editorial desks. The order shown here drives the public nav.</p>
	</div>
	{#if !creating}
		<button type="button" class="abtn abtn-primary" onclick={() => (creating = true)}>+ Add desk</button>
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
		use:enhance={() => async ({ update }) => {
			await update();
			if (!form?.error) cancelCreate();
		}}
	>
		<div class="grid gap-3 sm:grid-cols-2">
			<div class="field">
				<label for="new-name">Name</label>
				<input id="new-name" name="name" type="text" bind:value={newName} required />
			</div>
			<div class="field">
				<label for="new-slug">Slug</label>
				<input
					id="new-slug"
					name="slug"
					type="text"
					bind:value={newSlug}
					oninput={() => (newSlugLocked = true)}
				/>
			</div>
			<div class="field">
				<label for="new-name-english">English label</label>
				<input id="new-name-english" name="nameEnglish" type="text" bind:value={newNameEnglish} />
			</div>
			<div class="field sm:col-span-2">
				<label for="new-description">Description</label>
				<input id="new-description" name="description" type="text" bind:value={newDescription} />
			</div>
		</div>
		<div class="mt-3 flex justify-end gap-2">
			<button type="button" class="abtn abtn-ghost" onclick={cancelCreate}>Cancel</button>
			<button type="submit" class="abtn abtn-primary">Create desk</button>
		</div>
	</form>
{/if}

<div class="mt-5 panel" style="padding:0;">
	<table class="w-full border-collapse text-[13px]">
		<thead>
			<tr>
				{#each ['#', 'Name', 'Slug', 'Posts', ''] as h}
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
			{#each data.categories as c, i (c.id)}
				<tr style="border-bottom:1px solid var(--color-line-2);">
					{#if editingId === c.id}
						<td colspan="5" style="padding:14px;background:var(--color-paper-2);">
							<form
								method="post"
								action="?/update"
								use:enhance={() => async ({ update }) => {
									await update();
									if (!form?.error) editingId = null;
								}}
							>
								<input type="hidden" name="id" value={c.id} />
								<div class="grid gap-3 sm:grid-cols-2">
									<div class="field">
										<label for="edit-name-{c.id}">Name</label>
										<input id="edit-name-{c.id}" name="name" type="text" value={c.name} required />
									</div>
									<div class="field">
										<label for="edit-slug-{c.id}">Slug</label>
										<input id="edit-slug-{c.id}" name="slug" type="text" value={c.slug} />
									</div>
									<div class="field">
										<label for="edit-name-en-{c.id}">English label</label>
										<input
											id="edit-name-en-{c.id}"
											name="nameEnglish"
											type="text"
											value={c.nameEnglish ?? ''}
										/>
									</div>
									<div class="field sm:col-span-2">
										<label for="edit-desc-{c.id}">Description</label>
										<input
											id="edit-desc-{c.id}"
											name="description"
											type="text"
											value={c.description ?? ''}
										/>
									</div>
								</div>
								<div class="mt-3 flex justify-end gap-2">
									<button type="button" class="abtn abtn-ghost" onclick={() => (editingId = null)}>
										Cancel
									</button>
									<button type="submit" class="abtn abtn-primary">Save</button>
								</div>
							</form>
						</td>
					{:else}
						<td style="padding:14px;color:var(--color-muted);font-family:var(--font-mono);width:50px;">
							{i + 1}
						</td>
						<td style="padding:14px;">
							<div class="font-medium" style="color:var(--color-ink);">{c.name}</div>
							{#if c.nameEnglish}
								<div class="byline">{c.nameEnglish}</div>
							{/if}
						</td>
						<td style="padding:14px;font-family:var(--font-mono);color:var(--color-muted);">
							/{c.slug}
						</td>
						<td style="padding:14px;font-family:var(--font-mono);color:var(--color-ink);">
							{c.postCount}
						</td>
						<td style="padding:14px;text-align:right;">
							<div class="flex justify-end gap-1.5">
								<form method="post" action="?/move" use:enhance>
									<input type="hidden" name="id" value={c.id} />
									<input type="hidden" name="dir" value="up" />
									<button type="submit" class="abtn abtn-ghost" disabled={i === 0}>↑</button>
								</form>
								<form method="post" action="?/move" use:enhance>
									<input type="hidden" name="id" value={c.id} />
									<input type="hidden" name="dir" value="down" />
									<button type="submit" class="abtn abtn-ghost" disabled={i === data.categories.length - 1}>↓</button>
								</form>
								<button type="button" class="abtn abtn-ghost" onclick={() => (editingId = c.id)}>
									Edit
								</button>
								<form method="post" action="?/delete" use:enhance>
									<input type="hidden" name="id" value={c.id} />
									<button
										type="submit"
										class="abtn abtn-ghost"
										style="color:#b3261e;"
										disabled={c.postCount > 0}
										onclick={(e) => {
											if (!confirm(`Delete desk "${c.name}"?`)) e.preventDefault();
										}}
									>
										Delete
									</button>
								</form>
							</div>
						</td>
					{/if}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
