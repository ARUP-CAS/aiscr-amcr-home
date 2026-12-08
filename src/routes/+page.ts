import { fetchNews, localeFromPathname } from '$lib/feed';
import type { PageLoad } from './$types';

// Aktuality ze sdíleného newsfeedu aiscr-news (https://github.com/ARUP-CAS/aiscr-news).
// Při buildu se prerenderuje aktuální stav feedu, v prohlížeči se seznam navíc
// obnovuje za běhu (viz +page.svelte), takže nová aktualita se objeví bez rebuildu.
// Stejná routa obsluhuje i /en/ (paraglide reroute v src/hooks.ts).
export const load: PageLoad = async ({ fetch, url }) => {
	return { news: await fetchNews(fetch, localeFromPathname(url.pathname)) };
};
