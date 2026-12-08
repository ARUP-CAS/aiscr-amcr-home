<script lang="ts">
  import { m } from '$lib/paraglide/messages.js';
  import { base } from '$app/paths';
  import { onMount } from 'svelte';
  import DOMPurify from 'dompurify';
  import { fetchQuickInfo, type FeedItem } from '$lib/feed';
  
  interface NewsItem {
    slug: string;
    title: string;
    date: string;
  }

  // Props
  let { 
    isClosed = $bindable(false), 
    isScrolled = $bindable(false),
    latestNews
  }: { 
    isClosed?: boolean; 
    isScrolled?: boolean;
    latestNews?: NewsItem;
  } = $props();
  
  let currentLocale = $state('cs');
  let headerHeight = $state(120);
  
  const STORAGE_KEY = 'amcr_dismissed_news';
  const QUICKINFO_STORAGE_KEY = 'amcr_dismissed_quickinfo';

  // Quick-info ze sdíleného feedu aiscr-news (krátké upozornění, např. výpadek).
  // Načítá se jen v prohlížeči, takže se zobrazí i stáhne bez buildu webu,
  // a má přednost před poslední aktualitou.
  let quickInfo = $state<FeedItem | null>(null);
  const quickInfoText = $derived.by(() => {
    if (!quickInfo) return '';
    const doc = new DOMParser().parseFromString(DOMPurify.sanitize(quickInfo.html), 'text/html');
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  });
  const bannerKey = $derived(quickInfo ? `quickinfo:${quickInfo.slug}` : latestNews ? `news:${latestNews.slug}` : '');

  function isDismissed(): boolean {
    if (quickInfo) return localStorage.getItem(QUICKINFO_STORAGE_KEY) === quickInfo.slug;
    if (latestNews) return localStorage.getItem(STORAGE_KEY) === latestNews.slug;
    return false;
  }
  
  onMount(() => {
    const pathWithoutBase = window.location.pathname.replace(new RegExp(`^${base}`), '');
    currentLocale = pathWithoutBase.startsWith('/en') ? 'en' : 'cs';

    fetchQuickInfo(fetch, currentLocale).then((items) => {
      quickInfo = items[0] ?? null;
    });
  });

  // Zkontroluj localStorage, jestli byl zobrazený obsah banneru již zavřen
  // (při načtení quick-info nebo živé aktuality se obsah může změnit).
  $effect(() => {
    if (bannerKey) isClosed = isDismissed();
  });
  
  function handleClose() {
    isClosed = true;
    // Ulož ID zavřeného obsahu do localStorage
    if (quickInfo) {
      localStorage.setItem(QUICKINFO_STORAGE_KEY, quickInfo.slug);
    } else if (latestNews) {
      localStorage.setItem(STORAGE_KEY, latestNews.slug);
    }
  }
  
  // Sledování scrollování pro dynamickou výšku headeru
  $effect(() => {
    let ticking = false;
    
    const updateHeaderHeight = () => {
      const isMobile = window.innerWidth < 1024;
      const scrolled = window.scrollY > 50;
      
      if (isMobile) {
        headerHeight = scrolled ? 60 : 80;
      } else {
        headerHeight = scrolled ? 60 : 120;
      }
      
      isScrolled = scrolled;
    };
    
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          updateHeaderHeight();
          ticking = false;
        });
        ticking = true;
      }
    };
    
    const handleResize = () => {
      updateHeaderHeight();
    };
    
    // Check initial state
    if (typeof window !== 'undefined') {
      updateHeaderHeight();
    }
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  });
  
  function getLocalePath(): string {
    return currentLocale === 'en' ? `${base}/en` : base;
  }
</script>

{#if !isClosed && (quickInfo || latestNews)}
  <div class="news-banner bg-gray-100 border-b border-gray-300" style="top: {headerHeight}px;" role={quickInfo ? 'status' : undefined}>
    <div class="max-w-content px-4 sm:px-6 lg:px-8 py-3">
      <div class="flex items-center justify-between gap-4">
        {#if quickInfo}
          <div class="flex items-center gap-3 flex-1 min-w-0">
            <span class="flex-shrink-0 bg-primary text-white px-3 py-1 text-xs font-bold uppercase" style="font-family: 'Roboto', sans-serif;">
              {quickInfo.badge ?? (currentLocale === 'cs' ? 'Upozornění' : 'Notice')}
            </span>
            <p class="text-sm text-gray-800 min-w-0" style="font-family: 'Roboto', sans-serif;">
              <strong style="font-weight: 500;">{quickInfo.title}</strong>{#if quickInfoText}<span> – {quickInfoText}</span>{/if}
            </p>
          </div>
        {:else if latestNews}
          <div class="flex items-center gap-3 flex-1 min-w-0">
            <span class="flex-shrink-0 bg-primary text-white px-3 py-1 text-xs font-bold uppercase" style="font-family: 'Roboto', sans-serif;">
              {currentLocale === 'cs' ? 'Nové' : 'New'}
            </span>
            <a 
              href="{getLocalePath()}/aktuality/{latestNews.slug}"
              class="text-sm text-gray-800 hover:text-primary transition-colors truncate"
              style="font-family: 'Roboto', sans-serif; font-weight: 500;"
            >
              {latestNews.title}
            </a>
          </div>
        {/if}
        <button 
          onclick={handleClose}
          class="flex-shrink-0 text-gray-600 hover:text-gray-800 transition-colors p-1"
          aria-label={currentLocale === 'cs' ? 'Zavřít' : 'Close'}
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .news-banner {
    position: fixed;
    left: 0;
    right: 0;
    z-index: 35;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    transition: top 0.3s ease-in-out;
  }
</style>

