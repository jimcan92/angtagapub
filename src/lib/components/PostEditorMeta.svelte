<script lang="ts">
	import { slugify } from '$lib/slug';
	import { ChevronRight } from '@lucide/svelte';

	type Category = { id: number; name: string; slug: string };

	let {
		title,
		slug = $bindable(''),
		subtitle = $bindable(''),
		excerpt = $bindable(''),
		categoryId = $bindable<number | undefined>(undefined),
		coverImageUrl = $bindable<string>(''),
		isFeatured = $bindable<boolean>(false),
		featuredRank = $bindable<string>(''),
		publishedAt = $bindable<string>(''),
		categories,
		isEditor
	}: {
		title: string;
		slug: string;
		subtitle: string;
		excerpt: string;
		categoryId: number | undefined;
		coverImageUrl: string;
		isFeatured: boolean;
		featuredRank: string;
		publishedAt: string;
		categories: Category[];
		isEditor: boolean;
	} = $props();

	let slugLocked = $state(slug.length > 0);
	let uploading = $state(false);
	let uploadError = $state<string | null>(null);

	// Local reminder only: inputs have no name, so nothing here is submitted or persisted.
	const checklistItems = [
		'Two sources cited',
		'Quotes verified by speaker',
		'Photo permissions on file',
		'Copyedit pass',
		'Legal sign-off (if needed)'
	];
	let checklist = $state(checklistItems.map(() => false));

	$effect(() => {
		if (!slugLocked) slug = slugify(title);
	});

	async function onUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		uploading = true;
		uploadError = null;
		try {
			const fd = new FormData();
			fd.append('file', file);
			const res = await fetch('/admin/media/upload', { method: 'POST', body: fd });
			if (!res.ok) {
				const t = await res.text().catch(() => '');
				uploadError = t || `Upload failed (${res.status})`;
				return;
			}
			const json = await res.json();
			coverImageUrl = json.url;
		} catch (err) {
			uploadError = (err as Error).message ?? 'Upload failed';
		} finally {
			uploading = false;
			input.value = '';
		}
	}
</script>

