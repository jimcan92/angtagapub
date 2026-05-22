import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	server: {
		host: '127.0.0.1',
		port: 5107,
		allowedHosts: ['dev-angtagapub.ctu-moalboal.online']
	},
	ssr: {
		noExternal: ['@better-auth/core', 'better-call']
	}
});
