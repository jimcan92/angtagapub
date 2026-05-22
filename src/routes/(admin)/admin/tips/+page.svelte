<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '$lib/utils';

	let { data } = $props();

	const tabs = ['new', 'reviewing', 'archived'] as const;
	let activeTab = $state<(typeof tabs)[number]>('new');

	const filtered = $derived(data.tips.filter((t) => t.status === activeTab));
	const counts = $derived({
		new: data.tips.filter((t) => t.status === 'new').length,
		reviewing: data.tips.filter((t) => t.status === 'reviewing').length,
		archived: data.tips.filter((t) => t.status === 'archived').length
	});
</script>

<header class="flex flex-col gap-1 border-b pb-4" style="border-color:var(--color-line);">
	<div class="kicker">Tip line</div>
	<h1 class="headline text-2xl" style="letter-spacing:-0.015em;">Reader tips</h1>
	<p class="byline">Submitted via /tip. Anonymous tips have no contact info attached.</p>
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
			{t} · {counts[t]}
		</button>
	{/each}
</div>

{#if filtered.length === 0}
	<div class="mt-5 rounded-lg border bg-white p-10 text-center" style="border-color:var(--color-line);">
		<p class="byline">No tips in this view.</p>
	</div>
{:else}
	<ul class="mt-4 flex flex-col gap-3">
		{#each filtered as t (t.id)}
			<li class="panel" style="padding:16px 18px;">
				<div class="flex flex-wrap items-center gap-2 text-[12px]">
					{#if t.isAnonymous}
						<span class="tag tag-outline">Anonymous</span>
					{:else}
						<span class="font-medium" style="color:var(--color-ink);">{t.contactName || 'Named tip'}</span>
						{#if t.contactEmail}
							<a href="mailto:{t.contactEmail}" class="hover:underline" style="color:var(--color-orange-deep);">
								{t.contactEmail}
							</a>
						{/if}
					{/if}
					<span style="color:var(--color-muted);">· received {formatDate(t.createdAt)}</span>
				</div>
				<p class="mt-2 whitespace-pre-wrap text-[14px]" style="color:var(--color-ink-2);line-height:1.55;">
					{t.body}
				</p>
				<div class="mt-3 flex flex-wrap items-center gap-2">
					{#if t.status !== 'reviewing'}
						<form method="post" action="?/setStatus" use:enhance>
							<input type="hidden" name="id" value={t.id} />
							<input type="hidden" name="status" value="reviewing" />
							<button type="submit" class="abtn abtn-ghost">Mark reviewing</button>
						</form>
					{/if}
					{#if t.status !== 'archived'}
						<form method="post" action="?/setStatus" use:enhance>
							<input type="hidden" name="id" value={t.id} />
							<input type="hidden" name="status" value="archived" />
							<button type="submit" class="abtn abtn-ghost">Archive</button>
						</form>
					{/if}
					{#if t.status !== 'new'}
						<form method="post" action="?/setStatus" use:enhance>
							<input type="hidden" name="id" value={t.id} />
							<input type="hidden" name="status" value="new" />
							<button type="submit" class="abtn abtn-ghost">Reopen</button>
						</form>
					{/if}
					<form method="post" action="?/delete" use:enhance>
						<input type="hidden" name="id" value={t.id} />
						<button
							type="submit"
							class="abtn abtn-ghost"
							style="color:#b3261e;margin-left:auto;"
							onclick={(e) => {
								if (!confirm('Delete this tip?')) e.preventDefault();
							}}
						>
							Delete
						</button>
					</form>
				</div>
			</li>
		{/each}
	</ul>
{/if}
