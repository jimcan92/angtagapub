import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sanitizeHtml } from '../src/lib/server/sanitize-html.ts';

/** No executable markup may survive, whatever else the output looks like. */
function assertInert(out: string) {
	assert.ok(!/<\s*(script|style|iframe|object|embed|svg|math|form)/i.test(out), out);
	// Any tag carrying an event handler or style other than the rebuilt text-align.
	assert.ok(!/<[^>]*\son[a-z]+\s*=/i.test(out), out);
	assert.ok(!/<[^>]*\sstyle="(?!text-align: (left|center|right|justify)")/i.test(out), out);
	assert.ok(!/<[^>]*(href|src)="\s*(javascript|data|vbscript):/i.test(out), out);
}

test('normal editor output round-trips unchanged', () => {
	const html =
		'<h2 style="text-align: center">Title &amp; more</h2>' +
		'<p>Hello <strong>bold</strong> <em>it</em> <u>u</u> <s>s</s> <code>x &lt; y &gt; z</code> ' +
		'<a target="_blank" rel="noopener noreferrer nofollow" href="https://example.com/?a=1&amp;b=2">link</a>' +
		'<br>next "quoted" it\'s&nbsp;fine</p>' +
		'<h3>Sub</h3><h4>Sub sub</h4>' +
		'<blockquote><p>quote</p></blockquote>' +
		'<ul><li><p>a</p></li><li><p>b</p></li></ul>' +
		'<ol start="3"><li><p>c</p></li></ol>' +
		'<hr>' +
		'<img src="/uploads/2026/05/3f0c.png" alt="">' +
		'<img src="https://cdn.example.com/a.jpg" alt="A &quot;photo&quot;" title="t" width="640" height="480">' +
		'<pre><code class="language-js">const a = 1 &amp;&amp; 2;\n</code></pre>' +
		'<p style="text-align: right">Mail <a href="mailto:pub@example.com">us</a> or <a href="/p/about">read</a></p>' +
		'<p></p>';
	assert.equal(sanitizeHtml(html), html);
	assert.equal(sanitizeHtml(sanitizeHtml(html)), html);
});

test('empty and missing input', () => {
	assert.equal(sanitizeHtml(''), '');
	assert.equal(sanitizeHtml(null), '');
	assert.equal(sanitizeHtml(undefined), '');
	assert.equal(sanitizeHtml('plain text'), 'plain text');
});

test('script elements are dropped with their content', () => {
	assert.equal(sanitizeHtml('<p>a</p><script>alert(1)</script><p>b</p>'), '<p>a</p><p>b</p>');
	assert.equal(sanitizeHtml('<SCRIPT SRC=//evil.example/x.js></SCRIPT>ok'), 'ok');
	assert.equal(sanitizeHtml('<script>alert("</p>")</script >x'), 'x');
	assert.equal(sanitizeHtml('<p>a</p><script>alert(1)'), '<p>a</p>');
	assert.equal(sanitizeHtml('<scr<script>x</script>ipt>alert(1)</script>'), 'xipt&gt;alert(1)');
	assertInert(sanitizeHtml('<scr<script>x</script>ipt>alert(1)</script>'));
});

test('style, iframe, object, embed, form, comments are dropped', () => {
	assert.equal(sanitizeHtml('<style>p{background:url(javascript:1)}</style><p>x</p>'), '<p>x</p>');
	assert.equal(sanitizeHtml('<iframe src="https://evil.example"></iframe>x'), 'x');
	assert.equal(sanitizeHtml('<object data="x"><param name="a">inner</object>x'), 'x');
	assert.equal(sanitizeHtml('a<embed src="x.swf">b'), 'ab');
	assert.equal(
		sanitizeHtml('<form action="/x"><input name="a"><button>Go</button></form>after'),
		'after'
	);
	assert.equal(sanitizeHtml('a<!-- <script>alert(1)</script> -->b'), 'ab');
	assert.equal(sanitizeHtml('a<!-- never closed <p>b</p>'), 'a');
	assert.equal(sanitizeHtml('<!DOCTYPE html><?xml version="1.0"?><p>x</p>'), '<p>x</p>');
	assert.equal(sanitizeHtml('<![CDATA[<script>alert(1)</script>]]>'), 'alert(1)]]&gt;');
});

test('event handlers are removed', () => {
	assert.equal(sanitizeHtml('<img src="/x.png" onerror="alert(1)">'), '<img src="/x.png">');
	assert.equal(sanitizeHtml('<img src=x onerror=alert(1)>'), '');
	assert.equal(sanitizeHtml('<img/src="/x.png"/onerror=alert(1)>'), '<img src="/x.png">');
	assert.equal(sanitizeHtml('<p onclick="alert(1)" ONMOUSEOVER=alert(2)>x</p>'), '<p>x</p>');
	assert.equal(
		sanitizeHtml('<a href="https://a.example" onclick="alert(1)">x</a>'),
		'<a href="https://a.example">x</a>'
	);
});

