import assert from 'node:assert/strict';
import {test} from 'node:test';
import { LocalContentRepository } from '../../back/src/content-repository.js';
import { archiveRedirectLocation } from '@roniella/shared/archive-urls';
import { itineraryDayCount } from '@roniella/shared/tour-schedule';
import { editableSections, scheduledBlocks } from '../app/components/editor-sections.js';
import { readingBlocks } from '../app/components/content-sections.js';
import { pageView } from '../app/server/page-view.server.js';
import { buildPageSeo } from '../app/server/seo.server.js';

test('tour cards, itineraries and prices use the reviewed departures while the Google gallery stays independent', async () => {
  const site = await (await LocalContentRepository.load()).getPublicContent();
  const tours = site.pages.filter(page => page.pageType === 'tour');
  assert.equal(tours.length, 6);
  for (const tour of tours) {
    const details = tour.tourDetails!;
    const days = editableSections(pageView(site, tour).page.blocks, 'itinerary');
    assert.equal(days.length, itineraryDayCount(details.dates, details.duration));
    if (tour.path.includes('china-')) assert.equal(days.at(-1)!.end - days.at(-1)!.start, 1);
  }
  const april = tours.find(page => page.path.includes('april'))!;
  assert.equal(april.tourDetails!.dates, '05/04/2027 - 13/04/2027');
  assert.ok(april.blocks.some(block => 'text' in block && block.text.includes('05/04/2027 – 13/04/2027')));
  assert.equal(site.siteSettings.featuredTourIds.length, 3);
  assert.equal(site.pages.find(p => p.path === '/testimonials/')!.blocks.filter(b => b.type === 'image').length, 3);
  assert.equal(tours.find(p => p.path.includes('greece'))!.tourDetails!.dates, '');
  assert.equal(site.gallery!.photos.length, 123);
});

test('imported blog archives list each linked public article in source order and respect curated cards', async () => {
  const site = await (await LocalContentRepository.load()).getPublicContent();
  const blog = site.pages.find(page => page.pageType === 'blog')!;
  const archives = site.pages.filter(page => page.pageType === 'authorArchive' || page.pageType === 'categoryArchive');
  assert.equal(archives.length, 4);
  for (const archive of archives) {
    const { page, content } = pageView(site, archive);
    const expected = blog.cards.filter(card => archive.pageType === 'categoryArchive'
      || site.pages.find(article => article.id === card.pageId)?.author?.pageId === archive.id);
    assert.ok(expected.length);
    assert.deepEqual(page.cards, expected);
    assert.equal(archive.cards.length, 0, 'The source snapshot is immutable');
    assert.equal(page.seo.canonicalPath, archive.path);
    const graph = buildPageSeo(page, content, 'https://roniellatours.com').structuredData['@graph'];
    assert.ok(graph.some(item => item['@type'] === 'CollectionPage' && item.url === 'https://roniellatours.com' + archive.path));
  }
  const category = archives.find(page => page.pageType === 'categoryArchive')!;
  const curated = { ...category, cards: blog.cards.slice(1, 3).reverse() };
  assert.deepEqual(pageView(site, curated).page.cards, curated.cards);
  const publicPages = site.pages.filter(page => page.id !== blog.cards[0]!.pageId);
  const duplicate = { ...category, blocks: [...category.blocks, ...category.blocks] };
  assert.deepEqual(pageView({ ...site, pages: publicPages }, duplicate).page.cards, blog.cards.slice(1));
});

test('the feedback shortcut works with the imported and current accessibility statements', async () => {
  const site = await (await LocalContentRepository.load()).getPublicContent();
  const statement = site.pages.find(page => page.pageType === 'accessibility')!;
  const legacy = { ...statement, blocks: [
    { type: 'heading' as const, level: 2 as const, text: 'דיווח על תוכן לא נגיש', anchorIds: ['existing'], links: [] },
  ] };
  const blocks = readingBlocks(legacy);
  assert.deepEqual(blocks[0]!.anchorIds, ['existing', 'accessibility-feedback']);
  assert.deepEqual(legacy.blocks[0]!.anchorIds, ['existing']);
  assert.equal(readingBlocks({ ...statement, blocks: [...legacy.blocks, ...statement.blocks] })
    .filter(block => block.anchorIds.includes('accessibility-feedback')).length, 1);
});

