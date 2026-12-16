<script lang="ts">
	import { FISH_PATH, FISH_VIEWBOX } from '$lib/assets/fish';

	let {
		height = 48,
		mobileHeight = 30,
		color = '#141414'
	}: { height?: number; mobileHeight?: number; color?: string } = $props();
</script>

<div
	class="ang-taga-wordmark flex items-end justify-center"
	style="color:{color};--wm-size:{mobileHeight}px;--wm-size-sm:{height}px;"
>
	<span>ANG</span>
	<svg class="ang-taga-fish" viewBox={FISH_VIEWBOX} fill="var(--color-orange)" aria-hidden="true">
		<path fill-rule="evenodd" d={FISH_PATH} />
	</svg>
	<span>TAGA</span>
</div>

<style>
	.ang-taga-wordmark {
		font-family: 'Newsreader', 'Source Serif 4', Georgia, 'Times New Roman', serif;
		font-weight: 600;
		font-size: var(--wm-size);
		letter-spacing: 0.04em;
		line-height: 1;
	}
	.ang-taga-fish {
		height: 2em;
		width: 2em;
		flex-shrink: 0;
		display: block;
	}
	@media (min-width: 640px) {
		.ang-taga-wordmark {
			font-size: var(--wm-size-sm);
		}
	}
</style>
