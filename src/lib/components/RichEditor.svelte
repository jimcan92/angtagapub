<script lang="ts">
	import { Editor } from '@tiptap/core';
	import StarterKit from '@tiptap/starter-kit';
	import Underline from '@tiptap/extension-underline';
	import Link from '@tiptap/extension-link';
	import Image from '@tiptap/extension-image';
	import Placeholder from '@tiptap/extension-placeholder';
	import TextAlign from '@tiptap/extension-text-align';
	import { untrack, type Snippet } from 'svelte';
	import { Link as LinkIcon, Image as ImageIcon } from '@lucide/svelte';
	import { WORDS_PER_MINUTE, wordCount } from '$lib/components/admin/format';

	let {
		value = $bindable(''),
		name = 'body',
		placeholder = 'Tell the story…',
		bare = false,
		intro
	}: {
		value?: string;
		name?: string;
		placeholder?: string;
		/** Post-editor look: standalone toolbar card, body set on the page background. */
		bare?: boolean;
		/** Rendered between the toolbar and the body (title, dek, cover in the post editor). */
		intro?: Snippet;
	} = $props();

	const words = $derived(wordCount(value));
	const minutes = $derived(Math.max(1, Math.round(words / WORDS_PER_MINUTE)));

	let editorEl: HTMLDivElement;
	let editor: Editor | undefined = $state();
	let uploading = $state(false);
	let uploadError = $state<string | null>(null);
	let tick = $state(0); // bumped on every selection/update so isActive() re-evaluates
	let alive = true;
	// ProseMirror also fires transactions while Svelte is tearing the page down (blur on
	// unmount); writing state then throws state_unsafe_mutation, so bump outside that pass.
	function bump() {
		queueMicrotask(() => {
			if (alive) tick++;
		});
	}

	// Create the editor once. Reading `value`/`placeholder` untracked keeps typing (which writes
	// `value`) from re-running this effect and rebuilding the editor in a loop.
	$effect(() => {
		const ed = untrack(() => createEditor());
		editor = ed;
		return () => {
			alive = false;
			ed.destroy();
		};
	});

	function createEditor() {
		return new Editor({
			element: editorEl,
			content: value,
			extensions: [
				StarterKit,
				Underline,
				Link.configure({ openOnClick: false, autolink: true }),
				Image,
				Placeholder.configure({ placeholder }),
				TextAlign.configure({ types: ['heading', 'paragraph'] })
			],
			editorProps: {
				attributes: { class: 'prose-article canvas-inner' }
			},
			onUpdate: ({ editor }) => {
				if (alive) value = editor.getHTML();
				bump();
			},
			onSelectionUpdate: () => {
				bump();
			},
			onTransaction: () => {
				bump();
			}
		});
	}

	function isActive(
		nameOrAttrs: string | Record<string, unknown>,
		attrs?: Record<string, unknown>
	): boolean {
		tick; // read so derived re-runs
		if (!editor) return false;
		if (typeof nameOrAttrs === 'string') {
			return editor.isActive(nameOrAttrs, attrs as Record<string, unknown> | undefined);
		}
		return editor.isActive(nameOrAttrs as Record<string, unknown>);
	}

	function blockType(): 'p' | 'h2' | 'h3' {
		tick;
		if (!editor) return 'p';
		if (editor.isActive('heading', { level: 2 })) return 'h2';
		if (editor.isActive('heading', { level: 3 })) return 'h3';
		return 'p';
	}

	function setBlock(v: 'p' | 'h2' | 'h3') {
		if (!editor) return;
		const chain = editor.chain().focus();
		if (v === 'p') chain.setParagraph().run();
		else chain.toggleHeading({ level: v === 'h2' ? 2 : 3 }).run();
	}

	async function insertImage() {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = 'image/*';
		input.onchange = async () => {
			const file = input.files?.[0];
			if (!file || !editor) return;
			uploading = true;
			uploadError = null;
			try {
				const fd = new FormData();
				fd.append('file', file);
				const res = await fetch('/admin/media/upload', { method: 'POST', body: fd });
				if (!res.ok) {
					const t = await res.text().catch(() => '');
					uploadError = t || `Upload failed (${res.status})`;
					return;
				}
				const json = await res.json();
				editor.chain().focus().setImage({ src: json.url, alt: '' }).run();
			} catch (err) {
				uploadError = (err as Error).message ?? 'Upload failed';
			} finally {
				uploading = false;
			}
		};
		input.click();
	}

	function toggleLink() {
		if (!editor) return;
		const previous = editor.getAttributes('link').href ?? '';
		const href = window.prompt('Link URL', previous);
		if (href === null) return; // cancel
		if (href === '') {
			editor.chain().focus().extendMarkRange('link').unsetLink().run();
			return;
		}
		editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
	}
