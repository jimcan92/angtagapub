<script lang="ts">
	import { slugify } from '$lib/slug';
	import { cleanTagName, tagSlug, TAGS_PER_POST_MAX } from '$lib/tags';
	import {
		displayStatus,
		fmtFull,
		initials,
		untilLabel,
		type DisplayStatus
	} from '$lib/components/admin/format';

	type Category = { id: number; name: string; slug: string };
	type Author = { name: string; image: string | null; role: string | null };
	type History = {
		createdAt: Date | string | null;
		updatedAt: Date | string | null;
		publishedAt: Date | string | null;
		viewCount: number;
	};
	type Revision = {
		id: number;
		action: string;
		status: string;
		title: string;
		editorName: string;
		createdAt: Date | string;
	};

	let {
		title,
		slug = $bindable(''),
		excerpt = $bindable(''),
		categoryId = $bindable<number | undefined>(undefined),
		isFeatured = $bindable<boolean>(false),
		featuredRank = $bindable<string>(''),
		publishedAt = $bindable<string>(''),
		tags = $bindable<string[]>([]),
		tagSuggestions = [],
		revisions = [],
		canRestore = false,
		categories,
		isEditor,
		status = 'draft',
		author,
		history = null,
		now
	}: {
		title: string;
		slug: string;
		excerpt: string;
		categoryId: number | undefined;
		isFeatured: boolean;
		featuredRank: string;
		publishedAt: string;
		tags?: string[];
		tagSuggestions?: string[];
		revisions?: Revision[];
		canRestore?: boolean;
		categories: Category[];
		isEditor: boolean;
		/** Stored post status (draft | pending | published | archived). */
		status?: string;
		author: Author;
		/** Saved timestamps; null for a post that has not been saved yet. */
		history?: History | null;
		now: number;
	} = $props();

	let tab = $state<'story' | 'seo' | 'history'>('story');
	let slugLocked = $state(slug.length > 0);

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

	const current = $derived<DisplayStatus>(displayStatus(status, history?.publishedAt ?? null, now));
	const steps: { k: DisplayStatus; l: string }[] = [
		{ k: 'draft', l: 'Draft' },
		{ k: 'review', l: 'Review' },
		{ k: 'scheduled', l: 'Scheduled' },
		{ k: 'published', l: 'Live' }
	];
	const goLiveIn = $derived(publishedAt ? untilLabel(publishedAt, now) : '');
	const roleLabel = $derived(
		author.role === 'editor' ? 'Editor' : author.role === 'writer' ? 'Writer' : 'Author'
	);
	const excerptLeft = $derived(500 - excerpt.length);

	// Tags: chips + "+ Add tag" input. Enter or comma adds; Backspace on empty removes the last.
	let tagDraft = $state('');
	let tagFocus = $state(false);
	const tagSlugs = $derived(new Set(tags.map(tagSlug)));
	const tagMatches = $derived.by(() => {
		const q = tagDraft.trim().toLowerCase();
		if (!q) return [];
		return tagSuggestions
			.filter((t) => t.toLowerCase().includes(q) && !tagSlugs.has(tagSlug(t)))
			.slice(0, 6);
	});

	function addTag(raw: string) {
		const name = cleanTagName(raw);
		const slug = tagSlug(name);
		tagDraft = '';
		if (!name || !slug || tagSlugs.has(slug) || tags.length >= TAGS_PER_POST_MAX) return;
		// Reuse the existing spelling when the tag already exists.
		const existing = tagSuggestions.find((t) => tagSlug(t) === slug);
		tags = [...tags, existing ?? name];
	}

	function removeTag(i: number) {
		tags = tags.filter((_, j) => j !== i);
	}

	function onTagKey(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ',') {
			e.preventDefault();
			if (tagDraft.trim()) addTag(tagDraft);
		} else if (e.key === 'Backspace' && !tagDraft && tags.length) {
			removeTag(tags.length - 1);
		} else if (e.key === 'Escape') {
			tagDraft = '';
		}
	}

	const actionLabel: Record<string, string> = {
		create: 'Created',
		save: 'Saved',
		submit: 'Submitted for review',
		publish: 'Published',
		archive: 'Archived',
		restore: 'Restored a version'
	};

	function confirmRestore(e: MouseEvent) {
		if (
			!confirm(
				'Restore this version? The title, dek, excerpt and body will be replaced. Unsaved changes in the editor will be lost.'
			)
		) {
			e.preventDefault();
		}
	}
</script>

