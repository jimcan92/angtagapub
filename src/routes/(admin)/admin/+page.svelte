<script lang="ts">
	import { formatDate } from '$lib/utils';
	import { Search, ExternalLink, Plus, ArrowUp, ArrowDown } from '@lucide/svelte';

	let { data } = $props();

	const greeting = $derived.by(() => {
		const h = new Date().getHours();
		if (h < 12) return 'Maayong buntag';
		if (h < 18) return 'Maayong hapon';
		return 'Maayong gabii';
	});

	const isGuest = $derived(data.role === null);

	const today = new Date();
	const week = Math.ceil(
		((today.getTime() - new Date(today.getFullYear(), 0, 1).getTime()) / 86400000 +
			new Date(today.getFullYear(), 0, 1).getDay() +
			1) /
			7
	);
	const dateLabel = today.toLocaleDateString('en-US', {
		weekday: 'long',
		month: 'long',
		day: 'numeric',
		year: 'numeric'
	});

	// Synthetic 14-day reads (no per-day data yet)
	const chartBars = [42, 38, 51, 47, 60, 72, 55, 48, 66, 78, 62, 70, 84, 90];
	const dayLabels = Array.from({ length: 14 }, (_, i) => i + 9);

	function shortName(name: string | null | undefined) {
		if (!name) return '';
		return name.split(' ')[0];
	}
</script>

