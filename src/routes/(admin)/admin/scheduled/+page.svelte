<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate } from '$lib/utils';

	let { data } = $props();

	function countdown(at: Date | string | null): string {
		if (!at) return '';
		const ms = new Date(at).getTime() - Date.now();
		if (ms <= 0) return 'now';
		const mins = Math.round(ms / 60_000);
		if (mins < 60) return `in ${mins}m`;
		const hours = Math.round(mins / 60);
		if (hours < 48) return `in ${hours}h`;
		const days = Math.round(hours / 24);
		return `in ${days}d`;
	}
</script>

<header class="flex flex-col gap-1 border-b pb-4" style="border-color:var(--color-line);">
	<div class="kicker">Scheduled</div>
	<h1 class="headline text-2xl" style="letter-spacing:-0.015em;">Holding for release</h1>
	<p class="byline">
		Posts that will go live automatically when their publish time arrives.
	</p>
</header>

{#if data.scheduled.length === 0}
	<div class="mt-8 rounded-lg border bg-white p-10 text-center" style="border-color:var(--color-line);">
		<p class="byline">No scheduled posts. Set a future publish time on a post to schedule it.</p>
	</div>
{:else}
	<div class="panel mt-5" style="padding:0;">
		<div class="overflow-x-auto">
			<table class="w-full border-collapse text-[13px]" style="min-width:640px;">
				<thead>
					<tr>
						{#each ['Title', 'Desk', 'Goes live', 'When', ''] as h}
							<th
								class="text-left uppercase"
								style="padding:10px 14px;border-bottom:1px solid var(--color-line);font-family:var(--font-mono);font-size:10px;letter-spacing:0.14em;color:var(--color-muted);"
							>
								{h}
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each data.scheduled as p (p.id)}
						<tr style="border-bottom:1px solid var(--color-line-2);">
							<td style="padding:14px;">
								<a href="/admin/posts/{p.id}" class="font-medium hover:underline" style="color:var(--color-ink);">
									{p.title}
								</a>
							</td>
							<td style="padding:14px;color:var(--color-ink-2);">{p.categoryName}</td>
							<td style="padding:14px;font-family:var(--font-mono);font-size:12px;color:var(--color-ink);">
								{formatDate(p.publishedAt)}
							</td>
							<td style="padding:14px;color:var(--color-orange-deep);font-family:var(--font-mono);font-size:12px;">
								{countdown(p.publishedAt)}
							</td>
							<td style="padding:14px;text-align:right;">
								<form method="post" action="?/unschedule" use:enhance>
									<input type="hidden" name="id" value={p.id} />
									<button type="submit" class="abtn abtn-ghost">Unschedule</button>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
{/if}
