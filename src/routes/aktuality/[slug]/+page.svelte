<script lang="ts">
	import type { PageData } from './$types';
	import Header from '$lib/components/Header.svelte';
	import Footer from '$lib/components/Footer.svelte';
	import { m } from '$lib/paraglide/messages.js';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { browser } from '$app/environment';
	import DOMPurify from 'dompurify';
	import { fetchNewsItem, localeFromPathname, FEED_BASE, type FeedItem } from '$lib/feed';

	let { data }: { data: PageData } = $props();

	const currentLocale = $derived(localeFromPathname(page.url.pathname));
	const localePath = $derived(currentLocale === 'en' ? `${base}/en` : base);

	// Prerenderovaný obsah se v prohlížeči obnoví z živého feedu,
	// takže úpravy aktuality se propíší bez rebuildu webu.
	// Živá verze se použije jen pro stejný slug i jazyk (CS a EN sdílejí slug).
	let live = $state<{ locale: string; item: FeedItem } | null>(null);
	const news = $derived(
		live && live.item.slug === data.news.slug && live.locale === currentLocale
			? live.item
			: data.news
	);

	$effect(() => {
		const slug = data.news.slug;
		const locale = currentLocale;
		fetchNewsItem(fetch, locale, slug).then((item) => {
			if (item) live = { locale, item };
		});
	});

	// Sdílený zástupný obrázek feedu (aktualita bez vlastního obrázku) nezobrazujeme.
	const coverImage = $derived(
		news.image && news.image !== `${FEED_BASE}/images/placeholder.webp` ? news.image : null
	);

	// HTML sanitizuje už generátor feedu. DOMPurify na klientovi se uplatní
	// u obsahu načteného živě z feedu (aktualizace článku, SPA fallback);
	// prerenderovaný obsah z buildu Svelte při hydrataci nepřepisuje, ten
	// spoléhá jen na sanitizaci generátoru (viz docs/NEWSFEED.md).
	const safeHtml = $derived(browser ? DOMPurify.sanitize(news.html) : news.html);

	function formatDate(dateString: string) {
		const date = new Date(dateString);
		return date.toLocaleDateString(currentLocale === 'cs' ? 'cs-CZ' : 'en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>{news.title} - {currentLocale === 'en' ? 'AMCR' : 'AMČR'}</title>
	{#if news.excerpt}
		<meta name="description" content={news.excerpt} />
	{/if}
</svelte:head>

<div class="min-h-screen flex flex-col">
	<Header />

	<main class="flex-1" style="margin-top: 120px;">
		<!-- Header -->
		<div class="bg-gray-50 py-16">
			<div class="max-w-content px-4 sm:px-6 lg:px-8">
				<!-- Zpět na aktuality -->
				<a
					href="{localePath}/#aktuality"
					class="inline-flex items-center text-primary hover:underline mb-6"
					style="font-family: 'Roboto', sans-serif; font-size: 16px;"
				>
					<svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M15 19l-7-7 7-7"
						/>
					</svg>
					{m['news.backToNews']()}
				</a>

				<!-- Badge a čas -->
				<div class="flex items-center gap-4 mb-6">
					{#if news.badge}
						<span
							class="bg-primary text-white px-4 py-2"
							style="font-family: 'Roboto', sans-serif; font-size: 14px;"
						>
							{news.badge}
						</span>
					{/if}
					{#if news.time}
						<span class="text-gray-600 flex items-center gap-2" style="font-family: 'Roboto', sans-serif;">
							<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
							</svg>
							{news.time}
						</span>
					{/if}
				</div>

				<!-- Nadpis -->
				<h1
					style="font-family: 'Roboto Slab', serif; font-size: 48px; font-weight: 700; color: var(--color-primary); margin-bottom: 24px; line-height: 1.2;"
				>
					{news.title}
				</h1>

				<!-- Datum -->
				<time
					datetime={news.date}
					class="text-gray-600"
					style="font-family: 'Roboto', sans-serif;"
				>
					{m['news.published']()} {formatDate(news.date)}
				</time>
			</div>
		</div>

		<!-- Obsah aktuality -->
		<div class="bg-white py-16">
			<div class="max-w-content px-4 sm:px-6 lg:px-8">
				{#if coverImage}
					<img
						src={coverImage}
						alt=""
						class="w-full h-auto rounded-lg mb-8"
						style="max-height: 500px; object-fit: cover;"
					/>
				{/if}

				<!-- OBSAH Z FEEDU (sanitizované HTML) -->
				<article class="prose prose-lg max-w-none" style="font-family: 'Roboto', sans-serif;">
					{@html safeHtml}
				</article>
			</div>
		</div>
	</main>

	<Footer />
</div>

<style>
	:global(.prose h1) {
		font-family: 'Roboto Slab', serif;
		font-size: 36px;
		font-weight: 700;
		color: var(--color-primary);
		margin-top: 2rem;
		margin-bottom: 1rem;
	}

	:global(.prose h2) {
		font-family: 'Roboto Slab', serif;
		font-size: 28px;
		font-weight: 700;
		color: var(--color-primary);
		margin-top: 1.5rem;
		margin-bottom: 0.75rem;
	}

	:global(.prose h3) {
		font-family: 'Roboto', sans-serif;
		font-size: 22px;
		font-weight: 700;
		color: #000000;
		margin-top: 1.25rem;
		margin-bottom: 0.5rem;
	}

	:global(.prose p) {
		font-family: 'Roboto', sans-serif;
		font-size: 16px;
		line-height: 1.8;
		color: #333333;
		margin-bottom: 1rem;
	}

	:global(.prose ul, .prose ol) {
		font-family: 'Roboto', sans-serif;
		font-size: 16px;
		line-height: 1.8;
		color: #333333;
		margin-bottom: 1rem;
	}

	:global(.prose li) {
		margin-bottom: 0.5rem;
	}

	:global(.prose strong) {
		font-weight: 700;
		color: #000000;
	}

	:global(.prose a) {
		color: var(--color-primary);
		text-decoration: underline;
	}

	:global(.prose a:hover) {
		color: var(--color-primary-dark);
	}
</style>