test('verified WordPress query forms reach the final English URL in one redirect',async()=>{
  const site = await (await LocalContentRepository.load()).getPublicContent();
  const go = (path:string)=>archiveRedirectLocation(new URL(path,'https://roniellatours.com'),site.redirects);
  for (const [path,expected] of Object.entries({
    '/?page_id=48&utm_source=partner':'/contact/?utm_source=partner',
    '/index.php?p=6032&post_type=trips&utm_campaign=tours':'/tours/china-may-2027/?utm_campaign=tours',
    '/?p=6':'/', '/?page_id=9':'/blog/', '/?post_type=trips':'/tours/', '/?page_id=3167':'/thank-you/',
  })) assert.equal(go(path),expected);
  assert.equal(go('/?p=999999&post_type=trips'),null);
  assert.equal(go('/?p=9&page_id=48'),null);
});

test('callback destination follows a single published tour listing and stays blank if ambiguous', async () => {
  const site = await (await LocalContentRepository.load()).getPublicContent();
  const destinations = site.pages.filter(page => page.pageType === 'destinationArchive');
  for (const collection of destinations) {
    for (const card of collection.cards) {
      const trip = site.pages.find(page => page.id === card.pageId)!;
      assert.equal(pageView(site, trip).tourDestination, collection.id);
    }
  }
  const china = destinations.find(page => page.slug === 'china')!;
  const card = china.cards[0]!;
  const trip = site.pages.find(page => page.id === card.pageId)!;
  assert.equal(pageView(site, site.pages.find(page => page.path === '/contact/')!).tourDestination, undefined);
  const unlisted = site.pages.filter(page => page.id !== china.id);
  assert.equal(pageView({ ...site, pages: unlisted }, trip).tourDestination, undefined);
  const shared = site.pages.map(page => page.slug === 'greece' ? { ...page, cards: [card] } : page);
  assert.equal(pageView({ ...site, pages: shared }, trip).tourDestination, undefined);
});

test('inclusive date ranges, legacy RTL dates and tentative durations',()=>{
  for (const [dates,duration,expected] of [
    ['2028-02-28 - 2028-03-01','',3],['01/04/2028 – 01/04/2028','7',1],
    ['23/03/2027 - 15/03/2027','1',9], ['','7 ימים',7],['TBC','7 days',7],
    ['25/10/2027 - 17/10/2025','9 ימים',9], ['2027-02-30 - 2027-03-03','',null],
  ] as const) assert.equal(itineraryDayCount(dates,duration),expected);
});

test('shortening hides authored days from visitors and schema, extending restores them before blank templates',async()=>{
  const site = await (await LocalContentRepository.load()).getPublicContent();
  const tour = site.pages.find(p=>p.path==='/tours/uzbekistan-march-2027/')!;
  const original = structuredClone(tour.blocks);
  const count = (blocks: typeof original)=>editableSections(blocks,'itinerary').length;
  const custom = {...tour,tourDetails:{dates:'2027-03-15 - 2027-03-21',duration:'',summary:'',price:'',guide:'',status:''}};
  const {page,content,positions} = pageView(site,custom);
  assert.equal(count(page.blocks),7);
  assert.equal(count(scheduledBlocks(tour.blocks,7,true)),9);
  assert.deepEqual(positions?.map(i=>tour.blocks[i]),page.blocks);
  const extended = scheduledBlocks(tour.blocks,11);
  assert.equal(count(extended),11);
  assert.deepEqual(extended.filter(b=>original.some(o=>JSON.stringify(o)===JSON.stringify(b))),original);
  const last = editableSections(extended,'itinerary').at(-1)!;
  assert.equal(last.heading.text,'יום 11'); assert.equal(last.end-last.start,1);
  assert.equal(count(pageView(site,{...custom,syncItinerary:false}).page.blocks),9);
  assert.deepEqual(tour.blocks,original);
  const graph = buildPageSeo(page,content,'https://roniellatours.com').structuredData['@graph'];
  const trip = graph.find(n=>n['@type']==='TouristTrip')!;
  assert.equal((trip.itinerary as {numberOfItems:number}).numberOfItems,7);
});
