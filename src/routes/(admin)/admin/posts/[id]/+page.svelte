<script lang="ts">
	import PostEditor from '$lib/components/admin/PostEditor.svelte';

	let { data, form } = $props();

	// After "Restore", remount the editor so its fields pick up the restored text.
	let restoreKey = $state(0);
	$effect(() => {
		const r = (form as { restored?: number } | null)?.restored;
		if (r) restoreKey = r;
	});
</script>

<svelte:head><title>{data.post.title || 'Edit post'} · Ang Taga CMS</title></svelte:head>

{#key `${data.post.id}:${restoreKey}`}
	<PostEditor
		post={data.post}
		categories={data.categories}
		isEditor={data.role === 'editor'}
		author={data.author}
		now={data.now}
		{form}
		tags={data.tags}
		tagSuggestions={data.tagSuggestions}
		revisions={data.revisions}
		canRestore={data.canRestore}
	/>
{/key}
