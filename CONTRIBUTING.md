# Návod pro správu obsahu - AMČR web

Tento návod popisuje, jak spravovat obsah webu, aktualizovat překlady a deployovat web.

## Obsah

1. [Aktuality a quick-info](#aktuality-a-quick-info)
2. [Správa sekcí ke stažení](#správa-sekcí-ke-stažení)
3. [Internacionalizace (překlady)](#internacionalizace-překlady)
4. [Optimalizace obrázků](#optimalizace-obrázků)
5. [Build a deployment](#build-a-deployment)
6. [GitHub Release](#github-release)
7. [Časté problémy a řešení](#časté-problémy-a-řešení)

---

## Aktuality a quick-info

Aktuality (sekce „Aktuality“ na úvodní stránce, detail `/aktuality/<slug>/`)
i quick-info (krátké upozornění v pruhu pod hlavičkou, např. výpadek AMČR) se
**píšou v repozitáři [aiscr-news](https://github.com/ARUP-CAS/aiscr-news)**,
ne zde. Postup je v README aiscr-news; položka musí mít v `item.yaml` uvedený
web `amcr-info`. Po merge do `main` v aiscr-news se na webu objeví do ~10 minut
bez buildu a nasazení webu.

Technické detaily (klient feedu, prerender, SPA fallback, `.htaccess`) jsou
v [docs/NEWSFEED.md](docs/NEWSFEED.md).

---

## Správa sekcí ke stažení

Sekce "Ke stažení" se spravují přes i18n soubory v `messages/cs.json` a `messages/en.json`.

### Struktura

Ke stažení se dělí na dva kontexty:

| Kontext | Prefix v i18n | Stránka |
|---------|---------------|---------|
| Hlavní ke stažení | `downloadsPage.downloads.*` | `/downloads` |
| AMČR-PAS ke stažení | `amcrPas.downloads.*` | `/amcr-pas` |

### Přidání nového dokumentu

1. Přidej klíče do `messages/cs.json`:

```json
{
  "amcrPas.downloads.cat1.doc8.title": "Název dokumentu",
  "amcrPas.downloads.cat1.doc8.description": "Popis dokumentu",
  "amcrPas.downloads.cat1.doc8.file": "https://url-k-souboru.pdf",
  "amcrPas.downloads.cat1.doc8.type": "file",
  "amcrPas.downloads.cat1.doc8.buttonType": "download"
}
```

2. Přidej překlady do `messages/en.json`

3. Aktualizuj počet dokumentů v `DownloadsSection.svelte` ve funkci `getDocumentsForCategory()`:

```typescript
if (categoryKey === 'cat1') return [
  { key: 'doc1' }, { key: 'doc2' }, ..., { key: 'doc8' }
];
```

### Typy dokumentů

| `type` | `buttonType` | Ikona | Tlačítko |
|--------|-------------|-------|----------|
| `"file"` | `"download"` | FileText | "Stáhnout" |
| `"link"` | `"visit"` | Globe | "Přejít" |
| `"link"` | `"read"` | Globe | "Číst" |
| `"link"` | `"watch"` | Globe | "Sledovat" |

---

## Internacionalizace (překlady)

Překlady jsou v `messages/cs.json` a `messages/en.json`.

### Přidání nového překladu

1. Přidej klíč do obou souborů
2. Použij v komponentě: `{m['klíč']()}`

### HTML v překladech

```json
{
    "about.intro": "AIS CR je <strong>komplexní infrastruktura</strong>..."
}
```

V komponentě: `{@html m['about.intro']()}`

### Dynamické klíče

```svelte
{(m as any)[`section.${item.key}.title`]()}
```

### URL locale handling

- Česká verze: `/` (výchozí)
- Anglická verze: `/en/`

Odkazy v komponentách musí respektovat locale:

```svelte
<script>
    import { getLocale } from '$lib/paraglide/runtime';
    const locale = getLocale();
    const basePath = locale === 'en' ? '/en' : '';
</script>

<a href="{basePath}/amcr-pas">AMČR-PAS</a>
```

---

## Optimalizace obrázků

### Doporučené rozměry

| Typ obrázku | Max rozměry | Formát |
|-------------|-------------|--------|
| Hero pozadí | 2400px šířka | WebP |
| Sekce pozadí | 2600px šířka | WebP |
| Loga | 800px | PNG/WebP |

### Manuální optimalizace (ImageMagick)

```bash
# Resize + WebP konverze
magick obrazek.png -resize "1600x1600>" -quality 85 obrazek.webp
```

---

## Build a deployment

### Příkazy

```bash
pnpm dev            # Dev server (http://localhost:5173)
pnpm build          # Production build (output do build/)
pnpm preview        # Preview buildu (http://localhost:4173)
pnpm check          # TypeScript kontrola
pnpm format         # Prettier formátování
pnpm lint           # ESLint
```

### Automatický deployment (GitHub Actions)

1. Push do `main` → automatický build
2. Vytvoření release na GitHubu → automaticky přidá ZIP

### Manuální deployment

```bash
pnpm build
# Web je čistě statický - stačí nakopírovat build/ na server
rsync -av build/ /var/www/amcr-info.aiscr.cz/
```

---

## GitHub Release

1. Commitni a pushni změny do `main`
2. Na GitHubu: **Releases** > **Draft a new release**
3. Vytvoř tag (např. `v1.1.0`), napiš popis, **Publish release**
4. Workflow automaticky stáhne build a přidá ZIP k release

---

## Časté problémy a řešení

### Obrázek se nenačítá (404)

Zkontroluj cestu a formát:
```bash
ls -la static/images/amcr-pas/bg-amcr-pas-hero.webp
# V kódu: /images/amcr-pas/bg-amcr-pas-hero.webp
```

### Aktualita nebo quick-info se nezobrazuje

1. V aiscr-news zkontroluj `item.yaml`: `published: true` a `sites` obsahuje `amcr-info`.
2. Zkontroluj, že položka je ve feedu: https://arup-cas.github.io/aiscr-news/feed/amcr-info/cs.json
3. Počkej ~10 minut (cache GitHub Pages) a obnov stránku.
4. Detail nové aktuality vrací 404 → na serveru se neuplatnil `.htaccess` (viz [docs/NEWSFEED.md](docs/NEWSFEED.md)).

### Překlady nefungují

```bash
grep "hero.title" messages/cs.json messages/en.json
```

Zkontroluj, že klíč existuje v obou souborech a volá se správně: `m['hero.title']()`.

### Build padá na chybějících cestách

Přidej novou cestu do `svelte.config.js` prerender entries:
```javascript
prerender: { entries: [ ..., '/novy/url' ] }
```

---

## Kontakty

Pro dotazy ohledně technické stránky webu:
- **Web:** [https://www.aiscr.cz](https://www.aiscr.cz)
