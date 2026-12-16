<script lang="ts">
	import { NEWSROOM_TZ, compact, fmtDuration, relTime } from '$lib/components/admin/format';

	let { data } = $props();

	const now = $derived(data.now);
	const today = $derived(new Date(data.now));

	// Calendar bits in newsroom time, so server render and hydration agree.
	const dateLabel = $derived(
		today.toLocaleDateString('en-US', {
			weekday: 'long',
			month: 'short',
			day: 'numeric',
			year: 'numeric',
			timeZone: NEWSROOM_TZ
		})
	);
	const isoWeek = $derived.by(() => {
		const [y, m, d] = today
			.toLocaleDateString('en-CA', { timeZone: NEWSROOM_TZ })
			.split('-')
			.map(Number);
		const date = new Date(Date.UTC(y, m - 1, d));
		const dayNum = date.getUTCDay() || 7;
		date.setUTCDate(date.getUTCDate() + 4 - dayNum);
		const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
		return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
	});
	const greeting = $derived.by(() => {
		const h = Number(
			today.toLocaleTimeString('en-US', { hour: 'numeric', hour12: false, timeZone: NEWSROOM_TZ })
		);
		if (h < 12) return 'Good morning';
		if (h < 18) return 'Good afternoon';
		return 'Good evening';
	});
	const firstName = $derived((data.user?.name ?? '').split(' ')[0] || 'editor');
	const needsYou = $derived(data.counts.pending + data.counts.newTips);

	function plural(n: number, one: string, many = one + 's') {
		return `${n} ${n === 1 ? one : many}`;
	}

	// Week-over-week delta line for a stat card.
	function delta(cur: number, prev: number, unit: string) {
		const diff = cur - prev;
		if (diff === 0) return { cls: 'flat', text: `Same as last week` };
		return {
			cls: diff > 0 ? '' : 'down',
			text: `${diff > 0 ? '▲' : '▼'} ${Math.abs(diff)} ${unit}vs. last week`
		};
	}
	const pubDelta = $derived(
		delta(data.counts.publishedThisWeek, data.counts.publishedLastWeek, '')
	);
	const subDelta = $derived(
		delta(data.counts.subscribersThisWeek, data.counts.subscribersLastWeek, '')
	);

	// Percent change line, e.g. "▲ 18.2%"; absolute when there is no previous period.
	function pctChange(cur: number, prev: number) {
		const diff = cur - prev;
		if (prev === 0) {
			if (diff === 0) return { cls: 'flat', text: 'Same as last week', short: '±0' };
			return { cls: '', text: `▲ ${compact(diff)} vs. last week`, short: `+${compact(diff)}` };
		}
		const pct = (diff / prev) * 100;
		const short = `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
		if (diff === 0) return { cls: 'flat', text: 'Same as last week', short };
		return {
			cls: diff > 0 ? '' : 'down',
			text: `${diff > 0 ? '▲' : '▼'} ${Math.abs(pct).toFixed(1)}% vs. last week`,
			short
		};
	}
	const readsDelta = $derived(pctChange(data.counts.readsThisWeek, data.counts.readsLastWeek));

	// Chart: daily reads (post_view_daily). "All" = every recorded day, bucketed to <= 60 bars.
	type Range = 7 | 14 | 30 | 'all';
	const ranges: Range[] = [7, 14, 30, 'all'];
	let range = $state<Range>(14);
	type Bar = { key: string; day: number; count: number; days: number };
	const series = $derived(data.readsSeries);
	const bars = $derived.by<Bar[]>(() => {
		if (range !== 'all') return series.slice(-range).map((d) => ({ ...d, days: 1 }));
		const size = Math.max(1, Math.ceil(series.length / 60));
		const out: Bar[] = [];
		// Bucket from the newest day backwards so the last bar always ends today.
		for (let end = series.length; end > 0; end -= size) {
			const chunk = series.slice(Math.max(0, end - size), end);
			out.unshift({
				key: chunk[0].key,
				day: chunk[0].day,
				count: chunk.reduce((a, b) => a + b.count, 0),
				days: chunk.length
			});
		}
		return out;
	});
	const rangeDays = $derived(range === 'all' ? series.length : range);
	const rangeTotal = $derived(bars.reduce((a, b) => a + b.count, 0));
	const prevTotal = $derived(
		range === 'all' ? null : series.slice(-range * 2, -range).reduce((a, b) => a + b.count, 0)
	);
	const maxCount = $derived(Math.max(1, ...bars.map((b) => b.count)));
	const rangeChange = $derived.by(() => {
		if (prevTotal === null) return '—';
		const diff = rangeTotal - prevTotal;
		if (prevTotal === 0) return diff === 0 ? '±0' : `+${diff.toLocaleString('en-US')}`;
		const pct = (diff / prevTotal) * 100;
		return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
	});
	const rangeLabel = $derived(range === 'all' ? 'all time' : `last ${range} days`);

	function dayLabel(key: string) {
		return new Date(`${key}T12:00:00+08:00`).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			timeZone: NEWSROOM_TZ
		});
	}

	function barTitle(b: Bar) {
		const label = b.days > 1 ? `${b.days} days from ${dayLabel(b.key)}` : dayLabel(b.key);
		return `${label}: ${plural(b.count, 'read')}`;
	}

	function schedDay(d: Date | string | null) {
		const date = new Date(d as string);
		return {
			dow: date
				.toLocaleDateString('en-US', { weekday: 'short', timeZone: NEWSROOM_TZ })
				.toUpperCase(),
			day: date.toLocaleDateString('en-US', { day: 'numeric', timeZone: NEWSROOM_TZ }),
			time: date.toLocaleTimeString('en-GB', {
				hour: '2-digit',
				minute: '2-digit',
				timeZone: NEWSROOM_TZ
			})
		};
	}

	const toneColor: Record<string, string> = {
		orange: 'var(--orange)',
		sea: 'var(--sea)',
		green: 'var(--leaf)',
		gray: 'var(--muted-2)'
	};

	let searchEl = $state<HTMLInputElement | null>(null);
</script>

<svelte:window
	onkeydown={(e) => {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			searchEl?.focus();
		}
	}}
/>

<svelte:head><title>Dashboard · Ang Taga CMS</title></svelte:head>

<!-- Header -->
<header class="admin-header">
	<div class="min-w-0">
		<div class="kicker">{dateLabel} · Week {isoWeek}</div>
		<h1 class="admin-title">
			{greeting}, {firstName}.
			<span style="color:var(--orange);">
				{needsYou > 0
					? `${plural(needsYou, 'thing')} need${needsYou === 1 ? 's' : ''} you.`
					: 'All clear today.'}
			</span>
		</h1>
		<p class="admin-sub">
			{plural(data.counts.pending, 'story', 'stories')} in review · {data.counts.scheduled} scheduled
			· {plural(data.counts.commentsThisWeek, 'comment')} this week · {plural(
				data.counts.newTips,
				'tip'
			)} waiting triage.
		</p>
	</div>
	<div class="flex flex-wrap items-center gap-2.5">
		<form
			method="GET"
			action="/admin/posts"
			class="searchbox w-full sm:w-auto"
			style="min-width:240px;"
			role="search"
		>
			<span aria-hidden="true">⌕</span>
			<input
				bind:this={searchEl}
				type="search"
				name="q"
				placeholder="Search articles, authors, tags…"
				aria-label="Search posts"
			/>
			<span class="kbd hidden sm:inline" aria-hidden="true">⌘K</span>
		</form>
		<a href="/" class="abtn ghost">View site ↗</a>
		<a href="/admin/posts/new" class="abtn primary">+ New post</a>
	</div>
</header>

<!-- Stat grid -->
<section class="stat-grid" aria-label="Key numbers">
	<div class="stat">
		<div class="label">Published this week</div>
		<div class="num">{data.counts.publishedThisWeek}</div>
		<div class="delta {pubDelta.cls}">{pubDelta.text}</div>
	</div>
	<div class="stat">
		<div class="label">Reads · 7d</div>
		<div class="num">{compact(data.counts.readsThisWeek)}</div>
		{#if data.hasDailyReads}
			<div class="delta {readsDelta.cls}">{readsDelta.text}</div>
		{:else}
			<div class="delta flat">Counting starts with the next read</div>
		{/if}
	</div>
	<div class="stat">
		<div class="label">New subscribers</div>
		<div class="num">{data.counts.subscribersThisWeek}</div>
		<div class="delta {subDelta.cls}">{subDelta.text}</div>
	</div>
	<div class="stat">
		<div class="label">Avg. read time</div>
		<div class="num">
			{data.counts.avgReadSeconds ? fmtDuration(data.counts.avgReadSeconds) : '—'}
		</div>
		<div class="delta flat">
			From word count · {plural(data.counts.readTimeSample, 'story', 'stories')}
		</div>
	</div>
</section>

<!-- Review queue + schedule -->
<section class="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
	<div class="panel">
		<div class="panel-head">
			<div class="min-w-0">
				<h3>Awaiting your sign-off</h3>
				<div class="admin-sub">Stories submitted by writers, pending editor review.</div>
			</div>
			<a href="/admin/queue" class="abtn ghost shrink-0">Open queue →</a>
		</div>

		{#each data.reviewQueue as r (r.id)}
			{@const fresh = now - new Date(r.updatedAt).getTime() < 24 * 60 * 60 * 1000}
			<div class="row">
				<span class="dot {fresh ? '' : 'gray'}"></span>
				<div class="min-w-0 flex-1">
					<div class="truncate" style="font-weight:500;font-size:13.5px;color:var(--ink);">
						{r.title}
					</div>
					<div class="truncate" style="color:var(--muted);font-size:12px;margin-top:2px;">
						{r.authorName} · {r.categoryName} · Updated {relTime(r.updatedAt, now)}
					</div>
				</div>
				<span class="status review hidden sm:inline-block">Review</span>
				<a href="/admin/posts/{r.id}" class="abtn ghost sm" aria-label="Open “{r.title}”">Open</a>
			</div>
		{:else}
			<p class="empty">No stories waiting for review. You're caught up.</p>
		{/each}
	</div>

	<div class="panel">
		<div class="panel-head">
			<div class="min-w-0">
				<h3>This week's schedule</h3>
				<div class="admin-sub">Front-page calendar</div>
			</div>
			<a href="/admin/scheduled" class="abtn ghost shrink-0">Calendar →</a>
		</div>
		{#each data.schedule as s (s.id)}
			{@const w = schedDay(s.publishedAt)}
			<a href="/admin/posts/{s.id}" class="row">
				<div class="shrink-0 text-center" style="width:42px;">
					<div
						style="font-family:var(--f-mono);font-size:9.5px;letter-spacing:0.15em;color:var(--muted);"
					>
						{w.dow}
					</div>
					<div style="font-family:var(--f-display);font-size:22px;font-weight:600;line-height:1;">
						{w.day}
					</div>
				</div>
				<div class="min-w-0 flex-1">
					<div class="row-title truncate" style="font-size:13.5px;font-weight:500;">{s.title}</div>
					<div class="byline">{s.categoryName} desk · {w.time}</div>
				</div>
				<span class="status scheduled hidden sm:inline-block">Scheduled</span>
			</a>
		{:else}
			<p class="empty">Nothing scheduled for the next 7 days.</p>
		{/each}
	</div>
</section>

<!-- Reads chart + top stories -->
<section class="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
	<div class="panel">
		<div class="panel-head flex-wrap">
			<div class="min-w-0">
				<h3>Reads · {rangeLabel}</h3>
				<div class="admin-sub">Daily reads across all desks</div>
			</div>
			<div class="flex gap-1.5" role="group" aria-label="Chart range">
				{#each ranges as r (r)}
					<button
						type="button"
						class="abtn ghost"
						class:on={range === r}
						style="padding:5px 10px;font-size:11px;"
						aria-pressed={range === r}
						onclick={() => (range = r)}
					>
						{r === 'all' ? 'All' : `${r}D`}
					</button>
				{/each}
			</div>
		</div>
		{#if data.hasDailyReads}
			<div
				class="flex items-end"
				style="height:180px;gap:{bars.length > 14 ? 3 : 8}px;padding-top:12px;"
				role="img"
				aria-label="{rangeTotal.toLocaleString('en-US')} reads, {rangeLabel}"
			>
				{#each bars as b, i (b.key)}
					<div class="flex min-w-0 flex-1 flex-col items-center" style="gap:6px;">
						<div
							title={barTitle(b)}
							style="width:100%;height:{b.count
								? Math.max(6, Math.round((b.count / maxCount) * 150))
								: 2}px;background:{i === bars.length - 1
								? 'var(--orange)'
								: 'var(--orange-soft)'};border-radius:3px 3px 0 0;"
						></div>
						<span
							class={bars.length > 14 && i % 2 === 1
								? 'invisible'
								: bars.length > 7
									? 'hidden sm:inline'
									: ''}
							style="font-family:var(--f-mono);font-size:9px;color:var(--muted);"
						>
							{b.day}
						</span>
					</div>
				{/each}
			</div>
		{:else}
			<div
				class="grid place-items-center text-center"
				style="height:180px;padding:12px;color:var(--muted);font-size:13px;border:1px dashed var(--line);border-radius:8px;margin-top:12px;"
			>
				No daily reads recorded yet. The chart fills in as readers open stories.
			</div>
		{/if}
		<div
			class="flex flex-wrap"
			style="gap:6px 18px;font-size:12px;color:var(--muted);margin-top:14px;padding-top:14px;border-top:1px solid var(--line-2);"
		>
			<span
				><b style="color:var(--ink);">{rangeTotal.toLocaleString('en-US')}</b> reads · {range ===
				'all'
					? `${rangeDays}d`
					: `${range}d`}</span
			>
			<span><b style="color:var(--ink);">{rangeChange}</b> vs. previous period</span>
			<span>
				<b style="color:var(--ink);">
					{data.counts.avgReadSeconds ? fmtDuration(data.counts.avgReadSeconds) : '—'}
				</b>
				avg. read time
			</span>
		</div>
	</div>

	<div class="panel">
		<div class="panel-head">
			<div class="min-w-0">
				<h3>Top this week</h3>
				<div class="admin-sub">
					{data.topPostsBasis === 'week'
						? 'By reads in the last 7 days'
						: 'By all-time reads · no reads this week yet'}
				</div>
			</div>
		</div>
		{#each data.topPosts as p, i (p.id)}
			<a href="/admin/posts/{p.id}" class="row">
				<div
					style="font-family:var(--f-display);font-size:18px;color:var(--orange-deep);width:22px;font-weight:600;"
				>
					{i + 1}
				</div>
				<div class="min-w-0 flex-1">
					<div class="row-title truncate" style="font-size:13px;font-weight:500;line-height:1.35;">
						{p.title}
					</div>
					<div class="byline">{p.categoryName}</div>
				</div>
				<div style="font-family:var(--f-mono);font-size:12px;color:var(--ink);">
					{p.viewCount.toLocaleString('en-US')}
				</div>
			</a>
		{:else}
			<p class="empty">No published stories yet.</p>
		{/each}
	</div>
</section>

<!-- Activity feed -->
<section class="panel" style="margin-top:20px;">
	<div class="panel-head">
		<div class="min-w-0">
			<h3>Newsroom activity</h3>
			<div class="admin-sub">Latest story updates, reader comments and tips</div>
		</div>
	</div>
	<div class="grid sm:grid-cols-2" style="column-gap:32px;">
		{#each data.activity as a (a.key)}
			<div
				class="flex items-start"
				style="gap:12px;padding:12px 0;border-bottom:1px solid var(--line-2);"
			>
				<span
					class="shrink-0"
					style="width:6px;height:6px;background:{toneColor[
						a.tone
					]};border-radius:50%;margin-top:7px;"
				></span>
				<div class="min-w-0" style="font-size:13px;line-height:1.5;">
					<b>{a.who}</b>
					{a.what}
					{#if a.target}
						{#if a.href}
							<a href={a.href} style="color:var(--orange-deep);" class="hover:underline"
								>“{a.target}”</a
							>
						{:else}
							<span style="color:var(--orange-deep);">“{a.target}”</span>
						{/if}
					{/if}
					<div class="byline">{relTime(a.at, now)}</div>
				</div>
			</div>
		{:else}
			<p class="empty sm:col-span-2">No recent activity.</p>
		{/each}
	</div>
</section>
