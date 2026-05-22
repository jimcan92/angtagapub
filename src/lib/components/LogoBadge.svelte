<script lang="ts">
	let { size = 36, dark = false }: { size?: number; dark?: boolean } = $props();
	const inner = $derived(size * 0.78);
	const fill = $derived(dark ? '#fff' : '#0E0E10');
</script>

<span
	class="grid place-items-center rounded-full"
	style="width:{size}px;height:{size}px;background:var(--color-orange);flex-shrink:0;"
>
	<svg width={inner} height={inner} viewBox="0 0 100 100" aria-hidden="true" style="display:block">
		<g fill={fill}>
			<path
				d="M30 50 Q30 32 48 30 Q60 30 64 38 L66 36 Q63 26 48 24 Q26 24 24 50 Q26 76 48 76 Q63 76 66 66 L64 64 Q60 70 48 70 Q30 68 30 50 Z"
			/>
			<path d="M24 50 L14 38 L18 50 L14 62 Z" />
			<circle cx="42" cy="42" r="2.8" fill="var(--color-orange)" />
			<path
				d="M30 56 Q42 64 60 60 L60 62 Q42 66 30 58 Z"
				opacity="0.7"
			/>
			<path
				d="M66 38 Q82 40 82 56 Q82 70 70 72 Q60 72 58 64 L62 62 Q63 68 70 68 Q78 68 78 56 Q78 44 66 42 Z"
			/>
			<circle cx="74" cy="30" r="3.5" fill="none" stroke={fill} stroke-width="3" />
			<path d="M71 33 L66 38" stroke={fill} stroke-width="3" fill="none" stroke-linecap="round" />
		</g>
	</svg>
</span>