test('javascript: and other script-capable URLs are removed', () => {
	const bad = [
		'javascript:alert(1)',
		'JaVa\tScRiPt:alert(1)',
		'java\nscript:alert(1)',
		' \u0001javascript:alert(1)',
		'&#106;avascript:alert(1)',
		'&#106avascript:alert(1)',
		'&#x6A;avascript:alert(1)',
		'&#0000106avascript:alert(1)',
		'javascript&colon;alert(1)',
		'java&Tab;script:alert(1)',
		'java&NewLine;script:alert(1)',
		'vbscript:msgbox(1)',
		'data:text/html,<script>alert(1)</script>',
		'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
		'//evil.example/x',
		'/\\evil.example/x',
		'/\t/evil.example/x',
		'\\\\evil.example/x',
		'relative/path',
		'#anchor',
		''
	];
	for (const url of bad) {
		const out = sanitizeHtml(`<a href="${url}">x</a>`);
		assert.equal(out, '<a>x</a>', `href ${JSON.stringify(url)}`);
		assert.equal(sanitizeHtml(`<img src="${url}" alt="a">`), '', `src ${JSON.stringify(url)}`);
	}
	assert.equal(sanitizeHtml("<a href='javascript:alert(1)'>x</a>"), '<a>x</a>');
	assert.equal(sanitizeHtml('<a href=javascript:alert(1)>x</a>'), '<a>x</a>');
});

test('allowed URL schemes are kept and normalised', () => {
	assert.equal(
		sanitizeHtml('<a href=" HTTPS://Example.com/a b ">x</a>'),
		'<a href="HTTPS://Example.com/a b">x</a>'
	);
	assert.equal(sanitizeHtml('<a href="http://a.example">x</a>'), '<a href="http://a.example">x</a>');
	assert.equal(
		sanitizeHtml('<a href="mailto:a@b.example">x</a>'),
		'<a href="mailto:a@b.example">x</a>'
	);
	assert.equal(sanitizeHtml('<a href="/p/about">x</a>'), '<a href="/p/about">x</a>');
	// mailto is a link scheme only
	assert.equal(sanitizeHtml('<img src="mailto:a@b.example">'), '');
	assert.equal(sanitizeHtml('<img src="data:image/png;base64,AAAA">'), '');
});

test('links with target get the forced rel', () => {
	assert.equal(
		sanitizeHtml('<a href="https://a.example" target="_blank">x</a>'),
		'<a href="https://a.example" target="_blank" rel="noopener noreferrer nofollow">x</a>'
	);
	assert.equal(
		sanitizeHtml('<a href="https://a.example" target="_blank" rel="opener">x</a>'),
		'<a href="https://a.example" target="_blank" rel="noopener noreferrer nofollow">x</a>'
	);
	assert.equal(
		sanitizeHtml('<a href="https://a.example" target="evil_frame">x</a>'),
		'<a href="https://a.example">x</a>'
	);
});

test('svg and math are dropped with their content', () => {
	assert.equal(sanitizeHtml('<svg onload="alert(1)"><circle r="1"/></svg>x'), 'x');
	assert.equal(sanitizeHtml('<svg/onload=alert(1)>x'), ''); // never closed: rest is dropped
	assert.equal(sanitizeHtml('<svg/>x'), 'x');
	assert.equal(sanitizeHtml('<svg><svg><script>alert(1)</script></svg></svg>x'), 'x');
	assert.equal(sanitizeHtml('<svg><a xlink:href="javascript:alert(1)"><text>x</text></a>'), '');
	assert.equal(
		sanitizeHtml('<math><mtext><style><img src=x onerror=alert(1)></style></mtext></math>x'),
		'x'
	);
	assertInert(sanitizeHtml('<svg><style><img src=x onerror=alert(1)></style></svg><p>x</p>'));
});

test('style attributes are dropped except a rebuilt text-align', () => {
	assert.equal(
		sanitizeHtml('<p style="background:url(javascript:alert(1));position:fixed">x</p>'),
		'<p>x</p>'
	);
	assert.equal(
		sanitizeHtml('<p style="color:red; TEXT-ALIGN : Center ; position:fixed">x</p>'),
		'<p style="text-align: center">x</p>'
	);
	assert.equal(sanitizeHtml('<p style="text-align: expression(alert(1))">x</p>'), '<p>x</p>');
	assert.equal(sanitizeHtml('<strong style="text-align: center">x</strong>'), '<strong>x</strong>');
	assert.equal(sanitizeHtml('<li style="text-align: center">x</li>'), '<li>x</li>');
	assert.equal(sanitizeHtml('<p class="x" id="y" data-z="1" dir="rtl">x</p>'), '<p>x</p>');
});

