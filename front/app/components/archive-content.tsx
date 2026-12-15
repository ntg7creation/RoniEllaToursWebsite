import { SiteText } from "./site-content-context";
import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { paths } from "@roniella/shared";
import type {
  SitePage,
  PublicSiteContent,
} from "@roniella/shared/site-content";
import { PageHeading, ContactLinks } from "./layout";
import { ArchiveBlocks, Inline, Videos } from "./archive-blocks";
import {
  blockText,
  cardCopy,
  cleanLabel,
  groupBlocks,
  guideProfiles,
  readingBlocks,
  sourceCard,
  tourSections,
} from "./content-sections";
import { EditorialHome, EditorialTour } from "./editorial-pages";
import { editorialTourId } from "./editorial-config";
import { Photograph, PagePhotograph, photoForPage } from "./travel-visuals";
import { guidePortrait, sectionBounds } from './editor-sections';
import { GalleryPage } from "./gallery-page";
import { PublicationDate, TravelCard } from "./travel-card";
import { ItineraryControls, TourActions } from "./itinerary-controls";
import {CallbackForm} from "./callback-form";
import { SocialLinks, WhatsAppLink } from "./social-links";
import { AdminBlockButton, AdminEditButton, AdminManageButton } from './admin-context';

type PageProps = { page: SitePage; content: PublicSiteContent };
function Anchors({ ids }: { ids: string[] }) {
  return (
    <>
      {ids.map((id) => (
        <span className="section-anchor" id={id} key={id} />
      ))}
    </>
  );
}
function PageCards({ page, content }: PageProps) {
  const compact = page.cards.length <= 2;
  const firstImageSizes = compact
    ? "(max-width: 38rem) 92vw, (max-width: 86rem) 45vw, 624px"
    : "(max-width: 38rem) 92vw, (max-width: 64rem) 44vw, (max-width: 86rem) 30vw, 405px";
  return (
    <div className={compact ? "grid page-cards short-list" : "grid page-cards"}>
      {page.cards.map((card, index) => {
        const target = content.pages.find(p => p.id === card.pageId)!;
        return <TravelCard key={target.id} page={target} summary={card.summary}
          prioritySizes={index === 0 ? firstImageSizes : undefined} />;
      })}
    </div>
  );
}

function ContactPanel({ content, legacyLeadAnchor = false }: { content: PublicSiteContent; legacyLeadAnchor?: boolean }) {
  return (
    <section className="contact-panel" id="contact">
      {legacyLeadAnchor && <span id="lead" className="section-anchor" />}
      <p className="editorial-print-contact-title">{content.siteSettings.businessName} · יצירת קשר</p>
      <div>
        <p className="eyebrow">נשמח לשוחח</p>
        <h2><SiteText contentKey="text.pages.text2" /></h2>
        <p><SiteText contentKey="text.pages.text3" /></p>
      </div>
      <div>
        <WhatsAppLink presentation={content.presentation} />
        <ContactLinks settings={content.siteSettings} presentation={content.presentation} />
      </div>
      <CallbackForm content={content}/>
    </section>
  );
}


function ContactPage({ page, content }: PageProps) {
  const intro = page.blocks[0]?.type === "heading" ? page.blocks[0] : null;
  // The imported social row contains a WordPress popup. Keep custom copy and anchors.
  const legacySocial = page.blocks.find(block => block.type === "paragraph"
    && /^Facebook\s+Whatsapp\s+Youtube$/i.test(block.text.trim())
    && block.links.some(link => link.href.includes("#elementor-action")));
  const blocks = page.blocks.filter(block => block !== intro && block !== legacySocial);
  return (
    <article className="contact-form-page">
      <div className="contact-methods">
        {intro && (
          <>
            <Anchors ids={intro.anchorIds} />
            <AdminBlockButton block={intro} />
            <p className="editorial-kicker"><Inline text={intro.text} links={intro.links} /></p>
          </>
        )}
        <h1>{page.displayTitle ?? page.title}</h1>
        <ArchiveBlocks blocks={blocks} />
        {legacySocial && (
          <>
            <Anchors ids={legacySocial.anchorIds} />
            <AdminBlockButton block={legacySocial} />
          </>
        )}
        <WhatsAppLink presentation={content.presentation} />
        <SocialLinks presentation={content.presentation} />
      </div>
      <div id="contact">
        <span id="lead" className="section-anchor" />
        <CallbackForm content={content} headingLevel={2} />
      </div>
    </article>
  );
}

