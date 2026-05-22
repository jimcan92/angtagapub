<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '$lib/utils';

	let { data } = $props();

	const tabs = ['all', 'approved', 'hidden'] as const;
	let activeTab = $state<(typeof tabs)[number]>('all');

	const filtered = $derived(
		activeTab === 'all'
			? data.comments
			: data.comments.filter((c) => c.status === activeTab)
	);
</script>

<header class="flex flex-col gap-1 border-b pb-4" style="border-color:var(--color-line);">
	<div class="kicker">Comments</div>
	<h1 class="headline text-2xl" style="letter-spacing:-0.015em;">Comment moderation</h1>
	<p class="byline">
		Auto-approved for logged-in CTU readers. Hide or delete anything off-policy.
	</p>
</header>

<div class="-mx-4 mt-4 flex gap-1 overflow-x-auto px-4 sm:mx-0">
	{#each tabs as t}
		<button
			type="button"
			class="rounded-md px-3 py-1.5 text-[12px]"
			style:background={activeTab === t ? 'var(--color-ink)' : 'transparent'}
			style:color={activeTab === t ? '#fff' : 'var(--color-ink-2)'}
			style:font-family="var(--font-mono)"
			style:letter-spacing="0.1em"
			style:text-transform="uppercase"
			onclick={() => (activeTab = t)}
		>
			{t} · {t === 'all' ? data.comments.length : data.comments.filter((c) => c.status === t).length}
		</button>
	{/each}
</div>

{#if filtered.length === 0}
	<div class="mt-5 rounded-lg border bg-white p-10 text-center" style="border-color:var(--color-line);">
		<p class="byline">No comments under this filter.</p>
	</div>
{:else}
	<ul class="mt-4 flex flex-col gap-3">
		{#each filtered as c (c.id)}
			<li class="panel" style="padding:16px 18px;">
				<div class="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-2 text-[12px]">
							<span class="font-medium" style="color:var(--color-ink);">{c.authorName}</span>
							<span style="color:var(--color-muted);">on</span>
							<a
								href="/{c.categorySlug}/{c.postSlug}"
								class="hover:underline"
								target="_blank"
								rel="noopener"
								style="color:var(--color-orange-deep);"
							>
								{c.postTitle}
							</a>
							<span class="status status-{c.status === 'approved' ? 'published' : 'archived'}">
								{c.status}
							</span>
							<span style="color:var(--color-muted);">· {formatDate(c.createdAt)}</span>
						</div>
						<p class="mt-2 text-[14px]" style="color:var(--color-ink-2);line-height:1.55;">{c.body}</p>
					</div>
					<div class="flex flex-wrap gap-1.5 sm:flex-col sm:items-end">
						{#if c.status === 'hidden'}
							<form method="post" action="?/approve" use:enhance>
								<input type="hidden" name="id" value={c.id} />
								<button type="submit" class="abtn abtn-primary">Approve</button>
							</form>
						{:else}
							<form method="post" action="?/hide" use:enhance>
								<input type="hidden" name="id" value={c.id} />
								<button type="submit" class="abtn abtn-ghost">Hide</button>
							</form>
						{/if}
						<form method="post" action="?/delete" use:enhance>
							<input type="hidden" name="id" value={c.id} />
							<button
								type="submit"
								class="abtn abtn-ghost"
								style="color:#b3261e;"
								onclick={(e) => {
									if (!confirm('Delete this comment?')) e.preventDefault();
								}}
							>
								Delete
							</button>
						</form>
					</div>
				</div>
			</li>
		{/each}
	</ul>
{/if}
