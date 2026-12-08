// Klient sdíleného newsfeedu AIS CR (https://github.com/ARUP-CAS/aiscr-news).
// Feedy jsou publikované na GitHub Pages a weby je stahují za běhu —
// nový článek se objeví bez rebuildu webu (s ~10min cache GitHub Pages).

import { building } from '$app/environment';
import { base } from '$app/paths';

export const FEED_BASE = 'https://arup-cas.github.io/aiscr-news';
const SITE = 'amcr-info';

export function feedUrl(locale: string): string {
	return `${FEED_BASE}/feed/${SITE}/${locale}.json`;
}

export function itemUrl(locale: string, slug: string): string {
	return `${FEED_BASE}/feed/${SITE}/${locale}/${encodeURIComponent(slug)}.json`;
}

export interface FeedAuthor {
	slug: string;
	name: string;
	photo: string;
	role?: string;
}

export interface FeedItem {
	slug: string;
	type: 'news' | 'quickinfo';
	date: string;
	time: string | null;
	badge: string | null;
	title: string;
	excerpt: string;
	/** Absolutní URL úvodního obrázku (hostovaný v repu aiscr-news) */
	image: string | null;
	authors: FeedAuthor[];
	readingTime: string | null;
	/** HTML těla článku (sanitizované už při generování feedu; na klientovi se
	 *  pro jistotu sanitizuje ještě jednou přes DOMPurify — viz detail článku) */
	html: string;
}

type FetchFn = typeof globalThis.fetch;

// Za běhu v prohlížeči se chyby polykají (stránka se obejde bez živých dat),
// při prerenderu (build) ale musí shodit build — jinak by se zapekly prázdné
// aktuality a nikdo by si nevšiml. Jedině 404 zůstává měkká i při buildu (článek
// bez anglického překladu legitimně nemá en/<slug>.json).
async function fetchJson(fetchFn: FetchFn, url: string): Promise<any | null> {
	let res: Response;
	try {
		res = await fetchFn(url);
	} catch (err) {
		if (building) throw new Error(`Nepodařilo se načíst newsfeed při buildu: ${url} (${err})`);
		return null;
	}
	if (!res.ok) {
		if (building && res.status !== 404) {
			throw new Error(`Nepodařilo se načíst newsfeed při buildu: ${url} (HTTP ${res.status})`);
		}
		return null;
	}
	try {
		return await res.json();
	} catch (err) {
		// Poškozená odpověď (např. HTML z proxy místo JSON) se v prohlížeči
		// polyká stejně jako síťová chyba; při buildu shodí build.
		if (building) throw new Error(`Newsfeed není platný JSON: ${url} (${err})`);
		return null;
	}
}

/** Načte položky feedu pro daný jazyk; bez překladu doplní češtinu. */
async function fetchItems(fetchFn: FetchFn, locale: string): Promise<FeedItem[]> {
	const locales = locale === 'cs' ? ['cs'] : [locale, 'cs'];
	const feeds = await Promise.all(locales.map((loc) => fetchJson(fetchFn, feedUrl(loc))));

	// Tvrdě selhat smí jen chybějící český feed — bez něj by se zapekly prázdné
	// aktuality. Chybějící překladový feed (např. en.json) má fallback na češtinu
	// stejně jako jednotlivé články.
	if (building) {
		const missing = feeds.findIndex((f, i) => !f && locales[i] === 'cs');
		if (missing !== -1) {
			throw new Error(`Newsfeed pro prerender neexistuje: ${feedUrl(locales[missing])}`);
		}
	}

	const seen = new Set<string>();
	const items: FeedItem[] = [];
	for (const feed of feeds) {
		for (const item of (feed?.items ?? []) as FeedItem[]) {
			const key = `${item.type}:${item.slug}`;
			if (!seen.has(key)) {
				seen.add(key);
				items.push(item);
			}
		}
	}

	return items.sort((a, b) =>
		`${b.date}T${b.time ?? ''}`.localeCompare(`${a.date}T${a.time ?? ''}`)
	);
}

/**
 * Načte aktuality (type: news) pro daný jazyk, od nejnovějších.
 * Aktuality bez překladu se doplní z české verze (fallback na češtinu).
 */
export async function fetchNews(fetchFn: FetchFn, locale: string): Promise<FeedItem[]> {
	return (await fetchItems(fetchFn, locale)).filter((i) => i.type === 'news');
}

/**
 * Načte quick-info (type: quickinfo) pro daný jazyk, od nejnovějšího.
 * Volá se jen v prohlížeči: quick-info se nezapéká do buildu, aby šlo
 * zveřejnit i stáhnout bez buildu a nasazení webu.
 */
export async function fetchQuickInfo(fetchFn: FetchFn, locale: string): Promise<FeedItem[]> {
	return (await fetchItems(fetchFn, locale)).filter((i) => i.type === 'quickinfo');
}

/** Načte jeden článek podle slugu; bez překladu vrací českou verzi. */
export async function fetchNewsItem(
	fetchFn: FetchFn,
	locale: string,
	slug: string
): Promise<FeedItem | null> {
	const locales = locale === 'cs' ? ['cs'] : [locale, 'cs'];
	const results = await Promise.all(locales.map((loc) => fetchJson(fetchFn, itemUrl(loc, slug))));
	for (const data of results) {
		if (data?.item) return data.item as FeedItem;
	}
	return null;
}

/** Slugy všech článků — pro prerender detailů; při neúspěchu shodí build. */
export async function fetchNewsSlugs(fetchFn: FetchFn): Promise<string[]> {
	const feed = await fetchJson(fetchFn, feedUrl('cs'));
	if (!feed) {
		throw new Error(`Nepodařilo se načíst newsfeed pro prerender: ${feedUrl('cs')}`);
	}
	return (feed.items as FeedItem[]).filter((i) => i.type === 'news').map((i) => i.slug);
}

/** Jazyk podle cesty; cesta může obsahovat base (BASE_PATH), ten se odřízne. */
export function localeFromPathname(pathname: string): string {
	const path = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
	return path === '/en' || path.startsWith('/en/') ? 'en' : 'cs';
}
