import type { PublicSiteContent, SitePage } from '@roniella/shared/site-content';
import { itineraryDayCount } from '@roniella/shared/tour-schedule';
import { cardCopy, sourceCard } from '../components/content-sections';
import { scheduledBlocks } from '../components/editor-sections';
import { isEditorialPage } from '../components/editorial-config';
import { selectGalleryPhotos } from './gallery.server';

// Imported author and category archives store their ordered article links in
// headings. Resolve them against the public snapshot, leaving curated cards alone.
function withArchiveCards(snapshot: PublicSiteContent, page: SitePage): SitePage {
  if (page.cards.length || (page.pageType !== 'authorArchive' && page.pageType !== 'categoryArchive')) return page;
  const articles = new Map(snapshot.pages.filter(item => item.pageType === 'article').map(item => [item.path, item]));
  const summaries = new Map(snapshot.pages.find(item => item.pageType === 'blog')?.cards.map(card => [card.pageId, card.summary]));
  const cards: SitePage['cards'] = [];
  for (const [index, block] of page.blocks.entries()) {
    if (block.type !== 'heading') continue;
    for (const link of block.links) {
      const article = articles.get(link.href);
      if (!article) continue;
      const next = page.blocks[index + 1];
      cards.push({
        pageId: article.id,
        summary: summaries.get(article.id) ?? (next?.type === 'paragraph' ? next.text : ''),
      });
      articles.delete(link.href);
    }
  }
  return { ...page, cards };
}

export function pageView(snapshot: PublicSiteContent, original: SitePage) {
  let page = withArchiveCards(snapshot, original);
  // A tour can appear in more than one collection. Only suggest an unambiguous destination.
  const destinations = page.pageType === 'tour'
    ? snapshot.pages.filter(item => item.pageType === 'destinationArchive' && item.cards.some(card => card.pageId === page.id))
    : [];
  const tourDestination = destinations.length === 1 ? destinations[0]!.id : undefined;
  let positions: number[] | undefined;
  if (page.pageType === 'tour' && page.syncItinerary !== false) {
    const facts = cardCopy(page, sourceCard(page, snapshot)?.summary ?? '');
    const blocks = scheduledBlocks(page.blocks, itineraryDayCount(facts.dates, facts.duration));
    if (blocks !== page.blocks) {
      positions = blocks.map(block => original.blocks.indexOf(block));
      page = { ...page, blocks };
    }
  }
  // Only the active page needs its full body. The home and testimonials views
  // additionally read guide profiles, tour bylines or reviews from another page.
  const pages = snapshot.pages.map(other => {
    if (other.id === page.id) return page;
    if (isEditorialPage(page) && other.pageType === 'guides' || page.pageType === 'testimonials' && other.path === '/') return other;
    const blocks = page.path === '/' && other.pageType === 'tour'
      ? other.blocks.filter(b => b.type === 'heading' && b.level === 2 && b.text.includes('עם ')).slice(0, 1) : [];
    return { ...other, blocks, videos: [], cards: other.pageType === 'tours' || other.path === '/' ? other.cards : [] };
  });
  const gallery = snapshot.gallery && { ...snapshot.gallery, photos: page.pageType === 'gallery'
    ? selectGalleryPhotos(snapshot.gallery.photos, snapshot.gallery.displayCount) : [] };
  const imageIds = new Set<string | null | undefined>(['bukhara', 'samarkand', 'china', ...Object.values(snapshot.photoSlots ?? {})]);
  for (const item of pages) {
    imageIds.add(item.heroMediaId);
    for (const block of item.blocks) if (block.type === 'image') imageIds.add(block.mediaId);
  }
  const media = snapshot.media.filter(asset => imageIds.has(asset.id));
  return { page, positions, tourDestination, content: { ...snapshot, pages, media, gallery, redirects: [] } };
}
