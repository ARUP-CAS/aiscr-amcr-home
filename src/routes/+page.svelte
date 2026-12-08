<script lang="ts">
  import type { PageData } from './$types';
  import Header from '$lib/components/Header.svelte';
  import NewsBanner from '$lib/components/NewsBanner.svelte';
  import Hero from '$lib/components/Hero.svelte';
  import Features from '$lib/components/Features.svelte';
  import QuickApps from '$lib/components/QuickApps.svelte';
  import Tools from '$lib/components/Tools.svelte';
  import AdditionalServices from '$lib/components/AdditionalServices.svelte';
  import News from '$lib/components/News.svelte';
  import FAQ from '$lib/components/FAQ.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { page } from '$app/state';
  import { fetchNews, localeFromPathname, type FeedItem } from '$lib/feed';
  
  let { data }: { data: PageData } = $props();

  // Prerenderovaný seznam se v prohlížeči obnoví z živého feedu,
  // takže nové aktuality se objeví bez rebuildu webu.
  const feedLocale = $derived(localeFromPathname(page.url.pathname));
  let liveNews = $state<Record<string, FeedItem[]>>({});
  const news = $derived(liveNews[feedLocale] ?? data.news);

  $effect(() => {
    const locale = feedLocale;
    fetchNews(fetch, locale).then((items) => {
      if (items.length > 0) liveNews[locale] = items;
    });
  });
  let isBannerClosed = $state(false);
  let isScrolled = $state(false);
  
  // Získej poslední aktualitu pro banner
  const latestNews = $derived(news.length > 0 ? {
    slug: news[0].slug,
    title: news[0].title,
    date: news[0].date
  } : undefined);
</script>

<svelte:head>
	<title>AMČR - Archeologická mapa České republiky</title>
</svelte:head>

<div class="min-h-screen flex flex-col">
  <Header />
  <NewsBanner bind:isClosed={isBannerClosed} bind:isScrolled {latestNews} />
  
  <main class="flex-1">
    <Hero {isBannerClosed} {isScrolled} />
    <Features />
    <QuickApps />
    <Tools />
    <AdditionalServices />
    <News {news} />
    <FAQ />
  </main>
  
  <Footer />
</div>
