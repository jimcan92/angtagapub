<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowLeft } from '@lucide/svelte';
	import RichEditor from '$lib/components/RichEditor.svelte';
	import PostEditorMeta from '$lib/components/PostEditorMeta.svelte';

	let { data, form } = $props();

	let title = $state('');
	let slug = $state('');
	let subtitle = $state('');
	let excerpt = $state('');
	let categoryId = $state<number | undefined>(undefined);
	let coverImageUrl = $state('');
	let isFeatured = $state(false);
	let featuredRank = $state('');
	let publishedAt = $state('');
	let body = $state('');
	let saving = $state(false);

	const isEditor = $derived(data.role === 'editor');
</script>

<div class="editor-shell">
	<header class="bar">
		<div class="bar-left">
			<a href="/admin/posts" class="bar-back" aria-label="All posts">
				<ArrowLeft class="h-5 w-5" />
			</a>
			<span class="status-pill">New draft</span>
		</div>
		<div class="bar-right">
			<a href="/admin/posts" class="abtn abtn-ghost">Cancel</a>
			<button
				form="post-form"
				type="submit"
				class="abtn abtn-primary"
				disabled={saving}
			>
				{saving ? 'Saving…' : 'Save draft'}
			</button>
		</div>
	</header>

	{#if form?.error}
		<div class="banner err">{form.error}</div>
	{/if}

	<form
		id="post-form"
		method="post"
		action="?/save"
		use:enhance={() => {
			saving = true;
			return async ({ update }) => {
				await update();
				saving = false;
			};
		}}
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
				bind:publishedAt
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
