<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { MoreHorizontal } from '@lucide/svelte';
	import RichEditor from '$lib/components/RichEditor.svelte';
	import PostEditorMeta from '$lib/components/PostEditorMeta.svelte';
	import { displayStatus, fmtFull } from '$lib/components/admin/format';

	type Category = { id: number; name: string; slug: string };
	type Author = { name: string; image: string | null; role: string | null };
	type Revision = {
		id: number;
		action: string;
		status: string;
		title: string;
		editorName: string;
		createdAt: Date | string;
	};
	type Post = {
		id: number;
		title: string;
		slug: string;
		subtitle: string | null;
		excerpt: string | null;
		body: string;
		coverImageUrl: string | null;
		categoryId: number;
		status: string;
		isFeatured: boolean;
		featuredRank: number | null;
		publishedAt: Date | string | null;
		viewCount: number;
		createdAt: Date | string;
		updatedAt: Date | string;
	};

	let {
		post = null,
		categories,
		isEditor,
		author,
		now,
		form = null,
		tags: initialTags = [],
		tagSuggestions = [],
		revisions = [],
		canRestore = false
	}: {
		/** null on the new-post screen. */
		post?: Post | null;
		categories: Category[];
		isEditor: boolean;
		author: Author;
		now: number;
		form?: { error?: string; saved?: boolean } | null;
		/** Saved tag names for this post. */
		tags?: string[];
		/** Existing tag names, for the "+ Add tag" suggestions. */
		tagSuggestions?: string[];
		/** Saved versions, newest first (History tab). */
		revisions?: Revision[];
		/** Editors and the post's own author may restore a version. */
		canRestore?: boolean;
	} = $props();

	const initial = untrack(() => post);
	const isNew = !initial;

	let title = $state(initial?.title ?? '');
	let slug = $state(initial?.slug ?? '');
	let subtitle = $state(initial?.subtitle ?? '');
	let excerpt = $state(initial?.excerpt ?? '');
	let categoryId = $state<number | undefined>(initial?.categoryId);
	let coverImageUrl = $state(initial?.coverImageUrl ?? '');
	let isFeatured = $state(!!initial?.isFeatured);
	let featuredRank = $state(initial?.featuredRank != null ? String(initial.featuredRank) : '');
	let publishedAt = $state(
		initial?.publishedAt
			? new Date(initial.publishedAt as unknown as string).toISOString().slice(0, 16)
			: ''
	);
	let body = $state(initial?.body ?? '');
	let tags = $state<string[]>(untrack(() => [...initialTags]));

	let busy = $state(false);
	let activeAction = $state<string | null>(null);
	let moreOpen = $state(false);
	let uploading = $state(false);
	let uploadError = $state<string | null>(null);
	let coverUrlDraft = $state('');

	const status = $derived(post?.status ?? 'draft');
	const ds = $derived(displayStatus(status, post?.publishedAt ?? null, now));
	const statusWord: Record<string, string> = {
		draft: 'Draft',
		review: 'In review',
		scheduled: 'Scheduled',
		published: 'Published',
		archived: 'Archived'
	};
	const desk = $derived(categories.find((c) => c.id === categoryId));
	const savedDesk = $derived(categories.find((c) => c.id === post?.categoryId));
	const isFutureSchedule = $derived(!!publishedAt && new Date(publishedAt).getTime() > now);
	const canPreview = $derived(ds === 'published' && !!post?.slug && !!savedDesk);

	function track({ submitter }: { submitter: HTMLElement | null }) {
		busy = true;
		const fa = submitter?.getAttribute('formaction') ?? '?/save';
		activeAction = fa.replace('?/', '');
		moreOpen = false;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = false;
			activeAction = null;
		};
	}

	function confirmClick(message: string) {
		return (e: MouseEvent) => {
			if (!confirm(message)) e.preventDefault();
		};
	}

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

