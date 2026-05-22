<script lang="ts">
	import { enhance } from '$app/forms';

	let { form } = $props();
	let isAnonymous = $state(false);
	let body = $state('');
	let contactName = $state('');
	let contactEmail = $state('');
	let submitted = $state(false);
</script>

<svelte:head>
	<title>Submit a tip — Ang Taga</title>
</svelte:head>

<section class="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16 lg:px-9">
	<div class="kicker">Tip line</div>
	<h1 class="headline mt-2 text-3xl sm:text-4xl" style="letter-spacing:-0.02em;line-height:1.05;">
		Got a story for us?
	</h1>
	<p class="mt-3 text-base" style="color:var(--color-ink-2);line-height:1.55;">
		Send us what you've seen — anything worth looking into. Two editors review every tip. We never
		publish your name unless you ask.
	</p>

	{#if form?.ok || submitted}
		<div
			class="mt-6 rounded-lg border bg-white p-6"
			style="border-color:var(--color-orange-soft);background:var(--color-orange-pale);"
		>
			<div class="kicker">Thanks</div>
			<h2 class="mt-1 text-xl" style="font-family:var(--font-display);font-weight:600;">Tip received.</h2>
			<p class="mt-2 text-sm" style="color:var(--color-ink-2);">
				We'll get back to you only if we need follow-up. Stay safe.
			</p>
			<button
				type="button"
				class="abtn abtn-ghost mt-3"
				onclick={() => {
					submitted = false;
					body = '';
				}}
			>
				Submit another
			</button>
		</div>
	{:else}
		<form
			method="post"
			class="mt-6 rounded-lg border bg-white p-5"
			style="border-color:var(--color-line);"
			use:enhance={() => async ({ update }) => {
				await update();
				if (form?.ok) submitted = true;
			}}
		>
			<div class="field">
				<label for="tip-body">What's the story?</label>
				<textarea
					id="tip-body"
					name="body"
					bind:value={body}
					rows="7"
					required
					maxlength="8000"
					placeholder="Where, when, who's involved — and how you know."
				></textarea>
			</div>

			<label class="mt-3 flex items-center gap-2 text-sm">
				<input type="checkbox" name="isAnonymous" bind:checked={isAnonymous} />
				<span>Submit anonymously</span>
			</label>

			{#if !isAnonymous}
				<div class="mt-3 grid gap-3 sm:grid-cols-2">
					<div class="field">
						<label for="tip-name">Your name (optional)</label>
						<input id="tip-name" name="contactName" type="text" bind:value={contactName} />
					</div>
					<div class="field">
						<label for="tip-email">Email (optional)</label>
						<input id="tip-email" name="contactEmail" type="email" bind:value={contactEmail} />
					</div>
				</div>
				<p class="mt-1 text-[12px]" style="color:var(--color-muted);">
					Only an editor sees this. We won't publish identifying details without checking with you.
				</p>
			{/if}

			{#if form?.error}
				<p class="mt-3 text-sm" style="color:#b3261e;">{form.error}</p>
			{/if}

			<div class="mt-4 flex items-center justify-between">
				<a href="/" class="abtn abtn-ghost">Cancel</a>
				<button type="submit" class="abtn abtn-primary">Send tip</button>
			</div>
		</form>
	{/if}
</section>
