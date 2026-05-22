<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '$lib/utils';

	let { data, form } = $props();
	let copied = $state<number | null>(null);

	function copy(url: string, id: number) {
		void navigator.clipboard?.writeText(window.location.origin + url);
		copied = id;
		setTimeout(() => (copied = null), 1500);
	}

	function humanSize(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
	}
</script>

<header class="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between" style="border-color:var(--color-line);">
	<div>
		<div class="kicker">Media library</div>
		<h1 class="headline text-2xl" style="letter-spacing:-0.015em;">Images & uploads</h1>
		<p class="byline mt-1">Used for cover photos. JPG, PNG, WebP, or GIF up to 8 MB.</p>
	</div>
	<form
		method="post"
		action="?/upload"
		enctype="multipart/form-data"
		use:enhance
	>
		<label class="abtn abtn-primary cursor-pointer">
			<input
				type="file"
				name="file"
				accept="image/*"
				class="hidden"
				onchange={(e) => (e.currentTarget.form as HTMLFormElement).requestSubmit()}
			/>
			Upload
		</label>
	</form>
</header>

{#if form?.error}
	<p class="mt-4 text-sm" style="color:#b3261e;">{form.error}</p>
{/if}

{#if data.media.length === 0}
	<div class="mt-8 rounded-lg border bg-white p-10 text-center" style="border-color:var(--color-line);">
		<p class="byline">No uploads yet.</p>
	</div>
{:else}
	<div class="mt-5 grid gap-4" style="grid-template-columns:repeat(auto-fill, minmax(180px, 1fr));">
		{#each data.media as m (m.id)}
			<div class="flex flex-col gap-2 rounded-lg border bg-white p-2" style="border-color:var(--color-line);">
				<button
					type="button"
					class="overflow-hidden rounded"
					style="aspect-ratio:4/3;background:var(--color-paper-2);"
					onclick={() => copy(m.url, m.id)}
				>
					<img src={m.url} alt={m.filename} class="h-full w-full object-cover" />
				</button>
				<div class="px-1">
					<div class="truncate text-[12px] font-medium" style="color:var(--color-ink);">{m.filename}</div>
					<div class="byline" style="font-size:11px;">{humanSize(m.sizeBytes)} · {formatDate(m.createdAt)}</div>
				</div>
				<div class="flex gap-1.5 px-1 pb-1">
					<button
						type="button"
						class="abtn abtn-ghost"
						style="flex:1;font-size:11.5px;padding:5px 8px;"
						onclick={() => copy(m.url, m.id)}
					>
						{copied === m.id ? 'Copied!' : 'Copy URL'}
					</button>
					<form method="post" action="?/delete" use:enhance>
						<input type="hidden" name="id" value={m.id} />
						<button
							type="submit"
							class="abtn abtn-ghost"
							style="color:#b3261e;font-size:11.5px;padding:5px 8px;"
							onclick={(e) => {
								if (!confirm('Delete this image?')) e.preventDefault();
							}}
						>
							✕
						</button>
					</form>
				</div>
			</div>
		{/each}
	</div>
{/if}
