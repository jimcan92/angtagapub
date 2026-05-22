export function slugify(input: string): string {
	return input
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 96);
}

export function uniqueSlug(base: string, existing: Iterable<string>): string {
	const taken = new Set(existing);
	const root = base || 'untitled';
	if (!taken.has(root)) return root;
	let n = 2;
	while (taken.has(`${root}-${n}`)) n++;
	return `${root}-${n}`;
}
