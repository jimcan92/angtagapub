<script lang="ts">
	import { Editor } from '@tiptap/core';
	import StarterKit from '@tiptap/starter-kit';
	import Underline from '@tiptap/extension-underline';
	import Link from '@tiptap/extension-link';
	import Image from '@tiptap/extension-image';
	import Placeholder from '@tiptap/extension-placeholder';
	import TextAlign from '@tiptap/extension-text-align';
	import {
		Bold,
		Italic,
		Underline as UnderlineIcon,
		Strikethrough,
		Link as LinkIcon,
		Image as ImageIcon,
		List,
		ListOrdered,
		Quote,
		Minus,
		AlignLeft,
		AlignCenter,
		AlignRight,
		Undo2,
		Redo2,
		RemoveFormatting
	} from '@lucide/svelte';

	let {
		value = $bindable(''),
		name = 'body',
		placeholder = 'Tell the story…'
	}: { value?: string; name?: string; placeholder?: string } = $props();

	let editorEl: HTMLDivElement;
	let editor: Editor | undefined = $state();
	let uploading = $state(false);
	let uploadError = $state<string | null>(null);
	let tick = $state(0); // bumped on every selection/update so isActive() re-evaluates

	$effect(() => {
		const ed = new Editor({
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
				value = editor.getHTML();
				tick++;
			},
			onSelectionUpdate: () => {
				tick++;
			},
			onTransaction: () => {
				tick++;
			}
		});
		editor = ed;
		return () => {
			ed.destroy();
		};
	});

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

<div class="rich-editor">
	<div class="toolbar" role="toolbar" aria-label="Formatting">
		<select
			class="block-select"
			value={blockType()}
			onchange={(e) => setBlock((e.currentTarget as HTMLSelectElement).value as 'p' | 'h2' | 'h3')}
			aria-label="Block type"
		>
			<option value="p">Paragraph</option>
			<option value="h2">Heading 2</option>
			<option value="h3">Heading 3</option>
		</select>

		<span class="tb-sep"></span>

		<button
			type="button"
			class="tb"
			class:active={isActive('bold')}
			onclick={() => editor?.chain().focus().toggleBold().run()}
			aria-label="Bold"
			title="Bold"
		>
			<Bold class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('italic')}
			onclick={() => editor?.chain().focus().toggleItalic().run()}
			aria-label="Italic"
			title="Italic"
		>
			<Italic class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('underline')}
			onclick={() => editor?.chain().focus().toggleUnderline().run()}
			aria-label="Underline"
			title="Underline"
		>
			<UnderlineIcon class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('strike')}
			onclick={() => editor?.chain().focus().toggleStrike().run()}
			aria-label="Strikethrough"
			title="Strikethrough"
		>
			<Strikethrough class="h-4 w-4" />
		</button>

		<span class="tb-sep"></span>

		<button
			type="button"
			class="tb"
			class:active={isActive('link')}
			onclick={toggleLink}
			aria-label="Link"
			title="Link"
		>
			<LinkIcon class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			onclick={insertImage}
			disabled={uploading}
			aria-label="Image"
			title={uploading ? 'Uploading…' : 'Image'}
		>
			<ImageIcon class="h-4 w-4" />
		</button>

		<span class="tb-sep"></span>

		<button
			type="button"
			class="tb"
			class:active={isActive('bulletList')}
			onclick={() => editor?.chain().focus().toggleBulletList().run()}
			aria-label="Bulleted list"
			title="Bulleted list"
		>
			<List class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('orderedList')}
			onclick={() => editor?.chain().focus().toggleOrderedList().run()}
			aria-label="Numbered list"
			title="Numbered list"
		>
			<ListOrdered class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive('blockquote')}
			onclick={() => editor?.chain().focus().toggleBlockquote().run()}
			aria-label="Blockquote"
			title="Blockquote"
		>
			<Quote class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			onclick={() => editor?.chain().focus().setHorizontalRule().run()}
			aria-label="Horizontal rule"
			title="Horizontal rule"
		>
			<Minus class="h-4 w-4" />
		</button>

		<span class="tb-sep"></span>

		<button
			type="button"
			class="tb"
			class:active={isActive({ textAlign: 'left' })}
			onclick={() => editor?.chain().focus().setTextAlign('left').run()}
			aria-label="Align left"
			title="Align left"
		>
			<AlignLeft class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive({ textAlign: 'center' })}
			onclick={() => editor?.chain().focus().setTextAlign('center').run()}
			aria-label="Align center"
			title="Align center"
		>
			<AlignCenter class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			class:active={isActive({ textAlign: 'right' })}
			onclick={() => editor?.chain().focus().setTextAlign('right').run()}
			aria-label="Align right"
			title="Align right"
		>
			<AlignRight class="h-4 w-4" />
		</button>

		<span class="tb-sep"></span>

		<button
			type="button"
			class="tb"
			onclick={() => editor?.chain().focus().undo().run()}
			aria-label="Undo"
			title="Undo"
		>
			<Undo2 class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			onclick={() => editor?.chain().focus().redo().run()}
			aria-label="Redo"
			title="Redo"
		>
			<Redo2 class="h-4 w-4" />
		</button>
		<button
			type="button"
			class="tb"
			onclick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
			aria-label="Clear formatting"
			title="Clear formatting"
		>
			<RemoveFormatting class="h-4 w-4" />
		</button>
	</div>

	{#if uploadError}
		<div class="upload-error">{uploadError}</div>
	{/if}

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
		overflow: hidden;
	}
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px;
		padding: 6px 8px;
		border-bottom: 1px solid var(--color-line);
		background: #fcfaf5;
		position: sticky;
		top: 0;
		z-index: 5;
	}
	.tb {
		display: inline-grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 5px;
		color: var(--color-ink-2);
		background: transparent;
		transition: background 0.12s ease, color 0.12s ease;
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
		height: 20px;
		background: var(--color-line);
		margin: 0 4px;
	}
	.block-select {
		font-family: inherit;
		font-size: 13px;
		padding: 4px 6px;
		border: 1px solid var(--color-line);
		border-radius: 5px;
		background: #fff;
		color: var(--color-ink);
	}
	.canvas {
		min-height: 520px;
		padding: 24px 28px;
		background: #fff;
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
</style>