<div class="side">
	<div class="tabs" role="tablist" aria-label="Post settings">
		{#each [['story', 'Story'], ['seo', 'SEO'], ['history', 'History']] as [k, l] (k)}
			<button
				type="button"
				role="tab"
				id="tab-{k}"
				aria-controls="panel-{k}"
				aria-selected={tab === k}
				class:on={tab === k}
				onclick={() => (tab = k as typeof tab)}
			>
				{l}
			</button>
		{/each}
	</div>

	<!-- Story -->
	<div role="tabpanel" id="panel-story" aria-labelledby="tab-story" hidden={tab !== 'story'}>
		<div class="field">
			<span class="field-label" id="status-label">Status</span>
			<div class="seg" role="group" aria-labelledby="status-label">
				{#each steps as s (s.k)}
					<span class="seg-item" class:on={current === s.k} aria-current={current === s.k}>
						{s.l}
					</span>
				{/each}
			</div>
			{#if current === 'archived'}
				<p class="hint">Archived: hidden from the public site.</p>
			{/if}
		</div>

		<div class="field">
			<label for="meta-desk">Desk</label>
			<select
				id="meta-desk"
				name="categoryId"
				bind:value={categoryId}
				required
				oninvalid={() => (tab = 'story')}
			>
				<option value={undefined} disabled>Choose a desk…</option>
				{#each categories as c (c.id)}
					<option value={c.id}>{c.name}</option>
				{/each}
			</select>
		</div>

		<div class="field">
			<label for="meta-tag-input">Tags</label>
			<input type="hidden" name="tagsPresent" value="1" />
			{#each tags as t (t)}
				<input type="hidden" name="tags" value={t} />
			{/each}
			<div class="tagbox">
				{#each tags as t, i (t)}
					<span class="tagchip">
						{t}
						<button type="button" aria-label="Remove tag {t}" onclick={() => removeTag(i)}>
							×
						</button>
					</span>
				{/each}
				<input
					id="meta-tag-input"
					type="text"
					placeholder="+ Add tag"
					autocomplete="off"
					maxlength="100"
					bind:value={tagDraft}
					onkeydown={onTagKey}
					onfocus={() => (tagFocus = true)}
					onblur={() => {
						tagFocus = false;
						if (tagDraft.trim()) addTag(tagDraft);
					}}
					aria-describedby="meta-tag-hint"
				/>
			</div>
			{#if tagFocus && tagMatches.length}
				<div class="tag-suggest" role="listbox" aria-label="Existing tags">
					{#each tagMatches as m (m)}
						<button
							type="button"
							role="option"
							aria-selected="false"
							onmousedown={(e) => {
								e.preventDefault();
								addTag(m);
							}}
						>
							{m}
						</button>
					{/each}
				</div>
			{/if}
			<div class="hint" id="meta-tag-hint">Press Enter or comma to add.</div>
		</div>

		<div class="field">
			<span class="field-label">Author</span>
			<div class="author">
				{#if author.image}
					<img src={author.image} alt="" class="avatar" />
				{:else}
					<span class="avatar">{initials(author.name, 3) || '?'}</span>
				{/if}
				<div class="min-w-0 flex-1">
					<div class="author-name">{author.name}</div>
					<div class="author-role">{roleLabel}</div>
				</div>
			</div>
		</div>

		{#if isEditor}
			<div class="field">
				<label for="meta-publish-at">Publish at</label>
				<input
					id="meta-publish-at"
					type="datetime-local"
					name="publishedAt"
					bind:value={publishedAt}
				/>
				{#if goLiveIn}
					<div class="hint">
						Will go live in <b style="color:var(--orange-deep);">{goLiveIn}</b>
					</div>
				{:else}
					<div class="hint">Leave blank to publish immediately.</div>
				{/if}
			</div>

			<div class="field">
				<span class="field-label">Featured</span>
				<label class="switch-row">
					<input
						type="checkbox"
						name="isFeatured"
						bind:checked={isFeatured}
						class="sr-only"
						role="switch"
					/>
					<span class="switch" aria-hidden="true"></span>
					<span style="font-size:12.5px;">Pin to Front Page hero</span>
				</label>
				{#if isFeatured}
					<label class="rank">
						<span>Hero position</span>
						<input
							type="number"
							name="featuredRank"
							bind:value={featuredRank}
							min="1"
							max="9"
							placeholder="1–9"
						/>
					</label>
				{/if}
			</div>
		{/if}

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
			<p class="hint" style="margin:0;">Reminder only, not saved.</p>
		</fieldset>
	</div>

	<!-- SEO -->
	<div role="tabpanel" id="panel-seo" aria-labelledby="tab-seo" hidden={tab !== 'seo'}>
		<div class="field">
			<label for="meta-slug">Permalink</label>
			<div class="flex items-center" style="gap:8px;">
				<input
					id="meta-slug"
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
						class="abtn ghost sm"
						onclick={() => {
							slugLocked = false;
							slug = slugify(title);
						}}
					>
						Reset
					</button>
				{/if}
			</div>
			<div class="hint">Built from the title until you edit it.</div>
		</div>

		<div class="field">
			<label for="meta-excerpt">Excerpt</label>
			<textarea
				id="meta-excerpt"
				name="excerpt"
				bind:value={excerpt}
				rows="4"
				maxlength="500"
				placeholder="Short summary for cards, search and link previews"
			></textarea>
			<div class="hint">{excerptLeft} characters left</div>
		</div>

		<div class="field">
			<span class="field-label">Search preview</span>
			<div class="serp">
				<div class="serp-url">
					…/{categories.find((c) => c.id === categoryId)?.slug ?? 'desk'}/{slug || 'permalink'}
				</div>
				<div class="serp-title">{title || 'Untitled story'}</div>
				<div class="serp-desc">{excerpt || 'Add an excerpt to control this summary.'}</div>
			</div>
		</div>
	</div>

	<!-- History -->
	<div role="tabpanel" id="panel-history" aria-labelledby="tab-history" hidden={tab !== 'history'}>
		{#if history}
			<dl class="hist">
				<div>
					<dt>Created</dt>
					<dd>{fmtFull(history.createdAt)}</dd>
				</div>
				<div>
					<dt>Last saved</dt>
					<dd>{fmtFull(history.updatedAt)}</dd>
				</div>
				<div>
					<dt>{current === 'scheduled' ? 'Goes live' : 'Published'}</dt>
					<dd>{history.publishedAt ? fmtFull(history.publishedAt) : 'Not yet'}</dd>
				</div>
				<div>
					<dt>Reads</dt>
					<dd>{history.viewCount.toLocaleString('en-US')}</dd>
				</div>
			</dl>

			<div class="kicker" style="margin:20px 0 6px;">Versions</div>
			{#if revisions.length}
				<ol class="revs">
					{#each revisions as r, i (r.id)}
						<li class="rev">
							<div class="min-w-0 flex-1">
								<div class="rev-what">
									{actionLabel[r.action] ?? r.action}{#if i === 0}<span class="rev-now">
											· current</span
										>{/if}
								</div>
								<div class="rev-meta">{r.editorName} · {fmtFull(r.createdAt)}</div>
								<div class="rev-title" title={r.title}>{r.title}</div>
							</div>
							{#if canRestore && i > 0}
								<button
									type="submit"
									formaction="?/restore"
									formnovalidate
									name="revisionId"
									value={r.id}
									class="abtn ghost sm"
									aria-label="Restore the version from {fmtFull(r.createdAt)}"
									onclick={confirmRestore}
								>
									Restore
								</button>
							{/if}
						</li>
					{/each}
				</ol>
				{#if revisions.length >= 50}
					<p class="hint" style="margin-top:8px;">Showing the latest 50 versions.</p>
				{/if}
			{:else}
				<p class="hint">
					No saved versions yet. A version is kept each time this story is saved, submitted,
					published or archived.
				</p>
			{/if}
		{:else}
			<p class="hint">Not saved yet. History starts once you save the draft.</p>
		{/if}
	</div>
</div>

<style>
	.side {
		display: flex;
		flex-direction: column;
	}
	.tabs {
		display: flex;
		gap: 4px;
		padding: 4px;
		background: var(--paper-2);
		border-radius: 8px;
		margin-bottom: 18px;
	}
	.tabs button {
		flex: 1;
		padding: 7px 0;
		min-height: 32px;
		border-radius: 5px;
		font-size: 12px;
		font-weight: 500;
		color: var(--muted);
	}
	.tabs button.on {
		background: #fff;
		color: var(--ink);
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
	}

	.seg {
		display: flex;
		gap: 6px;
	}
	.seg-item {
		flex: 1;
		min-width: 0;
		text-align: center;
		padding: 8px 0;
		font-size: 11.5px;
		border-radius: 5px;
		font-family: var(--f-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
		border: 1px solid var(--line);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.seg-item.on {
		background: var(--ink);
		color: #fff;
		border-color: var(--ink);
	}

	.author {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 0;
	}
	.avatar {
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: var(--orange);
		color: #fff;
		display: grid;
		place-items: center;
		font-size: 10.5px;
		font-weight: 600;
		flex-shrink: 0;
		object-fit: cover;
	}
	.author-name {
		font-size: 12.5px;
		font-weight: 500;
	}
	.author-role {
		font-size: 10.5px;
		color: var(--muted);
	}

	.switch-row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
		min-height: 40px;
		background: #fcfaf5;
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	.switch {
		width: 28px;
		height: 16px;
		border-radius: 99px;
		background: var(--muted-2);
		position: relative;
		flex-shrink: 0;
		transition: background 0.15s ease;
	}
	.switch::after {
		content: '';
		position: absolute;
		left: 2px;
		top: 2px;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: #fff;
		transition: transform 0.15s ease;
	}
	.switch-row input:checked + .switch {
		background: var(--orange);
	}
	.switch-row input:checked + .switch::after {
		transform: translateX(12px);
	}
	.switch-row input:focus-visible + .switch {
		outline: 2px solid var(--orange);
		outline-offset: 2px;
	}
	.rank {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		font-size: 12px;
		color: var(--muted);
		margin-top: 4px;
	}
	.rank input {
		width: 80px !important;
	}

	.checklist {
		margin: 20px 0 0;
		padding: 14px;
		border: 1px solid var(--line);
		border-radius: 8px;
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
		color: var(--ink-2);
		cursor: pointer;
		min-height: 24px;
	}
	.checklist-item input {
		width: 14px;
		height: 14px;
		margin: 0;
		accent-color: var(--leaf);
	}
	.checklist-item.done span {
		color: var(--muted);
		text-decoration: line-through;
	}

	.serp {
		padding: 12px;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: #fcfaf5;
		min-width: 0;
	}
	.serp-url {
		font-size: 11px;
		color: var(--muted);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.serp-title {
		font-family: var(--f-display);
		font-size: 16px;
		font-weight: 600;
		color: var(--ink);
		margin-top: 2px;
		line-height: 1.25;
	}
	.serp-desc {
		font-size: 12px;
		color: var(--ink-2);
		margin-top: 4px;
		line-height: 1.45;
	}

	.hist {
		margin: 0;
		display: flex;
		flex-direction: column;
	}
	.hist > div {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 10px 0;
		border-bottom: 1px solid var(--line-2);
		font-size: 12.5px;
	}
	.hist dt {
		font-family: var(--f-mono);
		font-size: 10px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.hist dd {
		margin: 0;
		text-align: right;
		color: var(--ink);
	}
	.hint {
		font-size: 11px;
		color: var(--muted);
	}

	/* Tags (design: orange pills with ×, inline "+ Add tag" input) */
	.field {
		position: relative;
	}
	.tagbox {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding: 8px 10px;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: #fcfaf5;
	}
	.tagbox:focus-within {
		outline: 2px solid var(--orange);
		outline-offset: -1px;
	}
	.tagchip {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 11.5px;
		padding: 3px 4px 3px 8px;
		background: var(--orange-soft);
		color: var(--orange-deep);
		border-radius: 999px;
		font-family: var(--f-mono);
		letter-spacing: 0.05em;
		max-width: 100%;
	}
	.tagchip button {
		display: inline-grid;
		place-items: center;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		color: var(--orange-deep);
		opacity: 0.6;
		font-size: 13px;
		line-height: 1;
	}
	.tagchip button:hover,
	.tagchip button:focus-visible {
		opacity: 1;
		background: rgba(0, 0, 0, 0.06);
	}
	.tagbox input {
		flex: 1;
		min-width: 80px;
		border: 0 !important;
		background: transparent !important;
		outline: none;
		font-size: 12px;
		padding: 2px 0 !important;
		width: auto !important;
		min-height: 0 !important;
		box-shadow: none !important;
	}
	.tag-suggest {
		position: absolute;
		left: 0;
		right: 0;
		z-index: 20;
		margin-top: 4px;
		display: flex;
		flex-direction: column;
		background: #fff;
		border: 1px solid var(--line);
		border-radius: 6px;
		box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
		padding: 4px;
	}
	.tag-suggest button {
		text-align: left;
		padding: 7px 10px;
		min-height: 32px;
		border-radius: 4px;
		font-size: 12.5px;
		color: var(--ink);
	}
	.tag-suggest button:hover {
		background: var(--paper-2);
	}

	/* History: saved versions */
	.revs {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.rev {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 10px 0;
		border-bottom: 1px solid var(--line-2);
	}
	.rev-what {
		font-size: 12.5px;
		font-weight: 500;
		color: var(--ink);
	}
	.rev-now {
		color: var(--leaf);
		font-weight: 400;
	}
	.rev-meta {
		font-size: 11px;
		color: var(--muted);
		margin-top: 2px;
	}
	.rev-title {
		font-size: 11.5px;
		color: var(--ink-2);
		margin-top: 2px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
