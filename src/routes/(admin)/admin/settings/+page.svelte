<script lang="ts">
	import { enhance } from '$app/forms';

	let { data, form } = $props();
	let busy = $state(false);
</script>

<header class="flex flex-col gap-1 border-b pb-4" style="border-color:var(--color-line);">
	<div class="kicker">Settings</div>
	<h1 class="headline text-2xl" style="letter-spacing:-0.015em;">Site settings</h1>
	<p class="byline mt-1">Tweak the strings that show up across the masthead, top bar, and footer.</p>
</header>

<form
	method="post"
	action="?/save"
	class="mt-5 grid max-w-2xl gap-4"
	use:enhance={() => {
		busy = true;
		return async ({ update }) => {
			await update();
			busy = false;
		};
	}}
>
	<div class="field">
		<label for="tagline">Tagline</label>
		<input id="tagline" name="tagline" type="text" value={data.settings.tagline} maxlength="200" />
		<p class="mt-1 text-[11.5px]" style="color:var(--color-muted);">
			Shown above the wordmark on the home page.
		</p>
	</div>
	<div class="field">
		<label for="weather">Weather snippet</label>
		<input id="weather" name="weather" type="text" value={data.settings.weather} placeholder="e.g. Sunny 31°C" />
		<p class="mt-1 text-[11.5px]" style="color:var(--color-muted);">
			Top utility bar. Leave blank to hide.
		</p>
	</div>
	<div class="field">
		<label for="liveLabel">Live indicator</label>
		<input id="liveLabel" name="liveLabel" type="text" value={data.settings.liveLabel} />
		<p class="mt-1 text-[11.5px]" style="color:var(--color-muted);">
			Top utility bar, right side. Leave blank to hide.
		</p>
	</div>
	<div class="field">
		<label for="volumeStartYear">Volume start year</label>
		<input id="volumeStartYear" name="volumeStartYear" type="number" min="1900" max="2100" value={data.settings.volumeStartYear} />
		<p class="mt-1 text-[11.5px]" style="color:var(--color-muted);">
			The masthead volume number is calculated as the current year minus this.
		</p>
	</div>

	{#if form?.error}
		<p class="text-sm" style="color:#b3261e;">{form.error}</p>
	{:else if form?.ok}
		<p class="text-sm" style="color:var(--color-orange-deep);">Saved.</p>
	{/if}

	<div class="flex justify-end gap-2">
		<button type="submit" class="abtn abtn-primary" disabled={busy}>
			{busy ? 'Saving…' : 'Save settings'}
		</button>
	</div>
</form>