</script>

<div class="rich-editor" class:bare>
	<div class="toolbar" role="toolbar" aria-label="Formatting">
		<button
			type="button"
			class="tb"
			class:active={isActive('bold')}
			onclick={() => editor?.chain().focus().toggleBold().run()}
			aria-label="Bold"
			title="Bold"
		>
			<b>B</b>
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('italic')}
			onclick={() => editor?.chain().focus().toggleItalic().run()}
			aria-label="Italic"
			title="Italic"
		>
			<i style="font-family:var(--font-display);">I</i>
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('underline')}
			onclick={() => editor?.chain().focus().toggleUnderline().run()}
			aria-label="Underline"
			title="Underline"
		>
			<span style="text-decoration:underline;">U</span>
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('strike')}
			onclick={() => editor?.chain().focus().toggleStrike().run()}
			aria-label="Strikethrough"
			title="Strikethrough"
		>
			<span style="text-decoration:line-through;">S</span>
		</button>

		<span class="tb-sep" aria-hidden="true"></span>

		<button
			type="button"
			class="tb"
			class:active={blockType() === 'h2'}
			onclick={() => setBlock(blockType() === 'h2' ? 'p' : 'h2')}
			aria-label="Heading"
			title="Heading"
		>
			H2
		</button>
		<button
			type="button"
			class="tb"
			class:active={blockType() === 'h3'}
			onclick={() => setBlock(blockType() === 'h3' ? 'p' : 'h3')}
			aria-label="Subheading"
			title="Subheading"
		>
			H3
		</button>
		<button
			type="button"
			class="tb"
			class:active={blockType() === 'p' && !isActive('blockquote') && !isActive('codeBlock')}
			onclick={() => setBlock('p')}
			aria-label="Paragraph"
			title="Paragraph"
		>
			¶
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('blockquote')}
			onclick={() => editor?.chain().focus().toggleBlockquote().run()}
			aria-label="Quote"
			title="Quote"
		>
			<span style="font-family:var(--font-display);font-size:18px;line-height:1;">&ldquo;</span>
		</button>

		<span class="tb-sep" aria-hidden="true"></span>

		<button
			type="button"
			class="tb"
			class:active={isActive('bulletList')}
			onclick={() => editor?.chain().focus().toggleBulletList().run()}
			aria-label="Bulleted list"
			title="Bulleted list"
		>
			•
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('orderedList')}
			onclick={() => editor?.chain().focus().toggleOrderedList().run()}
			aria-label="Numbered list"
			title="Numbered list"
		>
			1.
		</button>
		<button
			type="button"
			class="tb"
			onclick={() => editor?.chain().focus().setHorizontalRule().run()}
			aria-label="Divider line"
			title="Divider line"
		>
			—
		</button>

		<span class="tb-sep" aria-hidden="true"></span>

		<button
			type="button"
			class="tb"
			class:active={isActive('link')}
			onclick={toggleLink}
			aria-label="Link"
			title="Link"
		>
			<LinkIcon size={15} />
		</button>
		<button
			type="button"
			class="tb"
			onclick={insertImage}
			disabled={uploading}
			aria-label="Image"
			title={uploading ? 'Uploading…' : 'Image'}
		>
			<ImageIcon size={15} />
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('codeBlock')}
			onclick={() => editor?.chain().focus().toggleCodeBlock().run()}
			aria-label="Code block"
			title="Code block"
		>
			{'{ }'}
		</button>
		<button
			type="button"
			class="tb"
			onclick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
			aria-label="Clear formatting"
			title="Clear formatting"
		>
			⌐
		</button>

		<span class="tb-stats">{minutes} min read · {words.toLocaleString('en-US')} words</span>
	</div>

	{#if uploadError}
		<div class="upload-error" role="alert">{uploadError}</div>
	{/if}

	{@render intro?.()}

	<div class="canvas" bind:this={editorEl}></div>
	<input type="hidden" {name} {value} />
</div>

<style>
	.rich-editor {
		display: flex;
		flex-direction: column;
		background: #fff;
		border: 1px solid var(--color-line);
		border-radius: 8px;
	}
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		padding: 8px 14px;
		border-bottom: 1px solid var(--color-line);
		background: #fff;
		border-radius: 8px 8px 0 0;
		position: sticky;
		top: 0;
		z-index: 5;
	}
	.tb {
		display: inline-grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 6px;
		color: var(--color-ink-2);
		background: transparent;
		font-size: 13px;
		font-weight: 600;
		line-height: 1;
		transition:
			background 0.12s ease,
			color 0.12s ease;
	}
	.tb:hover {
		background: var(--color-paper-2);
		color: var(--color-ink);
	}
	.tb.active {
		background: var(--color-ink);
		color: #fff;
	}
	.tb:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
	.tb-sep {
		display: inline-block;
		width: 1px;
		align-self: stretch;
		background: var(--color-line);
		margin: 4px 4px;
	}
	.tb-stats {
		margin-left: auto;
		padding: 0 10px;
		font-size: 11px;
		color: var(--color-muted);
		white-space: nowrap;
	}
	.canvas {
		min-height: 520px;
		padding: 24px 28px;
		background: #fff;
		border-radius: 0 0 8px 8px;
	}
	.canvas :global(.canvas-inner) {
		outline: none;
		min-height: 472px;
	}
	.canvas :global(.canvas-inner p.is-editor-empty:first-child::before) {
		content: attr(data-placeholder);
		color: var(--color-muted);
		float: left;
		pointer-events: none;
		height: 0;
		font-style: italic;
	}
	.canvas :global(.canvas-inner img) {
		max-width: 100%;
		height: auto;
		border-radius: 4px;
		margin: 0.6em 0;
	}
	.upload-error {
		padding: 8px 12px;
		border-bottom: 1px solid var(--color-line);
		background: #fef1f0;
		color: #b3261e;
		font-size: 12.5px;
	}

	/* Post-editor ("bare") look, per the design: toolbar card, then the story on the page. */
	.rich-editor.bare {
		background: transparent;
		border: 0;
		border-radius: 0;
	}
	.bare .toolbar {
		border: 1px solid var(--color-line);
		border-radius: 8px;
		margin-bottom: 24px;
	}
	.bare .upload-error {
		border: 1px solid #f4c8c4;
		border-radius: 8px;
		margin: -12px 0 16px;
	}
	.bare .canvas {
		background: transparent;
		padding: 0;
		min-height: 360px;
		border-radius: 0;
	}
	.bare .canvas :global(.canvas-inner) {
		min-height: 340px;
		font-family: var(--font-display);
		font-size: 18px;
		line-height: 1.7;
		color: var(--color-ink-2);
	}
	.bare .canvas :global(.canvas-inner > * + *) {
		margin-top: 18px;
	}
	.bare .canvas :global(.canvas-inner p) {
		margin-bottom: 0;
	}
	.bare .canvas :global(.canvas-inner h2),
	.bare .canvas :global(.canvas-inner h3) {
		font-family: var(--font-display);
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.2;
		color: var(--color-ink);
	}
	.bare .canvas :global(.canvas-inner h2) {
		font-size: 26px;
		margin-top: 28px;
	}
	.bare .canvas :global(.canvas-inner h3) {
		font-size: 21px;
		margin-top: 24px;
	}
	.bare .canvas :global(.canvas-inner blockquote) {
		margin: 28px 0;
		border-left: 4px solid var(--color-orange);
		padding: 0 0 0 20px;
		font-family: var(--font-display);
		font-style: italic;
		font-size: 24px;
		line-height: 1.3;
		letter-spacing: -0.01em;
		color: var(--color-ink);
	}
	.bare .canvas :global(.canvas-inner blockquote p) {
		margin: 0;
	}
	.bare .canvas :global(.canvas-inner ul),
	.bare .canvas :global(.canvas-inner ol) {
		padding-left: 1.4em;
	}
	.bare .canvas :global(.canvas-inner ul) {
		list-style: disc;
	}
	.bare .canvas :global(.canvas-inner ol) {
		list-style: decimal;
	}
	.bare .canvas :global(.canvas-inner a) {
		color: var(--color-orange-deep);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.bare .canvas :global(.canvas-inner hr) {
		border: 0;
		border-top: 1px solid var(--color-line);
		margin: 28px 0;
	}
	.bare .canvas :global(.canvas-inner pre) {
		font-family: var(--font-mono);
		font-size: 13px;
		line-height: 1.5;
		background: var(--color-paper-2);
		border-radius: 6px;
		padding: 12px 14px;
		overflow-x: auto;
	}
	@media (max-width: 1023px) {
		/* The post editor's top bar is sticky on small screens; keep the toolbar in flow. */
		.bare .toolbar {
			position: static;
		}
	}
	@media (max-width: 639px) {
		.tb {
			width: 36px;
			height: 36px;
		}
		.tb-stats {
			width: 100%;
			text-align: right;
		}
		.bare .canvas :global(.canvas-inner) {
			font-size: 17px;
		}
	}
</style>
