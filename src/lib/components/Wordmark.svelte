<script lang="ts">
	import LogoBadge from './LogoBadge.svelte';

	let {
		height = 48,
		mobileHeight = 30,
		color = '#141414'
	}: { height?: number; mobileHeight?: number; color?: string } = $props();
</script>

<div
	class="ang-taga-wordmark flex items-center justify-center gap-3 sm:gap-4"
	style="color:{color};--wm-size:{mobileHeight}px;--wm-size-sm:{height}px;"
>
	<span>ANG</span>
	<LogoBadge size={Math.round(mobileHeight * 1.05)} />
	<span>TAGA</span>
</div>

<style>
	.ang-taga-wordmark {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: var(--wm-size);
		letter-spacing: 0.04em;
		line-height: 1;
	}
	@media (min-width: 640px) {
		.ang-taga-wordmark {
			font-size: var(--wm-size-sm);
		}
	}
</style>
