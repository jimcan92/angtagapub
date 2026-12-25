// Page counts for the CTU apps, without personal data. The same file is in every app: change it in
// all of them together.
//
// It loads the campus analytics script itself, so nothing is sent if this file fails to load. Before
// a page view leaves the browser:
// - the search part of the address and the # part are dropped (searches, reset links, return links);
// - parts of the path that are not plain words become ":id" (record IDs, ID numbers, tokens), and so
//   does whatever follows a word in TOKEN_AFTER;
// - the page title is left out, because it often holds a person's name.
// Public pages listed in PUBLIC keep their title and path, to show which article or event is read.
(() => {
	const SOURCE = 'https://analytics.ctu-moalboal.online/script.js';
	const PUBLIC = {
		'ctu-moalboal.online': /^\/((announcements|offices|charter)(\/[^/]+)?\/?)?$/,
		'angtagapub.ctu-moalboal.online':
			/^\/(?!(admin|search|login|auth|auth-callback|pending|logout|api)(\/|$))[^/]*(\/[^/]+)?\/?$/,
		'events.ctu-moalboal.online': /^\/(e\/[^/]+\/?)?$/,
		'coe.ctu-moalboal.online': /^\/((?!admin|hall)[a-z-]+\/?)?$/
	};
	const TOKEN_AFTER = /^(verify|invite|survey|csm|t|q|token)$/;
	const NOT_TOKENS = /^(responses|services)$/;
	const WORD = /^[a-z]+(-[a-z]+)*$/;

	const cleanPath = (host, path) => {
		if (PUBLIC[host]?.test(path)) return path;
		const parts = path.split('/');
		const isWord = (part, i) =>
			WORD.test(part) &&
			part.length <= 30 &&
			(!TOKEN_AFTER.test(parts[i - 1] ?? '') || NOT_TOKENS.test(part));
		return parts.map((part, i) => (part === '' || isWord(part, i) ? part : ':id')).join('/');
	};
	const cleanUrl = (value) => {
		if (!value) return '';
		try {
			const url = new URL(value, location.href);
			if (url.hostname === location.hostname || url.hostname.endsWith('ctu-moalboal.online'))
				return url.origin + cleanPath(url.hostname, url.pathname);
			return url.origin + '/';
		} catch {
			return '';
		}
	};

	window.ctuCleanAnalytics = (type, payload) => {
		const clean = { ...payload, url: cleanUrl(payload.url), referrer: cleanUrl(payload.referrer) };
		const page = new URL(clean.url || '/', location.href);
		if (!PUBLIC[page.hostname]?.test(page.pathname)) delete clean.title;
		return clean;
	};

	const self = document.currentScript;
	const script = document.createElement('script');
	script.src = SOURCE;
	script.defer = true;
	if (self.nonce) script.nonce = self.nonce;
	script.dataset.websiteId = self.dataset.websiteId;
	script.dataset.beforeSend = 'ctuCleanAnalytics';
	script.dataset.excludeSearch = 'true';
	script.dataset.excludeHash = 'true';
	document.head.append(script);
})();
