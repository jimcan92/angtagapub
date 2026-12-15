// Strict allowlist HTML sanitizer for article/page bodies (rendered with {@html}).
//
// The input is tokenised and the output is re-serialised from the tokens: no substring of the
// input is ever emitted as markup. Text and attribute values are entity-decoded, then escaped
// again on the way out, so anything this tokeniser does not understand ends up as inert text.
//
// The allowlist mirrors what RichEditor.svelte (TipTap StarterKit + Underline + Link + Image +
// TextAlign) can emit. No dependencies, no `$lib` imports, so it runs under plain `node --test`.

const VOID_TAGS = new Set(['br', 'hr', 'img']);

const ALLOWED_TAGS = new Set([
	'p',
	'br',
	'hr',
	'h1',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'strong',
	'b',
	'em',
	'i',
	'u',
	's',
	'code',
	'pre',
	'blockquote',
	'ul',
	'ol',
	'li',
	'a',
	'img'
]);

// TextAlign is configured for headings and paragraphs only.
const ALIGNABLE_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

// Dropped together with everything inside them.
const RAW_TEXT_DROP = new Set([
	'script',
	'style',
	'iframe',
	'noscript',
	'noembed',
	'noframes',
	'textarea',
	'title',
	'xmp'
]);
const NESTED_DROP = new Set([
	'svg',
	'math',
	'form',
	'object',
	'applet',
	'template',
	'select',
	'head',
	'frameset',
	'audio',
	'video',
	'canvas'
]);

const FORCED_REL = 'noopener noreferrer nofollow';

const NAMED_ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: '\u00a0',
	Tab: '\t',
	NewLine: '\n',
	colon: ':',
	sol: '/',
	bsol: '\\',
	lpar: '(',
	rpar: ')',
	period: '.',
	comma: ',',
	semi: ';',
	num: '#',
	excl: '!',
	quest: '?',
	equals: '=',
	percnt: '%',
	commat: '@',
	mdash: '\u2014',
	ndash: '\u2013',
	hellip: '\u2026',
	lsquo: '\u2018',
	rsquo: '\u2019',
	ldquo: '\u201c',
	rdquo: '\u201d',
	laquo: '\u00ab',
	raquo: '\u00bb',
	bull: '\u2022',
	middot: '\u00b7',
	copy: '\u00a9',
	reg: '\u00ae',
	trade: '\u2122',
	deg: '\u00b0',
	times: '\u00d7',
	divide: '\u00f7',
	plusmn: '\u00b1',
	frac12: '\u00bd',
	frac14: '\u00bc',
	frac34: '\u00be',
	cent: '\u00a2',
	pound: '\u00a3',
	euro: '\u20ac',
	yen: '\u00a5',
	sect: '\u00a7',
	para: '\u00b6',
	ntilde: '\u00f1',
	Ntilde: '\u00d1',
	eacute: '\u00e9',
	Eacute: '\u00c9',
	aacute: '\u00e1',
	iacute: '\u00ed',
	oacute: '\u00f3',
	uacute: '\u00fa',
	uuml: '\u00fc',
	shy: '\u00ad',
	ensp: '\u2002',
	emsp: '\u2003',
	thinsp: '\u2009'
};

function codePoint(cp: number): string {
	if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
		return '\ufffd';
	}
	return String.fromCodePoint(cp);
}

/** Decodes numeric references (with or without `;`) and the named entities listed above. */
function decodeEntities(s: string): string {
	if (!s.includes('&')) return s;
	return s.replace(
		/&#[xX]([0-9a-fA-F]+);?|&#([0-9]+);?|&([a-zA-Z][a-zA-Z0-9]{1,31});/g,
		(match, hex: string | undefined, dec: string | undefined, named: string | undefined) => {
			if (hex !== undefined) return codePoint(parseInt(hex, 16));
			if (dec !== undefined) return codePoint(parseInt(dec, 10));
			if (named !== undefined && Object.hasOwn(NAMED_ENTITIES, named)) {
				return NAMED_ENTITIES[named];
			}
			return match; // unknown entity: stays literal text and is escaped on output
		}
	);
}

