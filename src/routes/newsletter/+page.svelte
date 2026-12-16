<script lang="ts">
	import NewsletterForm from '$lib/components/NewsletterForm.svelte';
</script>

<svelte:head>
	<title>Newsletter — Ang Taga</title>
</svelte:head>

<section class="mx-auto max-w-[560px] px-4 py-14 sm:px-6 sm:py-20">
	<div
		id="newsletter"
		class="rounded-lg border p-5 sm:p-7"
		style="border-color:var(--color-orange-soft);background:var(--color-orange-pale);"
	>
		<div class="kicker">Newsletter</div>
		<h1 class="mt-2 text-[26px]" style="font-family:var(--font-display);letter-spacing:-0.015em;">
			The Hook · weekly
		</h1>
		<p class="mt-2 text-[14px]" style="color:var(--color-ink-2);">
			The week's news, condensed. Every Sunday, 6 a.m.
		</p>
		<NewsletterForm id="newsletter-page-email" />
	</div>
</section>