function Tour({ page, content }: PageProps) {
  const journey = useRef<HTMLDivElement>(null);
  const photos = page.blocks.filter(block => block.type === "image" && block.anchorIds.some(id => id.startsWith("tour-photo-")));
  const sections = tourSections(photos.length ? { ...page, blocks: page.blocks.filter(block => !photos.includes(block)) } : page);
  const card = sourceCard(page, content);
  const facts = cardCopy(page, card?.summary ?? '');
  const byline = page.blocks.find(
    (b) => b.type === "heading" && b.level === 2 && b.text.includes("עם "),
  );
  const lead = sections.overview.find((b) => blockText(b).length > 130);
  return (
    <article className="tour-page">
      <header className={`tour-heading ${photoForPage(page) ? "has-photograph" : ""}`}>
        <div className="tour-title-copy">
          <p className="eyebrow"><SiteText contentKey="text.pages.text4" /></p>
          <h1>{page.displayTitle ?? page.title}</h1>
          {(page.tourDetails ? page.tourDetails.guide : byline) && (
            <p className="tour-byline">
              בהדרכת {page.tourDetails ? page.tourDetails.guide : blockText(byline!).split(/\n+/).filter(Boolean).at(-1)}
            </p>
          )}
          <div className="card-schedule">
            {facts.dates && <bdi dir="ltr">{facts.dates}</bdi>}
            {facts.duration && <span>{facts.duration}</span>}
            {facts.status && <span className="status-pill">{facts.status}</span>}
          </div>
          <TourActions />
        </div>
        <PagePhotograph page={page} priority sizes="(max-width: 56rem) 95vw, (max-width: 86rem) 48vw, 610px" />
      </header>
      <div className="tour-layout">
        <aside className="tour-sidebar">
          <div className="trip-overview">
            <p className="eyebrow"><SiteText contentKey="text.pages.text5" /></p>
            <h2>פרטי המסע</h2>
            <dl className="trip-facts">
              {facts?.duration && (
                <div>
                  <dt>
                    {facts.duration.includes("ימים")
                      ? "משך המסע"
                      : "משך כפי שפורסם"}
                  </dt>
                  <dd>{facts.duration}</dd>
                </div>
              )}
              {facts?.dates && (
                <div>
                  <dt>תאריכים</dt>
                  <dd dir="ltr">{facts.dates}</dd>
                </div>
              )}
              {facts?.status && (
                <div>
                  <dt>הרשמה</dt>
                  <dd>
                    <span className="status-pill">{facts.status}</span>
                  </dd>
                </div>
              )}
                {facts?.price && <div><dt>מחיר</dt><dd>{facts.price}</dd></div>}
                {facts?.guide && <div><dt>הדרכה</dt><dd>{facts.guide}</dd></div>}
              </dl>
            <a href="#cost" className="button">
              מועדים ומחירים
            </a>
            <a href="#contact" className="text-link">
              לשיחה על המסע ←
            </a>

          </div>
        </aside>
        <div className="tour-main" ref={journey}>
          <nav className="section-nav" aria-label="תוכן עמוד הטיול">
            <a href="#overview">על המסע</a>
            <a href="#journy">מסלול יומי</a>
            <a href="#cost">מועדים ומחירים</a>
            <a href="#terms">תנאים</a>
            {photos.length > 0 && <a href="#photos">תמונות</a>}
          </nav>
          <section className="tour-intro" id="overview">
            <p className="eyebrow"><SiteText contentKey="text.pages.text7" /></p>
            <h2>על המסע</h2>
            <details className="disclosure">
              <summary>
                <SiteText contentKey="text.pages.text8" />
                {lead && <span className="intro-preview" aria-hidden="true">{blockText(lead).split(/\n/)[0]}</span>}
              </summary>
              <ArchiveBlocks blocks={sections.overview} />
            </details>
          </section>
          <section className="itinerary-section" id="journy">
            <div className="editorial-section-heading">
              <div>
                <p className="eyebrow"><SiteText contentKey="text.pages.text9" /></p>
                <h2>{sections.itineraryTitle}</h2>
              </div>
              <ItineraryControls scope={journey} />
            </div>
            <p className="section-note"><SiteText contentKey="text.pages.text11" /></p>
            <div className="day-list">
              <AdminManageButton pageId={page.id} mode="itinerary">הוספה, עריכה והסרה של ימים / Edit itinerary days</AdminManageButton>
              {sections.days.map((day, i) =>
                day.title ? (
                  <details className="day-card" key={i} open={i === 0}>
                    <summary>
                      <Anchors ids={day.anchors} />
                      <span className="day-number" aria-hidden="true">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h3>{day.title}</h3>
                      <span className="expand-icon" aria-hidden="true" />
                    </summary>
                    {day.heading && <AdminBlockButton block={day.heading} />}
                    <ArchiveBlocks blocks={day.blocks} />
                    {!day.blocks.length && <p>פרטי היום יתווספו בהמשך.</p>}
                  </details>
                ) : (
                  <ArchiveBlocks key={i} blocks={day.blocks} />
                ),
              )}
            </div>
          </section>
          <section
            className="price-section"
            id="cost"
          >
            <Anchors ids={sections.priceAnchors.filter(id => id !== "cost")} />
            <p className="eyebrow"><SiteText contentKey="text.pages.text12" /></p>
            <h2>{sections.priceTitle}</h2>
            <ArchiveBlocks blocks={sections.prices} />
          </section>
          <section id="terms" className="terms-section">
            <p className="eyebrow"><SiteText contentKey="text.pages.text14" /></p>
            <h2>{sections.termsTitle}</h2>
            <p className="section-note"><SiteText contentKey="text.pages.text16" /></p>
            {sections.terms.map((s, i) =>
              s.title ? (
                <details className="disclosure" key={i}>
                  <summary>
                    <Anchors ids={s.anchors} />
                    {cleanLabel(s.title)}
                    <span className="expand-icon" aria-hidden="true" />
                  </summary>
                  <ArchiveBlocks blocks={s.blocks} />
                </details>
              ) : (
                <ArchiveBlocks blocks={s.blocks} key={i} />
              ),
            )}
          </section>
          {sections.more.length > 0 && (
            <details className="disclosure about-disclosure">
              <summary><SiteText contentKey="text.pages.text17" /></summary>
              <ArchiveBlocks blocks={sections.more} />
            </details>
          )}
          <Videos page={page} />
        </div>
      </div>
      {photos.length > 0 && <section id="photos" className="tour-photo-section">
        <h2>תמונות מהטיול</h2>
        <ArchiveBlocks blocks={photos} />
      </section>}
      <ContactPanel content={content} legacyLeadAnchor={!page.blocks.some(block => block.anchorIds.includes("lead"))} />
    </article>
  );
}