function escapeText(s: string): string {
	return s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/\u00a0/g, '&nbsp;');
}

function escapeAttr(s: string): string {
	return s
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/\u00a0/g, '&nbsp;');
}

/**
 * Returns the cleaned URL when it is http:, https:, mailto: (links only) or a root-relative path
 * starting with a single '/'; otherwise null. `value` is already entity-decoded. Control and
 * invisible characters are removed first, and the cleaned value is both what is checked and
 * what is emitted.
 */
function safeUrl(value: string, allowMailto: boolean): string | null {
	const v = value.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g, '').trim();
	if (!v) return null;
	if (/^https?:/i.test(v)) return v;
	if (allowMailto && /^mailto:/i.test(v)) return v;
	if (v[0] === '/' && v[1] !== '/' && v[1] !== '\\') return v;
	return null;
}

type Attr = [name: string, value: string];
type Tag = { name: string; attrs: Attr[]; end: number; selfClosing: boolean };

function isSpace(ch: string): boolean {
	return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f';
}

/**
 * Reads a tag whose name starts at `nameStart`. Returns null when the tag never closes (the
 * caller then drops the rest of the input, as a browser would).
 */
function readTag(src: string, nameStart: number): Tag | null {
	const n = src.length;
	let j = nameStart;
	while (j < n && !isSpace(src[j]) && src[j] !== '/' && src[j] !== '>') j++;
	const name = src.slice(nameStart, j).toLowerCase();
	const attrs: Attr[] = [];
	const seen = new Set<string>();

	for (;;) {
		while (j < n && (isSpace(src[j]) || src[j] === '/')) j++;
		if (j >= n) return null;
		if (src[j] === '>') {
			return { name, attrs, end: j + 1, selfClosing: src[j - 1] === '/' };
		}
		const start = j;
		j++;
		while (j < n && !isSpace(src[j]) && src[j] !== '/' && src[j] !== '>' && src[j] !== '=') j++;
		const attrName = src.slice(start, j).toLowerCase();
		while (j < n && isSpace(src[j])) j++;
		let value = '';
		if (src[j] === '=') {
			j++;
			while (j < n && isSpace(src[j])) j++;
			if (j >= n) return null;
			const quote = src[j];
			if (quote === '"' || quote === "'") {
				const close = src.indexOf(quote, j + 1);
				if (close === -1) return null;
				value = src.slice(j + 1, close);
				j = close + 1;
			} else {
				const vStart = j;
				while (j < n && !isSpace(src[j]) && src[j] !== '>') j++;
				value = src.slice(vStart, j);
			}
		}
		if (!seen.has(attrName)) {
			seen.add(attrName); // first occurrence wins, as in HTML
			attrs.push([attrName, decodeEntities(value)]);
		}
	}
}

/** Index just past the end of a dropped element that was opened right before `from`. */
function skipElement(src: string, name: string, from: number): number {
	const re = new RegExp(`<(/?)${name}(?=[\\s/>])`, 'gi');
	re.lastIndex = from;
	const nested = NESTED_DROP.has(name);
	let depth = 1;
	let m: RegExpExecArray | null;
	while ((m = re.exec(src))) {
		if (m[1]) depth--;
		else if (nested) depth++;
		if (depth === 0) {
			const gt = src.indexOf('>', m.index);
			return gt === -1 ? src.length : gt + 1;
		}
	}
	return src.length; // never closed: drop everything after it
}

