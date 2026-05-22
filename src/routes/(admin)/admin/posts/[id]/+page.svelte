<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { ArrowLeft, ExternalLink, MoreHorizontal } from '@lucide/svelte';
	import RichEditor from '$lib/components/RichEditor.svelte';
	import PostEditorMeta from '$lib/components/PostEditorMeta.svelte';
	import { formatDate } from '$lib/utils';

	let { data, form } = $props();
	const post = $derived(data.post);
	const initial = untrack(() => data.post);

	let title = $state(initial.title);
	let slug = $state(initial.slug);
	let subtitle = $state(initial.subtitle ?? '');
	let excerpt = $state(initial.excerpt ?? '');
	let categoryId = $state<number | undefined>(initial.categoryId);
	let coverImageUrl = $state(initial.coverImageUrl ?? '');
	let isFeatured = $state(!!initial.isFeatured);
	let featuredRank = $state(initial.featuredRank != null ? String(initial.featuredRank) : '');
	let publishedAtLocal = $state(
		initial.publishedAt
			? new Date(initial.publishedAt as unknown as string).toISOString().slice(0, 16)
			: ''
	);
	let body = $state(initial.body ?? '');
	let busy = $state(false);
	let activeAction = $state<string | null>(null);
	let moreOpen = $state(false);

	const isEditor = $derived(data.role === 'editor');
	const status = $derived(post.status);
	const statusLabel: Record<string, string> = {
		draft: 'Draft',
		pending: 'In review',
		published: 'Published',
		archived: 'Archived'
	};
	const categorySlug = $derived(data.categories.find((c) => c.id === post.categoryId)?.slug ?? '');
	const isFutureSchedule = $derived(
		publishedAtLocal && new Date(publishedAtLocal) > new Date()
	);

	function track(action: string) {
		return () => {
			busy = true;
			activeAction = action;
			return async ({ update }: { update: () => Promise<void> }) => {
				await update();
				busy = false;
				activeAction = null;
			};
		};
	}
</script>

<div class="editor-shell">
	<header class="bar">
		<div class="bar-left">
			<a href="/admin/posts" class="bar-back" aria-label="All posts">
				<ArrowLeft class="h-5 w-5" />
			</a>
			<span class="status-pill status-{status}">{statusLabel[status] ?? status}</span>
			<span class="saved-at">
				Last saved {formatDate(post.updatedAt)}
				{#if form?.saved}· just now{/if}
			</span>
		</div>
		<div class="bar-right">
			{#if status === 'published' && post.slug && categorySlug}
				<a
					href="/{categorySlug}/{post.slug}"
					target="_blank"
					rel="noopener"
					class="abtn abtn-ghost"
				>
					<ExternalLink class="h-4 w-4" />
					Preview
				</a>
			{/if}

			<button
				form="post-form"
				type="submit"
				formaction="?/save"
				class="abtn abtn-ghost"
				disabled={busy}
				onclick={track('save')}
			>
				{busy && activeAction === 'save' ? 'Saving…' : 'Save'}
			</button>

			{#if status === 'draft'}
				<button
					form="post-form"
					type="submit"
					formaction="?/submit"
					class="abtn abtn-dark"
					disabled={busy}
					onclick={track('submit')}
				>
					Submit for review
				</button>
			{/if}

			{#if isEditor}
				<button
					form="post-form"
					type="submit"
					formaction="?/publish"
					class="abtn abtn-primary"
					disabled={busy}
					onclick={track('publish')}
				>
					{isFutureSchedule ? 'Schedule' : 'Publish'}
				</button>

				<div class="more">
					<button
						type="button"
						class="bar-back"
						aria-label="More actions"
						onclick={() => (moreOpen = !moreOpen)}
					>
						<MoreHorizontal class="h-5 w-5" />
					</button>
					{#if moreOpen}
						<div class="more-menu" role="menu">
							{#if status !== 'archived'}
								<button
									form="post-form"
									type="submit"
									formaction="?/archive"
									class="more-item"
									disabled={busy}
									onclick={track('archive')}
								>
									Archive
								</button>
							{/if}
							<button
								form="post-form"
								type="submit"
								formaction="?/delete"
								class="more-item danger"
								disabled={busy}
								onclick={(e) => {
									if (!confirm('Delete this post? This cannot be undone.')) e.preventDefault();
								}}
							>
								Delete
							</button>
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</header>

	{#if form?.error}
		<div class="banner err">{form.error}</div>
	{/if}

	<form
		id="post-form"
		method="post"
		use:enhance={track('save')}
		class="grid"
	>
		<div class="canvas-col">
			<input
				type="text"
				name="title"
				bind:value={title}
				placeholder="Title"
				class="title-input"
				required
			/>
			<RichEditor bind:value={body} name="body" />
		</div>

		<aside class="side-col">
			<PostEditorMeta
				{title}
				bind:slug
				bind:subtitle
				bind:excerpt
				bind:categoryId
				bind:coverImageUrl
				bind:isFeatured
				bind:featuredRank
				bind:publishedAt={publishedAtLocal}
				categories={data.categories}
				{isEditor}
			/>
		</aside>
	</form>
</div>

<style>
	.editor-shell {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin: -8px -8px 0;
	}
	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 10px 12px;
		background: #fff;
		border: 1px solid var(--color-line);
		border-radius: 10px;
		position: sticky;
		top: 8px;
		z-index: 20;
	}
	.bar-left,
	.bar-right {
		display: flex;
		align-items: center;
		gap: 10px;
		flex-wrap: wrap;
	}
	.bar-back {
		display: inline-grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 999px;
		color: var(--color-ink-2);
		transition: background 0.12s ease;
	}
	.bar-back:hover {
		background: var(--color-paper-2);
	}
	.status-pill {
		font-family: var(--font-mono);
		font-size: 10.5px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		padding: 4px 8px;
		border-radius: 999px;
		border: 1px solid var(--color-line);
		color: var(--color-ink-2);
	}
	.status-pill.status-published {
		background: var(--color-orange);
		color: #fff;
		border-color: var(--color-orange);
	}
	.status-pill.status-pending {
		background: #f4e6c8;
		color: #6b4a00;
	}
	.status-pill.status-archived {
		color: var(--color-muted);
	}
	.saved-at {
		font-size: 12px;
		color: var(--color-muted);
	}
	.more {
		position: relative;
	}
	.more-menu {
		position: absolute;
		right: 0;
		top: calc(100% + 6px);
		min-width: 160px;
		background: #fff;
		border: 1px solid var(--color-line);
		border-radius: 8px;
		padding: 6px;
		box-shadow: 0 8px 22px rgba(0, 0, 0, 0.08);
	}
	.more-item {
		display: block;
		width: 100%;
		text-align: left;
		padding: 8px 10px;
		border-radius: 5px;
		font-size: 13px;
		color: var(--color-ink);
	}
	.more-item:hover {
		background: var(--color-paper-2);
	}
	.more-item.danger {
		color: #b3261e;
	}

	.banner.err {
		padding: 10px 14px;
		background: #fef1f0;
		border: 1px solid #f4c8c4;
		border-radius: 8px;
		color: #b3261e;
		font-size: 13px;
	}

	.grid {
		display: grid;
		grid-template-columns: 1fr;
		gap: 16px;
	}
	@media (min-width: 1024px) {
		.grid {
			grid-template-columns: minmax(0, 1fr) 320px;
		}
	}
	.canvas-col {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
	}
	.side-col {
		min-width: 0;
	}
</style>