function Guides({ page, content }: PageProps) {
  const {start:first,end}=sectionBounds(page.blocks,'guides');
  const guides = guideProfiles(page);
  return (
    <article>
      <PageHeading
        title={page.title}
        summary="נעים להכיר — האנשים שמאחורי המסעות שלנו"
      />
      <AdminManageButton pageId={page.id} mode="guides">הוספה, עריכה והסרה של אנשי צוות / Manage guides</AdminManageButton>
      <div className="guide-grid">
        {guides.map((g, i) => {
          const bio = g.blocks.find((b) => b.type === "paragraph");
          const portrait=guidePortrait(g.blocks);
          const firstLine = bio && blockText(bio).split(/\n+/)[0];
          return (
            <article className="guide-card" key={g.title}>
              <Anchors ids={g.anchors} />
              {portrait?<Photograph name={portrait.mediaId} alt={portrait.alt} showCaption={false} className="guide-portrait"/>:<div className="guide-monogram" aria-hidden="true">
                {g.title
                  .split(" ")
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")}
              </div>}
              <div className="guide-copy">
                <p className="eyebrow">צוות המדריכים · 0{i + 1}</p>
                <h2>{g.title}</h2>
                <AdminManageButton pageId={page.id} mode="guides" guideAnchor={g.anchors.find(id=>id.startsWith('guide-'))}>עריכת איש הצוות והתמונה / Edit guide profile and portrait</AdminManageButton>
                <p className="guide-role">{firstLine}</p>
                <details className="disclosure">
                  <summary>להיכרות עם {g.title}</summary>
                  <ArchiveBlocks blocks={g.blocks.filter(block=>block!==portrait)} />
                </details>
              </div>
            </article>
          );
        })}
      </div>
      <details className="disclosure guide-background">
        <summary><SiteText contentKey="text.pages.text20" /></summary>
        <ArchiveBlocks
          blocks={[
            ...page.blocks.slice(0, first < 0 ? page.blocks.length : first),
            ...page.blocks.slice(end < 0 ? page.blocks.length : end),
          ]}
        />
      </details>
      <ContactPanel content={content} />
    </article>
  );
}

function ReadingPage({ page, content }: PageProps) {
  const author = content.pages.find(item => item.pageType === "authorArchive" && item.id === page.author?.pageId);
  const blocks = readingBlocks(page);
  // Keep imported bookmarks, including the two former About introductions.
  const sourceIds = new Set(blocks.flatMap(block => block.anchorIds));
  let sectionNumber = 0;
  const sections = groupBlocks(
    blocks,
    (b) =>
      (b.type === "heading" && b.level === 2 && b.text.length < 130) ||
      (page.pageType === "privacy" &&
        b.type === "list" &&
        b.ordered &&
        b.items.length === 1),
  ).map(section => {
    while (sourceIds.has(`reading-section-${sectionNumber}`)) sectionNumber++;
    return { ...section, id: `reading-section-${sectionNumber++}` };
  });
  const toc = sections.filter(section => section.title);
  const tocLinks = (
    <ol>
      {toc.map((s) => (
        <li key={s.id}>
          <a href={`#${s.id}`}>{s.title}</a>
        </li>
      ))}
    </ol>
  );
  return (
    <article className="reading-page">
      <PageHeading title={page.displayTitle ?? page.title} />
      {page.pageType === "article" && (
        <div className="article-byline">
          {page.author && (author ? (
            <Link to={author.path} rel="author"><bdi>{page.author.name}</bdi></Link>
          ) : <bdi>{page.author.name}</bdi>)}
          {page.publicationDate && <PublicationDate value={page.publicationDate} />}
          {page.seo.keywords?.map(label => <span className="article-label" key={label}>{label}</span>)}
        </div>
      )}
      {page.pageType === "article" && <PagePhotograph page={page} priority />}
      <div className={`reading-layout ${toc.length > 1 ? "has-toc" : ""}`}>
        {toc.length > 1 && (
          <aside className="reading-sidebar">
            <nav className="reading-toc" aria-label="תוכן המאמר">
              <p className="eyebrow">בעמוד הזה</p>
              {tocLinks}
            </nav>
          </aside>
        )}
        <div className="reading-body">
          {page.pageType==='privacy' && <section className="reading-section">
            <h2>בקשות לשיחה חוזרת באתר</h2>
            <p>בעת שליחת טופס, הצוות מקבל בדוא״ל את פרטי הפנייה.</p>
            <p>למדידת התנועה הכללית באתר אנו משתמשים ב־Vercel Web Analytics. פרטי הקשר ותוכן הטופס אינם נשלחים לשירות זה.</p>
          </section>}
          {toc.length > 1 && (
            <details className="mobile-reading-index disclosure">
              <summary>תוכן העניינים · {toc.length} נושאים</summary>
              <nav aria-label="תוכן המאמר במובייל">{tocLinks}</nav>
            </details>
          )}
          {sections.map(s => (
            <section className="reading-section" id={s.id} key={s.id}>
              <Anchors ids={s.anchors} />
              {s.title && (
                <h2>
                  <Inline text={s.title} links={s.links} />
                </h2>
              )}
              {s.heading && <AdminBlockButton block={s.heading} />}
              <ArchiveBlocks blocks={s.blocks} parentLevel={s.title ? 2 : 1} />
            </section>
          ))}
        </div>
      </div>
      <Videos page={page} />
    </article>
  );
}

export function ArchivePageContent({ page, content, totalGalleryPhotos = 0 }: PageProps & { totalGalleryPhotos?: number }) {
  useEffect(() => {
    // Fragments can point into a collapsed source section. Reveal its ancestors.
    const reveal = () => {
      let id: string;
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return;
      }
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      if (target instanceof HTMLDetailsElement) target.open = true;
      let ancestor = target.parentElement;
      while (ancestor) {
        if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
        ancestor = ancestor.parentElement;
      }
      requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [page.id]);
  if (page.pageType === "contact") return <ContactPage page={page} content={content} />;
  if (page.path === "/") return <EditorialHome page={page} content={content} />;
  if (page.pageType === "gallery") return <GalleryPage page={page} content={content} total={totalGalleryPhotos} />;
  if (page.id === editorialTourId)
    return <EditorialTour key={page.id} page={page} content={content} />;
  if (page.pageType === "tour") return <Tour key={page.id} page={page} content={content} />;
  if (page.pageType === "guides")
    return <Guides page={page} content={content} />;
  if (page.pageType === "testimonials")
    return (
      <article>
        <PageHeading title={page.title} />
        <div className="testimonial-letters"><ArchiveBlocks blocks={page.blocks} captionFromAlt /></div>
      </article>
    );
  const listing = [
    "tours",
    "blog",
    "destinationArchive",
    "categoryArchive",
    "authorArchive",
  ].includes(page.pageType);
  if (listing) {
    const trips = page.pageType === "tours" || page.pageType === "destinationArchive";
    const count = page.cards.length;
    const countLabel = count === 1
      ? (trips ? "מסע אחד" : "כתבה אחת")
      : `${count} ${trips ? "מסעות להכיר" : "כתבות ומסעות לקריאה"}`;
    const firstTitle = content.pages.find(
      (p) => p.id === page.cards[0]?.pageId,
    )?.title;
    const firstIndex = page.blocks.findIndex(
      (b) => b.type === "heading" && b.text === firstTitle,
    );
    const labels = new Set(
      content.pages
        .filter((p) => p.pageType === "destinationArchive")
        .map((p) => p.title),
    );
    const intro =
      firstIndex < 0 || page.pageType === "authorArchive" || page.pageType === "categoryArchive"
        ? page.pageType === 'destinationArchive' && !page.cards.length ? page.blocks : []
        : page.blocks
            .slice(0, firstIndex)
            .filter(
              (b) =>
                b.type !== "heading" ||
                (!labels.has(b.text) && b.text !== page.title),
            );
    return (
      <article className="listing-page">
        <header className="page-heading listing-heading">
          <h1>{page.title}</h1>
          {count > 0 && <p className="listing-count">{countLabel}</p>}
        </header>
        {page.pageType === 'blog' && <AdminManageButton collection="article">הוספה, עריכה והסרה של מאמרים / Manage articles</AdminManageButton>}
        {page.pageType === 'tours' && <AdminManageButton>הוספה והסרה של טיולים / Manage tours</AdminManageButton>}
        {page.destinationDetails && <div className="listing-intro"><PagePhotograph page={page} /><p>{page.destinationDetails.summary}</p>{page.destinationDetails.dates && <p>מועד הנסיעה: <bdi>{page.destinationDetails.dates}</bdi></p>}</div>}
        {intro.length > 0 && (
          <div className="listing-intro">
            <ArchiveBlocks blocks={intro} />
          </div>
        )}
        {page.cards.length > 0 ? <PageCards page={page} content={content} /> : (
          <Link className="editorial-text-link" to={page.pageType === "destinationArchive" ? paths.tours : paths.blog}>
            {page.pageType === "destinationArchive" ? "לכל הטיולים" : "לכל המאמרים"}
          </Link>
        )}
        {["blog","tours"].includes(page.pageType) && (
          <nav className="archive-discovery" aria-label={page.pageType === "blog" ? "עוד מהבלוג" : "היעדים שלנו"}>
            <h2>{page.pageType === "blog" ? "עוד מהבלוג" : "היעדים שלנו"}</h2>
            <ul>{content.pages.filter(target => page.pageType === "blog"
              ? ["authorArchive","categoryArchive"].includes(target.pageType)
              : target.pageType === "destinationArchive").map(target => (
                <li key={target.id}><Link to={target.path}>{target.title}</Link></li>
              ))}</ul>
          </nav>
        )}
      </article>
    );
  }
  return <ReadingPage page={page} content={content} />;
}