<div class="meta">
	<div class="meta-title">Post settings</div>

	<details class="acc" open>
		<summary>
			<ChevronRight class="acc-chev h-4 w-4" />
			<span>Labels</span>
			<span class="acc-val">
				{categories.find((c) => c.id === categoryId)?.name ?? '—'}
			</span>
		</summary>
		<div class="acc-body">
			<select name="categoryId" bind:value={categoryId} required>
				<option value={undefined} disabled>Choose a desk…</option>
				{#each categories as c}
					<option value={c.id}>{c.name}</option>
				{/each}
			</select>
		</div>
	</details>

	{#if isEditor}
		<details class="acc" open>
			<summary>
				<ChevronRight class="acc-chev h-4 w-4" />
				<span>Published on</span>
				<span class="acc-val"
					>{publishedAt ? new Date(publishedAt).toLocaleString() : 'Immediately'}</span
				>
			</summary>
			<div class="acc-body">
				<input type="datetime-local" name="publishedAt" bind:value={publishedAt} />
				<p class="hint">
					Leave blank to publish immediately. Future times hold the post until that moment.
				</p>
			</div>
		</details>
	{/if}

	<details class="acc">
		<summary>
			<ChevronRight class="acc-chev h-4 w-4" />
			<span>Permalink</span>
			<span class="acc-val">/{slug || 'auto'}</span>
		</summary>
		<div class="acc-body">
			<div class="row">
				<input
					type="text"
					name="slug"
					bind:value={slug}
					placeholder="auto-from-title"
					onfocus={() => (slugLocked = true)}
					oninput={() => (slugLocked = true)}
				/>
				{#if slugLocked}
					<button
						type="button"
						class="abtn abtn-ghost"
						onclick={() => {
							slugLocked = false;
							slug = slugify(title);
						}}
					>
						Reset
					</button>
				{/if}
			</div>
		</div>
	</details>

	<details class="acc">
		<summary>
			<ChevronRight class="acc-chev h-4 w-4" />
			<span>Cover image</span>
			<span class="acc-val">{coverImageUrl ? '✓' : '—'}</span>
		</summary>
		<div class="acc-body">
			<input
				type="text"
				name="coverImageUrl"
				bind:value={coverImageUrl}
				placeholder="/uploads/… or full URL"
			/>
			{#if coverImageUrl}
				<img src={coverImageUrl} alt="" class="cover-preview" />
			{/if}
			<div class="row">
				<label class="abtn abtn-ghost upload-label">
					<input type="file" accept="image/*" class="hidden" onchange={onUpload} />
					{uploading ? 'Uploading…' : 'Upload'}
				</label>
				<a href="/admin/media" target="_blank" rel="noopener" class="lib-link"> Media library → </a>
			</div>
			{#if uploadError}
				<p class="err">{uploadError}</p>
			{/if}
		</div>
	</details>

	<details class="acc">
		<summary>
			<ChevronRight class="acc-chev h-4 w-4" />
			<span>Options</span>
		</summary>
		<div class="acc-body">
			<label class="lbl">
				Subtitle
				<input
					type="text"
					name="subtitle"
					bind:value={subtitle}
					placeholder="Optional dek / sub-headline"
				/>
			</label>

			<label class="lbl mt">
				Excerpt
				<textarea
					name="excerpt"
					bind:value={excerpt}
					rows="3"
					placeholder="Short summary for cards and search"
				></textarea>
			</label>

			{#if isEditor}
				<div class="lbl mt">Featured</div>
				<label class="check">
					<input type="checkbox" name="isFeatured" bind:checked={isFeatured} />
					<span>Pin to Front Page hero</span>
				</label>
				<label class="lbl mt">
					Featured rank
					<input
						type="number"
						name="featuredRank"
						bind:value={featuredRank}
						min="1"
						max="9"
						placeholder="1–9"
						disabled={!isFeatured}
					/>
				</label>
			{/if}
		</div>
	</details>

	<fieldset class="checklist">
		<legend class="kicker">Editorial checklist</legend>
		<div class="checklist-items">
			{#each checklistItems as item, i (item)}
				<label class="checklist-item" class:done={checklist[i]}>
					<input type="checkbox" bind:checked={checklist[i]} />
					<span>{item}</span>
				</label>
			{/each}
		</div>
		<p class="hint">Reminder only — not saved.</p>
	</fieldset>
</div>

<style>
	.meta {
		display: flex;
		flex-direction: column;
		background: #fff;
		border: 1px solid var(--color-line);
		border-radius: 8px;
		overflow: hidden;
	}
	.meta-title {
		padding: 14px 16px;
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 15px;
		color: var(--color-ink);
		border-bottom: 1px solid var(--color-line);
		background: #fcfaf5;
	}

	.acc {
		border-bottom: 1px solid var(--color-line);
	}
	.acc:last-of-type {
		border-bottom: 0;
	}
	.acc > summary {
		list-style: none;
		display: grid;
		grid-template-columns: 16px 1fr auto;
		align-items: center;
		gap: 10px;
		padding: 12px 16px;
		font-size: 13px;
		color: var(--color-ink);
		cursor: pointer;
		user-select: none;
	}
	.acc > summary::-webkit-details-marker {
		display: none;
	}
	.acc > summary :global(.acc-chev) {
		color: var(--color-muted);
		transition: transform 0.15s ease;
	}
	.acc[open] > summary :global(.acc-chev) {
		transform: rotate(90deg);
	}
	.acc-val {
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--color-muted);
		max-width: 110px;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.acc-body {
		padding: 0 16px 14px 42px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.acc-body input[type='text'],
	.acc-body input[type='number'],
	.acc-body input[type='datetime-local'],
	.acc-body select,
	.acc-body textarea {
		font-family: inherit;
		font-size: 13px;
		padding: 8px 10px;
		border: 1px solid var(--color-line);
		border-radius: 6px;
		background: #fcfaf5;
		color: var(--color-ink);
		width: 100%;
	}
	.acc-body input:focus,
	.acc-body select:focus,
	.acc-body textarea:focus {
		outline: 2px solid var(--color-orange);
		outline-offset: -1px;
		border-color: var(--color-orange);
	}

	.row {
		display: flex;
		gap: 8px;
		align-items: center;
	}
	.row > input {
		flex: 1;
	}

	.lbl {
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--color-muted);
	}
	.mt {
		margin-top: 6px;
	}
	.hint {
		font-size: 11.5px;
		color: var(--color-muted);
		margin: 0;
	}
	.check {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 13px;
	}
	.cover-preview {
		max-height: 120px;
		border-radius: 4px;
		border: 1px solid var(--color-line);
		object-fit: cover;
	}
	.upload-label {
		display: inline-flex;
		align-items: center;
		cursor: pointer;
	}
	.hidden {
		display: none;
	}
	.lib-link {
		font-size: 12px;
		color: var(--color-muted);
		text-decoration: underline;
	}
	.err {
		font-size: 12px;
		color: #b3261e;
		margin: 0;
	}

	.checklist {
		margin: 0;
		padding: 14px 16px;
		border: 0;
		border-top: 1px solid var(--color-line);
		background: #fcfaf5;
	}
	.checklist > legend {
		float: left;
		width: 100%;
		padding: 0;
	}
	.checklist-items {
		clear: both;
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 10px 0 8px;
		font-size: 12.5px;
	}
	.checklist-item {
		display: flex;
		align-items: center;
		gap: 8px;
		color: var(--color-ink-2);
		cursor: pointer;
	}
	.checklist-item input {
		width: 14px;
		height: 14px;
		margin: 0;
		accent-color: var(--color-leaf);
	}
	.checklist-item.done span {
		color: var(--color-muted);
		text-decoration: line-through;
	}
</style>