test('unknown tags are dropped but their text is kept', () => {
	assert.equal(
		sanitizeHtml('<div class="x"><span>a</span> <font color=red>b</font></div>'),
		'a b'
	);
	assert.equal(sanitizeHtml('<table><tr><td>cell</td></tr></table>'), 'cell');
	assert.equal(sanitizeHtml('<base href="https://evil.example/"><p>x</p>'), '<p>x</p>');
	assert.equal(sanitizeHtml('<meta http-equiv="refresh" content="0;url=//evil"><p>x</p>'), '<p>x</p>');
	assert.equal(sanitizeHtml('<link rel="stylesheet" href="//evil"><p>x</p>'), '<p>x</p>');
});

test('nested, misnested and unclosed tags are balanced', () => {
	assert.equal(sanitizeHtml('<p><strong>bold'), '<p><strong>bold</strong></p>');
	assert.equal(sanitizeHtml('<b><i>x</b></i>y'), '<b><i>x</i></b>y');
	assert.equal(sanitizeHtml('x</p></strong></div>y'), 'xy');
	assert.equal(
		sanitizeHtml('<ul><li>a<ul><li>b</ul>'),
		'<ul><li>a<ul><li>b</li></ul></li></ul>'
	);
	assert.equal(sanitizeHtml('<blockquote><p>a</blockquote>b'), '<blockquote><p>a</p></blockquote>b');
	assert.equal(sanitizeHtml('a<br/>b</br>c<hr />'), 'a<br>bc<hr>');
	// a tag that never closes is dropped with the rest of the input
	assert.equal(sanitizeHtml('<p>a</p><img src="/x.png" alt="'), '<p>a</p>');
	assert.equal(sanitizeHtml('<p>a</p><a href="https://a.example"'), '<p>a</p>');
});

test('attribute quote breakouts stay inside the attribute', () => {
	assert.equal(
		sanitizeHtml(`<img src="/x.png" alt='"><script>alert(1)</script>'>`),
		'<img src="/x.png" alt="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;">'
	);
	assert.equal(
		sanitizeHtml(`<a href='https://a.example/" onmouseover="alert(1)'>x</a>`),
		'<a href="https://a.example/&quot; onmouseover=&quot;alert(1)">x</a>'
	);
	assert.equal(
		sanitizeHtml('<img src="/x.png" title="&quot; onerror=&quot;alert(1)">'),
		'<img src="/x.png" title="&quot; onerror=&quot;alert(1)">'
	);
	assert.equal(
		sanitizeHtml('<img src="/x.png" alt="a" alt="b" src="javascript:alert(1)">'),
		'<img src="/x.png" alt="a">'
	);
	assert.equal(sanitizeHtml('<p title="</p><script>alert(1)</script>">x</p>'), '<p>x</p>');
	assert.equal(sanitizeHtml('<img src="/x.png" width="1 onerror=alert(1)">'), '<img src="/x.png">');
	assert.equal(sanitizeHtml('<code class="language-js onx">a</code>'), '<code>a</code>');
});

test('text is escaped, including encoded markup', () => {
	assert.equal(sanitizeHtml('1 < 2 && 3 > 2'), '1 &lt; 2 &amp;&amp; 3 &gt; 2');
	assert.equal(
		sanitizeHtml('&lt;script&gt;alert(1)&lt;/script&gt;'),
		'&lt;script&gt;alert(1)&lt;/script&gt;'
	);
	assert.equal(sanitizeHtml('&#60;img src=x onerror=alert(1)&#62;'), '&lt;img src=x onerror=alert(1)&gt;');
	assert.equal(sanitizeHtml('&unknown; &mdash; &copy;'), '&amp;unknown; \u2014 \u00a9');
	assert.equal(sanitizeHtml('a\u0000b<scr\u0000ipt>alert(1)</script>c'), 'abc');
});

test('hostile samples never yield executable markup', () => {
	const samples = [
		'<img src=x onerror=alert(1)//',
		'<<script>alert(1)//<</script>',
		'<p><svg><p><style><img src=x onerror=alert(1)>',
		'<a href="jav&#x0A;ascript:alert(1)">x</a>',
		'<a href="&#x1;javascript:alert(1)">x</a>',
		'<img src="/x.png"onerror="alert(1)">',
		'<img src=`/x.png` onerror=alert(1)>',
		'<p style=x:expression(alert(1))>x',
		'<noscript><p title="</noscript><img src=x onerror=alert(1)>">',
		'<textarea></textarea><script>alert(1)</script>',
		'<title><img src=x onerror=alert(1)></title>',
		'<template><script>alert(1)</script></template>',
		'<iframe srcdoc="<script>alert(1)</script>">',
		'<input autofocus onfocus=alert(1)>',
		'<details open ontoggle=alert(1)>x</details>',
		'<a href="https://a.example"><script>alert(1)</script></a>',
		'<plaintext><script>alert(1)</script>'
	];
	for (const s of samples) {
		const out = sanitizeHtml(s);
		assertInert(out);
		assert.equal(sanitizeHtml(out), out, `not idempotent for ${s}`);
	}
});