/** Builds the allowlisted attribute string for a tag, or null when the tag must be dropped. */
function buildAttrs(name: string, attrs: Attr[]): string | null {
	const out: Attr[] = [];

	if (name === 'a') {
		let hasTarget = false;
		let hasRel = false;
		for (const [k, v] of attrs) {
			if (k === 'href') {
				const url = safeUrl(v, true);
				if (url !== null) out.push(['href', url]);
			} else if (k === 'target') {
				if (v.trim().toLowerCase() === '_blank') {
					hasTarget = true;
					out.push(['target', '_blank']);
				}
			} else if (k === 'rel') {
				hasRel = true;
				out.push(['rel', FORCED_REL]);
			}
		}
		if (hasTarget && !hasRel) out.push(['rel', FORCED_REL]);
	} else if (name === 'img') {
		let hasSrc = false;
		for (const [k, v] of attrs) {
			if (k === 'src') {
				const url = safeUrl(v, false);
				if (url !== null) {
					hasSrc = true;
					out.push(['src', url]);
				}
			} else if (k === 'alt' || k === 'title') {
				out.push([k, v]);
			} else if (k === 'width' || k === 'height') {
				if (/^\d{1,5}$/.test(v)) out.push([k, v]);
			}
		}
		if (!hasSrc) return null;
	} else if (name === 'ol') {
		for (const [k, v] of attrs) {
			if (k === 'start' && /^-?\d{1,9}$/.test(v)) out.push([k, v]);
			else if (k === 'type' && /^[1aAiI]$/.test(v)) out.push([k, v]);
		}
	} else if (name === 'code') {
		for (const [k, v] of attrs) {
			if (k === 'class' && /^language-[\w-]+$/.test(v)) out.push([k, v]);
		}
	} else if (ALIGNABLE_TAGS.has(name)) {
		// The only style the editor emits is TextAlign's `text-align: <keyword>`. The declaration
		// is rebuilt from the matched keyword; the input style string is never passed through.
		for (const [k, v] of attrs) {
			if (k !== 'style') continue;
			const m = /(?:^|;)\s*text-align\s*:\s*(left|center|right|justify)\s*(?:;|$)/i.exec(v);
			if (m) out.push(['style', `text-align: ${m[1].toLowerCase()}`]);
		}
	}

	return out.map(([k, v]) => ` ${k}="${escapeAttr(v)}"`).join('');
}

export function sanitizeHtml(input: string | null | undefined): string {
	const src = String(input ?? '').replace(/\u0000/g, '');
	const n = src.length;
	const stack: string[] = [];
	let out = '';
	let i = 0;

	while (i < n) {
		const lt = src.indexOf('<', i);
		if (lt === -1) {
			out += escapeText(decodeEntities(src.slice(i)));
			break;
		}
		if (lt > i) out += escapeText(decodeEntities(src.slice(i, lt)));
		i = lt;

		if (src.startsWith('<!--', i)) {
			const end = src.indexOf('-->', i + 4);
			i = end === -1 ? n : end + 3;
			continue;
		}
		const next = src[i + 1] ?? '';
		if (next === '!' || next === '?') {
			// doctype / CDATA / processing instruction: dropped
			const end = src.indexOf('>', i + 2);
			i = end === -1 ? n : end + 1;
			continue;
		}

		const isEnd = next === '/';
		const nameStart = i + (isEnd ? 2 : 1);
		if (!/[a-zA-Z]/.test(src[nameStart] ?? '')) {
			if (isEnd) {
				const end = src.indexOf('>', i + 2);
				i = end === -1 ? n : end + 1;
			} else {
				out += '&lt;'; // a literal '<' in text
				i++;
			}
			continue;
		}

		const tag = readTag(src, nameStart);
		if (!tag) break; // unterminated tag: drop the rest
		i = tag.end;
		const name = tag.name;

		if (isEnd) {
			if (ALLOWED_TAGS.has(name) && !VOID_TAGS.has(name) && stack.includes(name)) {
				let open: string | undefined;
				while ((open = stack.pop()) !== undefined) {
					out += `</${open}>`;
					if (open === name) break;
				}
			}
			continue;
		}

		if (name === 'plaintext') break;
		if (RAW_TEXT_DROP.has(name) || NESTED_DROP.has(name)) {
			const foreign = name === 'svg' || name === 'math';
			if (!(foreign && tag.selfClosing)) i = skipElement(src, name, i);
			continue;
		}
		if (!ALLOWED_TAGS.has(name)) continue; // unknown tag dropped, its text is kept

		const attrs = buildAttrs(name, tag.attrs);
		if (attrs === null) continue;
		out += `<${name}${attrs}>`;
		if (!VOID_TAGS.has(name)) stack.push(name);
	}

	let open: string | undefined;
	while ((open = stack.pop()) !== undefined) out += `</${open}>`;
	return out;
}
