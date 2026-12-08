import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: [vitePreprocess()],
	kit: {
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			// SPA fallback: aktuality publikované do newsfeedu po posledním buildu
			// nemají vygenerované HTML — hosting pro ně servíruje 404.html,
			// které aktualitu načte z feedu v prohlížeči (viz docs/NEWSFEED.md).
			fallback: '404.html',
			precompress: false,
			strict: true
		}),
		paths: {
			// Pro nasazení do podsložky nastavte base cestu, např.:
			// base: '/amcr' nebo base: process.env.BASE_PATH || ''
			base: process.env.BASE_PATH || '',
			relative: true
		},
		prerender: {
			entries: [
				// Detaily aktualit /aktuality/<slug>/ se generují z newsfeedu — viz
				// entries() v src/routes/aktuality/[slug]/+page.ts; anglické varianty
				// najde crawler z odkazů na /en/.
				'/',
				'/en/',
				'/amcr-pas/',
				'/en/amcr-pas/',
				'/downloads/',
				'/en/downloads/'
			],
			handleMissingId: 'warn',
			handleHttpError: ({ path }) => {
				if (path.startsWith('/files/') || path.startsWith('/images/')) {
					return;
				}
				console.warn(`Prerender warning: ${path}`);
			},
			handleUnseenRoutes: 'warn'
		}
	},
	extensions: ['.svelte']
};

export default config;
