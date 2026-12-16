<script lang="ts">
	import { enhance } from '$app/forms';

	let { id = 'newsletter-email' }: { id?: string } = $props();

	let busy = $state(false);
	let message = $state('');
	let isError = $state(false);
</script>

<!-- Posts to /newsletter from any page; feedback is shown inline. -->
<form
	method="post"
	action="/newsletter"
	class="mt-3 flex gap-1.5"
	use:enhance={() => {
		busy = true;
		message = '';
		return async ({ result, formElement }) => {
			busy = false;
			if (result.type === 'success') {
				isError = false;
				message = String(result.data?.message ?? "You're subscribed.");
				formElement.reset();
			} else if (result.type === 'failure') {
				isError = true;
				message = String(result.data?.error ?? 'Could not subscribe. Try again.');
			} else {
				isError = true;
				message = 'Could not subscribe. Try again.';
			}
		};
	}}
>
	<label class="sr-only" for={id}>Email address</label>
	<input
		{id}
		type="email"
		name="email"
		required
		maxlength="191"
		autocomplete="email"
		placeholder="your@ctu.edu.ph"
		aria-describedby="{id}-status"
		class="min-h-10 min-w-0 flex-1 rounded-md border px-3 py-2 text-[13px] sm:min-h-0"
		style="border-color:var(--color-line);background:#fff;font-family:inherit;"
	/>
	<button type="submit" class="abtn abtn-dark min-h-10 sm:min-h-0" disabled={busy}>
		{busy ? 'Subscribing…' : 'Subscribe'}
	</button>
</form>
<p
	id="{id}-status"
	class="mt-2 text-[12.5px]"
	style="color:{isError ? '#b3261e' : 'var(--color-leaf)'};"
	role={isError ? 'alert' : 'status'}
	aria-live="polite"
>
	{message}
</p>
