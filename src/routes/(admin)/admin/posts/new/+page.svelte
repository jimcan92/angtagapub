<script lang="ts">
	import PostEditor from '$lib/components/admin/PostEditor.svelte';

	let { data, form } = $props();

	// The new post is authored by whoever is signed in (the save action sets authorId to them).
	const author = $derived({
		name: data.user?.name ?? 'You',
		image: data.user?.image ?? null,
		role: data.role ?? null
	});
	const now = Date.now();
</script>

<svelte:head><title>New post · Ang Taga CMS</title></svelte:head>

<PostEditor
	categories={data.categories}
	isEditor={data.role === 'editor'}
	{author}
	{now}
	{form}
	tagSuggestions={data.tagSuggestions}
/>
