<script lang="ts">
	import { formatDate } from '$lib/utils';

	let { data } = $props();
	const rendered = $derived(data.page.body);
</script>

<svelte:head>
	<title>{data.page.title} — Ang Taga</title>
</svelte:head>

<article class="mx-auto max-w-[720px] px-4 pt-10 pb-12 sm:px-6 sm:pt-14 lg:px-9">
	<div class="kicker">Ang Taga</div>
	<h1 class="headline mt-3 text-3xl sm:text-4xl lg:text-[44px]" style="letter-spacing:-0.02em;line-height:1.05;">
		{data.page.title}
	</h1>
	<div class="byline mt-3">Updated {formatDate(data.page.updatedAt)}</div>

	<div class="prose-article mt-8">
		{@html rendered}
	</div>
</article>
