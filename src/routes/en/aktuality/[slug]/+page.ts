import { fetchNewsSlugs } from '$lib/feed';
import type { EntryGenerator } from './$types';

// Tato routa se nikdy nevykreslí: paraglide reroute (src/hooks.ts) posílá
// /en/aktuality/<slug>/ na src/routes/aktuality/[slug]. Slouží jen k tomu,
// aby prerender vygeneroval anglické detaily všech aktualit z newsfeedu —
// crawler by jinak našel jen ty, na které vedou odkazy z první stránky
// seznamu na /en/. Aktuality publikované po buildu obslouží SPA fallback.
// Build kvůli tomu vypíše varování „not found while crawling“ pro
// /en/aktuality/[slug] — je neškodné, stránky se vygenerují (49 EN detailů).
export const entries: EntryGenerator = async () => {
	const slugs = await fetchNewsSlugs(fetch);
	return slugs.map((slug) => ({ slug }));
};
