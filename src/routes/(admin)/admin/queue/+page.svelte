<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '$lib/utils';

	let { data } = $props();
</script>

<header class="flex flex-col gap-1 border-b pb-4" style="border-color:var(--color-line);">
	<div class="kicker">Review queue</div>
	<h1 class="headline text-2xl" style="letter-spacing:-0.015em;">Pending review</h1>
	<p class="byline">
		{data.queue.length} {data.queue.length === 1 ? 'post' : 'posts'} awaiting your sign-off.
	</p>
</header>

{#if data.queue.length === 0}
	<div class="mt-8 rounded-lg border bg-white p-10 text-center" style="border-color:var(--color-line);">
		<p class="byline">Caught up. Nothing pending review.</p>
	</div>
{:else}
	<ul class="mt-5 flex flex-col gap-3">
		{#each data.queue as r (r.id)}
			<li class="panel" style="padding:18px 20px;">
				<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-2 text-[12px]">
							<span class="tag tag-outline">{r.categoryName}</span>
							<span style="color:var(--color-muted);">
								Submitted by <b style="color:var(--color-ink);">{r.authorName}</b>
							</span>
							<span style="color:var(--color-muted);">· updated {formatDate(r.updatedAt)}</span>
						</div>
						<a
							href="/admin/posts/{r.id}"
							class="headline mt-2 inline-block text-lg hover:underline"
							style="letter-spacing:-0.015em;"
						>
							{r.title}
						</a>
						{#if r.excerpt}
							<p class="mt-1.5 text-[13.5px]" style="color:var(--color-ink-2);">{r.excerpt}</p>
						{/if}
					</div>
					<div class="flex flex-wrap gap-2 sm:flex-col sm:items-end">
						<a href="/admin/posts/{r.id}" class="abtn abtn-ghost">Open editor</a>
						<form method="post" action="?/reject" use:enhance>
							<input type="hidden" name="id" value={r.id} />
							<button type="submit" class="abtn abtn-ghost">Reject</button>
						</form>
						<form method="post" action="?/approve" use:enhance>
							<input type="hidden" name="id" value={r.id} />
							<button type="submit" class="abtn abtn-primary">Approve & publish</button>
						</form>
					</div>
				</div>
			</li>
		{/each}
	</ul>
{/if}
