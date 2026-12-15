<script lang="ts">
	import { FISH_PATH, FISH_VIEWBOX } from '$lib/assets/fish';

	let { size = 36, dark = false }: { size?: number; dark?: boolean } = $props();
	const inner = $derived(size * 0.7);
	const fill = $derived(dark ? '#fff' : '#0E0E10');
</script>

<span
	class="grid place-items-center rounded-full"
	style="width:{size}px;height:{size}px;background:var(--color-orange);flex-shrink:0;"
>
	<svg
		width={inner}
		height={inner}
		viewBox={FISH_VIEWBOX}
		{fill}
		aria-hidden="true"
		style="display:block"
	>
		<path fill-rule="evenodd" d={FISH_PATH} />
	</svg>
</span>