<div class="mx-auto w-full max-w-[1200px]">
	<!-- Header -->
	<header class="mb-5 flex flex-col gap-4 sm:mb-6 lg:flex-row lg:items-start lg:justify-between">
		<div>
			<div class="kicker">{dateLabel} · Week {week}</div>
			<h1
				class="mt-1.5 text-xl sm:text-2xl lg:text-3xl"
				style="font-family:var(--font-display);font-weight:600;letter-spacing:-0.02em;"
			>
				{greeting}, {shortName(data.user?.name) || 'editor'}.
				{#if data.counts.pending > 0}
					<span style="color:var(--color-orange);">{data.counts.pending} things need you.</span>
				{:else}
					<span style="color:var(--color-orange);">All clear today.</span>
				{/if}
			</h1>
			<p class="mt-1.5 text-[13px]" style="color:var(--color-muted);">
				{data.counts.pending} stories in review · {data.counts.drafts} drafts ·
				{data.recentComments.length} recent comments · {data.counts.published} published.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2 sm:gap-2.5">
			<div
				class="hidden min-w-[240px] flex-1 items-center gap-2 rounded-md border bg-white px-3 py-2 text-[13px] md:flex"
				style="border-color:var(--color-line);color:var(--color-muted);"
			>
				<Search class="h-3.5 w-3.5" />
				<span>Search articles, authors, tags…</span>
				<span
					class="ml-auto rounded border px-1.5 py-[1px] text-[10px]"
					style="border-color:var(--color-line);font-family:var(--font-mono);"
				>
					⌘K
				</span>
			</div>
			<a href="/" class="abtn abtn-ghost">
				<ExternalLink class="h-3.5 w-3.5" />
				<span class="hidden sm:inline">View site</span>
			</a>
			<a href="/admin/posts" class="abtn abtn-primary">
				<Plus class="h-3.5 w-3.5" />
				<span>New post</span>
			</a>
		</div>
	</header>

	{#if isGuest}
		<section class="rounded-xl border bg-white p-6" style="border-color:var(--color-line-2);">
			<div class="kicker">No access</div>
			<h2 class="mt-2 text-xl" style="font-family:var(--font-display);font-weight:600;">
				Request editorial access
			</h2>
			<p class="byline mt-2 max-w-prose">
				Your CTU account is registered — but you haven't been added to the editorial board yet. Send
				this email to your editor:
			</p>
			<div
				class="mt-3 inline-block rounded px-3 py-1.5 font-mono text-sm"
				style="background:var(--color-paper-2);"
			>
				{data.user?.email}
			</div>
		</section>
	{:else}
		<!-- Stat grid -->
		<section class="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
			<div class="stat">
				<div class="label">Published</div>
				<div class="num">{data.counts.published}</div>
				<div class="delta">
					<ArrowUp class="h-3 w-3" />
					Total live stories
				</div>
			</div>
			<div class="stat">
				<div class="label">Total reads</div>
				<div class="num">{data.counts.totalReads.toLocaleString()}</div>
				<div class="delta">
					<ArrowUp class="h-3 w-3" />
					All-time
				</div>
			</div>
			<div class="stat">
				<div class="label">In review</div>
				<div class="num">{data.counts.pending}</div>
				<div class="delta {data.counts.pending > 0 ? '' : 'down'}">Awaiting sign-off</div>
			</div>
			<div class="stat">
				<div class="label">Drafts</div>
				<div class="num">{data.counts.drafts}</div>
				<div class="delta">
					<ArrowDown class="h-3 w-3" />
					In progress
				</div>
			</div>
		</section>

		<!-- Review queue + schedule -->
		<section class="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
			<div class="panel">
				<div class="panel-head">
					<div>
						<h3>Awaiting your sign-off</h3>
						<div class="text-[13px]" style="color:var(--color-muted);">
							Stories submitted by writers, pending editor review.
						</div>
					</div>
					<a href="/admin/posts" class="abtn abtn-ghost">Open queue →</a>
				</div>

				{#if data.reviewQueue.length === 0}
					<p class="byline py-6 text-center">No articles pending review. Caught up.</p>
				{:else}
					{#each data.reviewQueue as r}
						<div
							class="flex items-center gap-3 border-b py-2.5 text-[13px]"
							style="border-color:var(--color-line-2);"
						>
							<span class="block h-1.5 w-1.5 rounded-full" style="background:var(--color-orange);"
							></span>
							<div class="min-w-0 flex-1">
								<div class="truncate font-medium" style="color:var(--color-ink);">
									{r.title}
								</div>
								<div class="mt-0.5 truncate text-[12px]" style="color:var(--color-muted);">
									{r.categoryName} · updated {formatDate(r.updatedAt)}
								</div>
							</div>
							<span class="status status-pending">Review</span>
							<a
								href="/admin/posts/{r.id}"
								class="abtn abtn-ghost"
								style="padding:5px 10px;font-size:12px;"
							>
								Open
							</a>
						</div>
					{/each}
				{/if}
			</div>

			<div class="flex min-w-0 flex-col gap-5">
				<div class="panel">
					<div class="panel-head">
						<div>
							<h3>This week's schedule</h3>
							<div class="text-[13px]" style="color:var(--color-muted);">Front-page calendar</div>
						</div>
						<a href="/admin/scheduled" class="abtn abtn-ghost">Calendar →</a>
					</div>
					{#if data.schedule.length === 0}
						<p class="byline py-6 text-center">Nothing scheduled this week.</p>
					{:else}
						{#each data.schedule as s (s.id)}
							{@const when = new Date(s.publishedAt as Date)}
							<a
								href="/admin/posts/{s.id}"
								class="flex items-center gap-3 border-b py-2.5 text-[13px]"
								style="border-color:var(--color-line-2);"
							>
								<div class="w-10 shrink-0 text-center">
									<div
										class="uppercase"
										style="font-family:var(--font-mono);font-size:9.5px;letter-spacing:0.15em;color:var(--color-muted);"
									>
										{when.toLocaleDateString('en-US', { weekday: 'short' })}
									</div>
									<div
										style="font-family:var(--font-display);font-size:22px;font-weight:600;line-height:1;"
									>
										{when.getDate()}
									</div>
								</div>
								<div class="min-w-0 flex-1">
									<div class="truncate text-[13.5px] font-medium">{s.title}</div>
									<div class="byline">
										{s.categoryName} desk ·
										{when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
									</div>
								</div>
								<span class="status status-scheduled">Scheduled</span>
							</a>
						{/each}
					{/if}
				</div>

				<div class="panel">
					<div class="panel-head">
						<div>
							<h3>Upcoming drafts</h3>
							<div class="text-[13px]" style="color:var(--color-muted);">
								Recently edited, not yet submitted.
							</div>
						</div>
						<a href="/admin/posts" class="abtn abtn-ghost">All →</a>
					</div>
					{#if data.upcoming.length === 0}
						<p class="byline py-6 text-center">No drafts yet.</p>
					{:else}
						{#each data.upcoming as s}
							{@const day = new Date(s.updatedAt as Date)}
							<a
								href="/admin/posts/{s.id}"
								class="flex items-center gap-3 border-b py-2.5 text-[13px]"
								style="border-color:var(--color-line-2);"
							>
								<div class="w-10 text-center">
									<div
										class="uppercase"
										style="font-family:var(--font-mono);font-size:9.5px;letter-spacing:0.15em;color:var(--color-muted);"
									>
										{day.toLocaleDateString('en-US', { weekday: 'short' })}
									</div>
									<div
										style="font-family:var(--font-display);font-size:22px;font-weight:600;line-height:1;"
									>
										{day.getDate()}
									</div>
								</div>
								<div class="min-w-0 flex-1">
									<div class="truncate text-[13.5px] font-medium">{s.title}</div>
									<div class="byline">{s.categoryName} desk</div>
								</div>
								<span class="status status-draft">Draft</span>
							</a>
						{/each}
					{/if}
				</div>
			</div>
		</section>

		<!-- Reads chart + Top this week -->
		<section class="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
			<div class="panel overflow-hidden">
				<div class="panel-head flex-wrap gap-2">
					<div class="min-w-0">
						<h3>Reads · last 14 days</h3>
						<div class="text-[13px]" style="color:var(--color-muted);">
							Daily unique readers across all desks
						</div>
					</div>
					<div class="flex flex-wrap gap-1.5">
						{#each ['7D', '14D', '30D', 'All'] as p, i}
							<button
								type="button"
								class="abtn abtn-ghost"
								style:padding="5px 10px"
								style:font-size="11px"
								style:background={i === 1 ? 'var(--color-ink)' : ''}
								style:color={i === 1 ? '#fff' : ''}
								style:border-color={i === 1 ? 'var(--color-ink)' : ''}
							>
								{p}
							</button>
						{/each}
					</div>
				</div>
				<div class="flex items-end gap-1 pt-3 sm:gap-2" style="height:160px;">
					{#each chartBars as h, i}
						<div class="flex flex-1 flex-col items-center gap-1.5">
							<div
								class="w-full"
								style="height:{Math.round(h * 1.4)}px;background:{i === chartBars.length - 1
									? 'var(--color-orange)'
									: 'var(--color-orange-soft)'};border-radius:3px 3px 0 0;"
							></div>
							<span
								class="hidden sm:inline"
								style="font-family:var(--font-mono);font-size:9px;color:var(--color-muted);"
							>
								{dayLabels[i]}
							</span>
						</div>
					{/each}
				</div>
				<div
					class="mt-3.5 flex gap-5 border-t pt-3.5 text-[12px]"
					style="border-color:var(--color-line-2);color:var(--color-muted);"
				>
					<span>
						<b style="color:var(--color-ink);">{data.counts.totalReads.toLocaleString()}</b>
						reads · all-time
					</span>
					<span>
						<b style="color:var(--color-ink);">{data.counts.published}</b>
						stories live
					</span>
				</div>
			</div>

			<div class="panel">
				<div class="panel-head">
					<div>
						<h3>Top this week</h3>
						<div class="text-[13px]" style="color:var(--color-muted);">By unique reads</div>
					</div>
				</div>
				{#if data.topPosts.length === 0}
					<p class="byline py-6 text-center">No reads recorded yet.</p>
				{:else}
					{#each data.topPosts as p, i}
						<div
							class="flex items-center gap-3 border-b py-2.5"
							style="border-color:var(--color-line-2);"
						>
							<div
								style="font-family:var(--font-display);font-size:18px;color:var(--color-orange);width:22px;font-weight:600;"
							>
								{i + 1}
							</div>
							<div class="min-w-0 flex-1">
								<div class="truncate text-[13px] leading-snug font-medium">{p.title}</div>
								<div class="byline">{p.categoryName}</div>
							</div>
							<div style="font-family:var(--font-mono);font-size:12px;color:var(--color-ink);">
								{p.viewCount.toLocaleString()}
							</div>
						</div>
					{/each}
				{/if}
			</div>
		</section>

		<!-- Activity feed -->
		<section class="panel mt-5">
			<div class="panel-head">
				<div>
					<h3>Newsroom activity</h3>
					<div class="text-[13px]" style="color:var(--color-muted);">
						Recent edits, comments, and submissions
					</div>
				</div>
			</div>
			<div class="grid gap-x-8 sm:grid-cols-2">
				{#each data.myDrafts as d}
					<div
						class="flex items-start gap-3 border-b py-3 text-[13px]"
						style="border-color:var(--color-line-2);line-height:1.5;"
					>
						<div
							class="mt-1.5 h-1.5 w-1.5 rounded-full"
							style="background:var(--color-orange);"
						></div>
						<div>
							<b>You</b> edited <span style="color:var(--color-orange-deep);">"{d.title}"</span>
							<div class="byline">{d.status} · {formatDate(d.updatedAt)}</div>
						</div>
					</div>
				{/each}
				{#each data.recentComments as c}
					<div
						class="flex items-start gap-3 border-b py-3 text-[13px]"
						style="border-color:var(--color-line-2);line-height:1.5;"
					>
						<div class="mt-1.5 h-1.5 w-1.5 rounded-full" style="background:var(--color-sea);"></div>
						<div>
							<b>Reader</b> commented:
							<span style="color:var(--color-orange-deep);">"{c.body.slice(0, 80)}"</span>
							<div class="byline">{formatDate(c.createdAt)}</div>
						</div>
					</div>
				{/each}
				{#if data.myDrafts.length === 0 && data.recentComments.length === 0}
					<p class="byline py-6 text-center sm:col-span-2">No recent activity.</p>
				{/if}
			</div>
		</section>
	{/if}
</div>