<svelte:window
	onclick={(e) => {
		if (moreOpen && !(e.target as HTMLElement).closest('.ed-more')) moreOpen = false;
	}}
	onkeydown={(e) => {
		if (e.key === 'Escape') moreOpen = false;
	}}
/>

<div class="ed">
	<!-- Top bar -->
	<header class="ed-bar">
		<div class="ed-bar-left">
			<a href="/admin/posts" class="abtn ghost" style="padding:6px 10px;">← Posts</a>
			<div class="min-w-0">
				<div class="ed-bar-title">{title.trim() || 'Untitled story'}</div>
				<div class="ed-bar-meta">
					{#if isNew}
						{desk?.name ?? 'No desk'} · New draft · Not saved yet
					{:else}
						{savedDesk?.name ?? 'No desk'} · {statusWord[ds]} · Last saved {fmtFull(
							post?.updatedAt
						)}
						{#if form?.saved}· just now{/if}
					{/if}
				</div>
			</div>
		</div>

		<div class="ed-bar-right">
			{#if isNew}
				<a href="/admin/posts" class="abtn ghost">Cancel</a>
				<button form="post-form" type="submit" class="abtn primary" disabled={busy}>
					{busy ? 'Saving…' : 'Save draft'}
				</button>
			{:else}
				{#if canPreview}
					<a
						href="/{savedDesk?.slug}/{post?.slug}"
						target="_blank"
						rel="noopener"
						class="abtn ghost">Preview ↗</a
					>
				{/if}

				<button
					form="post-form"
					type="submit"
					formaction="?/save"
					class="abtn ghost"
					disabled={busy}
				>
					{busy && activeAction === 'save' ? 'Saving…' : status === 'draft' ? 'Save draft' : 'Save'}
				</button>

				{#if status === 'draft'}
					<button
						form="post-form"
						type="submit"
						formaction="?/submit"
						class="abtn dark"
						disabled={busy}
					>
						{busy && activeAction === 'submit' ? 'Submitting…' : 'Submit for review'}
					</button>
				{/if}

				{#if isEditor}
					<button
						form="post-form"
						type="submit"
						formaction="?/publish"
						class="abtn primary"
						disabled={busy}
					>
						{busy && activeAction === 'publish'
							? 'Publishing…'
							: isFutureSchedule
								? 'Schedule'
								: 'Publish'}
					</button>

					<div class="ed-more relative">
						<button
							type="button"
							class="icon-btn"
							style="width:36px;height:36px;"
							aria-label="More actions"
							aria-expanded={moreOpen}
							onclick={() => (moreOpen = !moreOpen)}
						>
							<MoreHorizontal size={18} />
						</button>
						{#if moreOpen}
							<div class="menu" role="menu">
								{#if status !== 'archived'}
									<button
										form="post-form"
										type="submit"
										formaction="?/archive"
										formnovalidate
										class="menu-item"
										role="menuitem"
										disabled={busy}
										onclick={confirmClick(
											'Archive this post? It will be removed from the public site.'
										)}
									>
										Archive
									</button>
								{/if}
								<button
									form="post-form"
									type="submit"
									formaction="?/delete"
									formnovalidate
									class="menu-item danger"
									role="menuitem"
									disabled={busy}
									onclick={confirmClick('Delete this post? This cannot be undone.')}
								>
									Delete
								</button>
							</div>
						{/if}
					</div>
				{/if}
			{/if}
		</div>
	</header>

	{#if form?.error}
		<div class="notice err ed-error" role="alert">{form.error}</div>
	{/if}

	<form id="post-form" method="post" action="?/save" use:enhance={track} class="ed-body">
		<div class="ed-main">
			<RichEditor bind:value={body} name="body" bare>
				{#snippet intro()}
					<div class="ed-head">
						<div class="kicker" style="margin-bottom:8px;">{desk?.name ?? 'Choose a desk'}</div>
						<label class="sr-only" for="post-title">Title</label>
						<input
							id="post-title"
							type="text"
							name="title"
							bind:value={title}
							placeholder="Headline"
							class="ed-title"
							required
						/>
						<label class="sr-only" for="post-subtitle">Subtitle</label>
						<input
							id="post-subtitle"
							type="text"
							name="subtitle"
							bind:value={subtitle}
							placeholder="Add a one-line dek…"
							class="ed-dek"
						/>
					</div>

					<input type="hidden" name="coverImageUrl" value={coverImageUrl} />
					<div class="ed-cover">
						{#if coverImageUrl}
							<div class="ed-cover-img">
								<img src={coverImageUrl} alt="Cover" />
								<div class="ed-cover-bar">
									<span>Cover image</span>
									<span class="ml-auto flex" style="gap:6px;">
										<label class="cover-btn light">
											<input type="file" accept="image/*" class="sr-only" onchange={onUpload} />
											{uploading ? 'Uploading…' : 'Replace'}
										</label>
										<button type="button" class="cover-btn" onclick={() => (coverImageUrl = '')}>
											Remove
										</button>
									</span>
								</div>
							</div>
						{:else}
							<div class="ed-cover-empty">
								<div
									style="font-family:var(--f-mono);font-size:10.5px;letter-spacing:0.14em;text-transform:uppercase;color:var(--orange-deep);"
								>
									Cover image
								</div>
								<div class="flex flex-wrap items-center justify-center" style="gap:8px;">
									<label class="abtn ghost" style="cursor:pointer;">
										<input type="file" accept="image/*" class="sr-only" onchange={onUpload} />
										{uploading ? 'Uploading…' : 'Upload image'}
									</label>
									<a href="/admin/media" target="_blank" rel="noopener" class="abtn ghost"
										>Media library ↗</a
									>
								</div>
								<div class="flex w-full items-center" style="gap:8px;max-width:420px;">
									<label class="sr-only" for="cover-url">Cover image URL</label>
									<input
										id="cover-url"
										type="text"
										class="ed-cover-url"
										placeholder="or paste an image URL"
										bind:value={coverUrlDraft}
										onkeydown={(e) => {
											if (e.key === 'Enter') {
												e.preventDefault();
												if (coverUrlDraft.trim()) coverImageUrl = coverUrlDraft.trim();
											}
										}}
									/>
									<button
										type="button"
										class="abtn ghost sm"
										disabled={!coverUrlDraft.trim()}
										onclick={() => (coverImageUrl = coverUrlDraft.trim())}
									>
										Use
									</button>
								</div>
							</div>
						{/if}
						{#if uploadError}
							<p class="notice err" style="margin-top:8px;">{uploadError}</p>
						{/if}
					</div>
				{/snippet}
			</RichEditor>
		</div>

		<aside class="ed-side" aria-label="Post settings">
			<PostEditorMeta
				{title}
				bind:slug
				bind:excerpt
				bind:categoryId
				bind:isFeatured
				bind:featuredRank
				bind:publishedAt
				bind:tags
				{tagSuggestions}
				{revisions}
				{canRestore}
				{categories}
				{isEditor}
				{status}
				{author}
				{now}
				history={post
					? {
							createdAt: post.createdAt,
							updatedAt: post.updatedAt,
							publishedAt: post.publishedAt,
							viewCount: post.viewCount
						}
					: null}
			/>
		</aside>
	</form>
</div>

<style>
	.ed {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
		background: #f6f1e6;
	}
	.ed-bar {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 10px 16px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--line);
		background: #fff;
		position: sticky;
		top: 0;
		z-index: 30;
	}
	.ed-bar-left {
		display: flex;
		align-items: center;
		gap: 14px;
		min-width: 0;
		flex: 1 1 320px;
		font-size: 13px;
	}
	.ed-bar-title {
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.ed-bar-meta {
		font-size: 11px;
		color: var(--muted);
		font-family: var(--f-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.ed-bar-right {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		align-items: center;
	}
	.ed-error {
		margin: 12px 16px 0;
	}

	.ed-body {
		display: flex;
		flex-direction: column;
		flex: 1;
	}
	.ed-main {
		padding: 20px 16px 40px;
		min-width: 0;
	}
	.ed-side {
		background: #fff;
		border-top: 1px solid var(--line-2);
		padding: 22px 16px;
		min-width: 0;
	}

	.ed-head {
		margin-bottom: 14px;
	}
	.ed-title {
		width: 100%;
		font-family: var(--f-display);
		font-size: 30px;
		font-weight: 600;
		border: 0;
		background: transparent;
		padding: 0;
		letter-spacing: -0.02em;
		line-height: 1.1;
		outline: none;
		color: var(--ink);
	}
	.ed-dek {
		width: 100%;
		margin-top: 16px;
		font-family: var(--f-display);
		font-style: italic;
		font-size: 18px;
		color: var(--ink-2);
		border: 0;
		background: transparent;
		padding: 0;
		outline: none;
		line-height: 1.4;
	}
	.ed-title::placeholder,
	.ed-dek::placeholder {
		color: var(--muted-2);
	}
	.ed-title:focus-visible,
	.ed-dek:focus-visible {
		box-shadow: 0 2px 0 var(--orange);
	}

	.ed-cover {
		margin: 28px 0;
	}
	.ed-cover-img,
	.ed-cover-empty {
		border: 1.5px dashed var(--orange);
		border-radius: 8px;
		padding: 6px;
		background: var(--orange-pale);
	}
	.ed-cover-img {
		position: relative;
	}
	.ed-cover-img img {
		display: block;
		width: 100%;
		aspect-ratio: 21 / 9;
		object-fit: cover;
		border-radius: 6px;
	}
	.ed-cover-bar {
		position: absolute;
		inset: 6px;
		display: flex;
		align-items: flex-end;
		padding: 14px;
		border-radius: 6px;
		background: linear-gradient(180deg, transparent 60%, rgba(0, 0, 0, 0.4));
		color: #fff;
		font-family: var(--f-mono);
		font-size: 10.5px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	.cover-btn {
		padding: 4px 8px;
		min-height: 26px;
		background: rgba(255, 255, 255, 0.2);
		color: #fff;
		border-radius: 4px;
		font-size: 10px;
		font-family: var(--f-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
	}
	.cover-btn.light {
		background: #fff;
		color: var(--ink);
	}
	.ed-cover-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		min-height: 180px;
		padding: 20px;
		text-align: center;
	}
	.ed-cover-url {
		flex: 1;
		min-width: 0;
		font: inherit;
		font-size: 13px;
		padding: 7px 10px;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: #fff;
		color: var(--ink);
	}
	.ed-cover-url:focus {
		outline: 2px solid var(--orange);
		outline-offset: -1px;
	}

	@media (min-width: 640px) {
		.ed-bar {
			padding: 12px 24px;
		}
		.ed-main {
			padding: 28px 32px 48px;
		}
		.ed-title {
			font-size: 38px;
		}
		.ed-dek {
			font-size: 19px;
		}
	}

	/* Desktop: fixed-height app screen, like the design (main scrolls, side panel full height). */
	@media (min-width: 1024px) {
		.ed {
			height: 100vh;
			min-height: 0;
			overflow: hidden;
		}
		.ed-bar {
			position: static;
			flex-wrap: nowrap;
		}
		.ed-body {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 320px;
			min-height: 0;
			overflow: hidden;
		}
		.ed-main {
			padding: 28px 56px 56px;
			overflow: auto;
		}
		.ed-side {
			border-top: 0;
			border-left: 1px solid var(--line-2);
			padding: 22px;
			overflow: auto;
		}
		.ed-main,
		.ed-side {
			scrollbar-width: thin;
			scrollbar-color: rgba(0, 0, 0, 0.15) transparent;
		}
	}
</style>
