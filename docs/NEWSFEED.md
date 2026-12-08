# Napojení na sdílený newsfeed (aiscr-news)

Aktuality a quick-info tohoto webu se berou ze sdíleného newsfeedu
[ARUP-CAS/aiscr-news](https://github.com/ARUP-CAS/aiscr-news). Aktualita se napíše
jednou (Markdown + metadata), GitHub Action ji publikuje jako JSON feed na
GitHub Pages a weby AIS CR si ho stahují za běhu — **nová aktualita ani
quick-info nepotřebují build a nasazení webu**.

Stejný mechanismus používá web AIS CR
([aiscr-home](https://github.com/ARUP-CAS/aiscr-home), `docs/NEWSFEED.md`).

## Odkud se data berou

```
https://arup-cas.github.io/aiscr-news/feed/amcr-info/<jazyk>.json          # celý feed
https://arup-cas.github.io/aiscr-news/feed/amcr-info/<jazyk>/<slug>.json   # jedna aktualita
```

Klient feedu je v `src/lib/feed.ts` (konstanta `FEED_BASE`, web `amcr-info`).
Feed obsahuje dva typy položek: `news` (aktuality) a `quickinfo` (krátká
upozornění do banneru). Obrázky hostuje repo aiscr-news — feed obsahuje
absolutní URL. Tělo aktuality přichází jako sanitizované HTML a vkládá se
přes `{@html}` (v prohlížeči ještě jednou přes DOMPurify).

## Jak přidat aktualitu nebo quick-info

V repu [aiscr-news](https://github.com/ARUP-CAS/aiscr-news) podle jeho README —
do tohoto repozitáře se pro novou aktualitu nesahá. Aby se položka zobrazila na
tomto webu, musí mít v `item.yaml` uvedený web `amcr-info`.

- **Aktualita** (`content/news/`): objeví se v sekci Aktuality na úvodní stránce
  a má vlastní detail `/aktuality/<slug>/`.
- **Quick-info** (`content/quickinfo/`): krátké upozornění (např. výpadek AMČR),
  zobrazí se v pruhu pod hlavičkou. Zobrazuje se, dokud má `published: true`;
  stažení = přepnout na `published: false` (nebo složku smazat).

## Jak web s feedem pracuje

| Místo                              | Soubor                                                  | Chování                                                                                                                                                                                 |
| ---------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Úvodní stránka, sekce Aktuality    | `src/routes/+page.ts` + `+page.svelte`, `News.svelte`   | Prerender s obsahem feedu z doby buildu, v prohlížeči se obnoví živě                                                                                                                    |
| Detail `/aktuality/<slug>/`        | `src/routes/aktuality/[slug]/+page.ts` + `+page.svelte` | Aktuality známé při buildu se prerenderují (`entries()` čte živý feed) a v prohlížeči se obnoví živě. Novější aktuality obslouží SPA fallback `404.html`                                |
| EN detaily `/en/aktuality/<slug>/` | `src/routes/en/aktuality/[slug]/+page.ts`               | Jen `entries()` pro prerender; vykreslí je CS routa přes paraglide reroute (`src/hooks.ts`)                                                                                             |
| Pruh pod hlavičkou                 | `NewsBanner.svelte`                                     | Načítá quick-info **jen v prohlížeči** (nezapéká se do buildu). Je-li aktivní quick-info, má přednost; jinak pruh ukazuje poslední aktualitu. Zavření si prohlížeč pamatuje podle slugu |

URL zůstávají stejné jako u původních in-repo aktualit (`/aktuality/<slug>/`,
`/en/aktuality/<slug>/`) — staré odkazy fungují beze změny.

**Jazyky:** aktualita nebo quick-info bez anglické verze se na `/en/` zobrazí
česky (fallback na češtinu).

## Konfigurace hostingu pro nové aktuality

Web je čistě statický. Aktualita publikovaná **po posledním buildu** nemá
vygenerované HTML — server musí pro neexistující cestu `/aktuality/<slug>/`
podat SPA fallback `build/404.html`, který aktualitu načte z feedu v prohlížeči.

**Apache (amcr-info.aiscr.cz):** funguje automaticky — v buildu je přibalený
`static/.htaccess` s pravidlem:

```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(en/)?aktuality/ /404.html [L]
```

Po nasazení ověř otevřením `/aktuality/neexistujici-slug/` — má naskočit web
s hláškou o nenalezené stránce, ne holá Apache 404. Pokud se `.htaccess`
neprojeví, je na serveru vypnuté `AllowOverride` — pak je potřeba stejné
pravidlo přidat do konfigurace vhostu (nebo povolit `AllowOverride FileInfo`).
Pravidlo počítá s webem v kořeni domény (bez `BASE_PATH`).

Záměrné chování `.htaccess` (dvě různé věci):

- `RewriteRule` platí jen pro `/aktuality/*` a `/en/aktuality/*`: neexistující
  cesta tam vrací fallback se **statusem 200**, aby crawleři indexovali nové
  aktuality (daň: i překlep ve slugu vypadá pro roboty jako živá stránka).
- `ErrorDocument 404` je **globální pro celý web**: jakákoli jiná neexistující
  cesta vrátí stránku webu s poctivým statusem 404 místo výchozí chybové
  stránky Apache.

Nginx (kdyby se hosting měnil):

```nginx
location /aktuality/    { try_files $uri $uri/ /404.html; }
location /en/aktuality/ { try_files $uri $uri/ /404.html; }
```

Bez této konfigurace se nic nerozbije — jen detail nové aktuality vrátí 404,
dokud se web znovu nesestaví a nenasadí (seznam na úvodní stránce i quick-info
fungují vždy).

## Provozní poznámky

- GitHub Pages cachuje feed ~10 minut — tak dlouho může trvat, než se
  publikovaná aktualita nebo quick-info objeví u návštěvníků.
- `pnpm build` potřebuje přístup na `arup-cas.github.io` (prerender čte živý
  feed). Když feed není dostupný nebo vrací chyby, build záměrně selže,
  aby se nezapekly prázdné aktuality. **Smlouva s aiscr-news:** český feed
  (`feed/amcr-info/cs.json`) musí existovat vždy; překladový feed (`en.json`)
  smí chybět — použije se fallback na češtinu.
- CI (`.github/workflows/build.yml`) spouští `pnpm check` a `pnpm build` i pro
  pull requesty, takže změna smlouvy feedu se projeví už před mergem.
- HTML aktualit sanitizuje generátor feedu; v prohlížeči se sanitizuje ještě
  jednou přes DOMPurify (obrana do hloubky), a to u obsahu načteného živě
  z feedu (úprava aktuality po buildu, SPA fallback). Prerenderovaný výstup (první
  načtení stránky — Svelte ho při hydrataci nepřepisuje) spoléhá jen na sanitizaci generátoru —
  zbytkové riziko kompromitovaného feedu v době buildu je vědomě přijaté.
- Quick-info se načítá jen v prohlížeči — návštěvníci bez JavaScriptu ho
  neuvidí. Je to záměr: upozornění se musí dát zveřejnit i stáhnout bez buildu.
