// Minimal markdown renderer for v1 — supports headings, paragraphs, bold/italic,
// links, lists, blockquotes, inline code, and code blocks. Output is escaped.
// Replace with a real parser (marked / unified) when content needs grow.

function escapeHtml(s: string): string {
	return s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function inline(s: string): string {
	let out = escapeHtml(s);
	out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
	out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
	out = out.replace(/(^|\s)\*([^*]+)\*/g, '$1<em>$2</em>');
	out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>');
	return out;
}

export function renderMarkdown(md: string): string {
	const lines = md.replace(/\r\n/g, '\n').split('\n');
	const html: string[] = [];
	let i = 0;
	while (i < lines.length) {
		const line = lines[i];
		if (!line.trim()) {
			i++;
			continue;
		}
		// fenced code
		if (line.startsWith('```')) {
			const buf: string[] = [];
			i++;
			while (i < lines.length && !lines[i].startsWith('```')) {
				buf.push(lines[i]);
				i++;
			}
			i++;
			html.push(`<pre><code>${escapeHtml(buf.join('\n'))}</code></pre>`);
			continue;
		}
		// headings
		const h = line.match(/^(#{1,6})\s+(.*)$/);
		if (h) {
			const level = h[1].length;
			html.push(`<h${level}>${inline(h[2])}</h${level}>`);
			i++;
			continue;
		}
		// blockquote
		if (line.startsWith('>')) {
			const buf: string[] = [];
			while (i < lines.length && lines[i].startsWith('>')) {
				buf.push(lines[i].replace(/^>\s?/, ''));
				i++;
			}
			html.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`);
			continue;
		}
		// unordered list
		if (/^[-*]\s+/.test(line)) {
			const buf: string[] = [];
			while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
				buf.push(`<li>${inline(lines[i].replace(/^[-*]\s+/, ''))}</li>`);
				i++;
			}
			html.push(`<ul>${buf.join('')}</ul>`);
			continue;
		}
		// paragraph (collect until blank line)
		const buf: string[] = [];
		while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|>|\*\s|-\s|```)/.test(lines[i])) {
			buf.push(lines[i]);
			i++;
		}
		html.push(`<p>${inline(buf.join(' '))}</p>`);
	}
	return html.join('\n');
}
