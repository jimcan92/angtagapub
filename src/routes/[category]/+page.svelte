<script lang="ts">
	import { formatDate } from '$lib/utils';
	import { deskTagClass } from '$lib/desk';

	let { data } = $props();
	const lead = $derived(data.posts[0]);
	const rest = $derived(data.posts.slice(1));
	const sectionCount = $derived(data.posts.length);

	function initials(name: string) {
		return name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((w) => w[0]!.toUpperCase())
			.join('');
	}
</script>

<svelte:head>
	<title>{data.category.name} — Ang Taga</title>
</svelte:head>

<!-- Section header -->
<section
	class="mx-auto grid max-w-[1600px] items-end gap-5 border-b px-4 py-8 sm:gap-6 sm:px-6 sm:py-10 lg:grid-cols-[1fr_auto] lg:px-9"
	style="border-color:var(--color-line);"
>
	<div>
		<div class="kicker">Desk</div>
		<h1
			class="headline mt-2 text-5xl sm:text-6xl lg:text-[72px]"
			style="letter-spacing:-0.03em;line-height:0.95;"
		>
			{data.category.name}
		</h1>
		{#if data.category.description}
			<p class="mt-3 max-w-2xl text-base" style="color:var(--color-ink-2);">
				{data.category.description}
			</p>
		{:else}
			<p class="mt-3 max-w-2xl text-base" style="color:var(--color-ink-2);">
				What's happening on campus, in Moalboal, and across the CTU system — verified, dated, and on
				the record. Updated daily.
			</p>
		{/if}
	</div>
	<div class="flex flex-col items-start gap-2.5 sm:items-end">
		<div
			class="text-[11px] uppercase"
			style="font-family:var(--font-mono);letter-spacing:0.14em;color:var(--color-muted);"
		>
			{sectionCount} stories · published
		</div>
		<div class="flex gap-2">
			<button type="button" class="abtn abtn-ghost">⌄ Sort: Latest</button>
			<button type="button" class="abtn abtn-primary">Follow desk</button>
		</div>
	</div>
</section>

{#if data.posts.length === 0}
	<div class="mx-auto max-w-[1600px] px-6 py-20 text-center sm:px-9">
		<p class="byline">No articles in this section yet.</p>
	</div>
{:else}
	<!-- Featured lead -->
	<a
		href="/{data.category.slug}/{lead.slug}"
		class="mx-auto mt-6 grid max-w-[1600px] gap-6 px-4 sm:mt-8 sm:gap-8 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:px-9"
	>
		<div
			class="overflow-hidden rounded-md"
			style="aspect-ratio:16/9;background:var(--color-paper-2);"
		>
			{#if lead.coverImageUrl}
				<img src={lead.coverImageUrl} alt="" class="h-full w-full object-cover" />
			{:else}
				<div class="placeholder-img orange">photo · {lead.title}</div>
			{/if}
		</div>
		<div class="flex flex-col justify-center">
			<span class="tag {deskTagClass(data.category.slug)}">
				{data.category.name} · Lead
			</span>
			<h2
				class="headline mt-3 text-2xl sm:text-3xl lg:text-[36px]"
				style="letter-spacing:-0.02em;line-height:1.05;"
			>
				{lead.title}
			</h2>
			{#if lead.excerpt || lead.subtitle}
				<p class="mt-3 text-[15px]" style="color:var(--color-ink-2);line-height:1.55;">
					{lead.excerpt ?? lead.subtitle}
				</p>
			{/if}
			<div class="byline mt-4">{formatDate(lead.publishedAt)}</div>
		</div>
	</a>

	<!-- List + sidebar -->
	<section
		class="mx-auto grid max-w-[1600px] gap-8 px-4 pt-6 pb-12 sm:px-6 lg:grid-cols-[1fr_320px] lg:gap-12 lg:px-9 lg:pb-14"
	>
		<div>
			<div
				class="border-b-2 pb-3 text-[10.5px] uppercase"
				style="border-color:var(--color-ink);font-family:var(--font-mono);letter-spacing:0.16em;color:var(--color-muted);"
			>
				Latest · Page 1 of {Math.max(1, Math.ceil(rest.length / 10))}
			</div>

			{#each rest as a (a.id)}
				<a
					href="/{data.category.slug}/{a.slug}"
					class="flex flex-col gap-4 border-b py-5 sm:py-6 {a.coverImageUrl
						? 'sm:grid sm:grid-cols-[1fr_180px] sm:items-start lg:grid-cols-[1fr_240px]'
						: ''}"
					style="border-color:var(--color-line);"
				>
					{#if a.coverImageUrl}
						<div
							class="order-first overflow-hidden rounded sm:order-last"
							style="aspect-ratio:4/3;"
						>
							<img src={a.coverImageUrl} alt="" class="h-full w-full object-cover" />
						</div>
					{/if}
					<div>
						<div class="mb-2 flex flex-wrap items-center gap-2">
							<span
								class="text-[10.5px] font-semibold uppercase"
								style="font-family:var(--font-mono);letter-spacing:0.18em;color:var(--color-orange-deep);"
							>
								{formatDate(a.publishedAt)}
							</span>
							<span class="tag tag-outline">{data.category.name}</span>
						</div>
						<h3
							class="headline text-xl sm:text-2xl"
							style="letter-spacing:-0.015em;line-height:1.15;"
						>
							{a.title}
						</h3>
						{#if a.excerpt || a.subtitle}
							<p
								class="mt-2 max-w-[620px] text-sm"
								style="color:var(--color-ink-2);line-height:1.55;"
							>
								{a.excerpt ?? a.subtitle}
							</p>
						{/if}
						<div class="byline mt-3">By Editorial Board · 5 min read</div>
					</div>
				</a>
			{/each}
		</div>

		<aside class="flex flex-col gap-7">
			<div class="rounded-lg p-5 text-white" style="background:var(--color-ink);">
				<div
					class="text-[10.5px] uppercase"
					style="font-family:var(--font-mono);letter-spacing:0.18em;color:var(--color-orange);"
				>
					Submit a tip
				</div>
				<h3
					class="mt-2 text-xl text-white"
					style="font-family:var(--font-display);font-weight:600;letter-spacing:-0.015em;"
				>
					Got something we should look into?
				</h3>
				<p class="mt-2 text-[13px]" style="color:rgba(255,255,255,0.6);line-height:1.5;">
					Anonymous tips are reviewed by two editors. We never publish your name unless you ask.
				</p>
				<a href="/tip" class="btn btn-orange mt-3 w-full justify-center"> Open tip line → </a>
			</div>

			{#if data.contributors.length > 0}
				<div>
					<h2 class="section-title">Desk contributors</h2>
					<ul class="mt-3.5 flex flex-col gap-3">
						{#each data.contributors as person (person.userId)}
							<li class="flex items-center gap-2.5">
								<div
									class="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full text-[13px] font-semibold"
									style="background:var(--color-orange-soft);color:var(--color-orange-deep);"
									aria-hidden="true"
								>
									{initials(person.name)}
								</div>
								<div class="min-w-0">
									<div class="truncate text-[13.5px] font-medium">{person.name}</div>
									<div class="byline">{person.role}</div>
								</div>
							</li>
						{/each}
					</ul>
				</div>
			{/if}

			<div
				class="rounded-lg border p-5"
				style="border-color:var(--color-orange-soft);background:var(--color-orange-pale);"
			>
				<div class="kicker">Newsletter</div>
				<h3 class="headline mt-2 text-lg" style="letter-spacing:-0.015em;">The Hook · weekly</h3>
				<p class="mt-2 text-sm" style="color:var(--color-ink-2);">
					The week's news, condensed. Every Sunday, 6 a.m.
				</p>
				<form class="mt-3 flex gap-2">
					<input
						type="email"
						placeholder="your@ctu.edu.ph"
						class="flex-1 rounded-md border px-3 py-2 text-sm"
						style="border-color:var(--color-line);background:#fff;font-family:inherit;"
					/>
					<button type="submit" class="abtn abtn-dark">Subscribe</button>
				</form>
			</div>
		</aside>
	</section>
{/if}
