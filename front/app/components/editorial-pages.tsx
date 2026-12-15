import { SiteText } from "./site-content-context";
import { useRef } from "react";
import { ItineraryControls, TourActions } from "./itinerary-controls";
import { Link } from "react-router";
import { paths } from "@roniella/shared";
import type {
  PublicSiteContent,
  SiteBlock,
  SitePage,
} from "@roniella/shared/site-content";
import { copy } from "./site-content-context";
import { ArchiveBlocks, Videos } from "./archive-blocks";
import { ContactLinks } from "./layout";
import {CallbackForm} from "./callback-form";
import { WhatsAppLink } from "./social-links";
import { AdminBlockButton, AdminEditButton, AdminManageButton, AdminPhotoButton } from "./admin-context";
import {
  blockText,
  cardCopy,
  groupBlocks,
  guideProfiles,
  homeReviews,
  sourceCard,
  tourSections,
} from "./content-sections";
import {
  displayHeading,
} from "./editorial-config";

type PageProps = { page: SitePage; content: PublicSiteContent };
import { Arrow, Photograph, CompassRose, PagePhotograph } from "./travel-visuals";
import { TravelCard } from "./travel-card";
import { guidePortrait } from './editor-sections';
const reservedAnchors = new Set([
  "journy",
  "cost",
  "include",
  "contact",
  "lead",
]);
const sourceBlocks = (blocks: SiteBlock[]) =>
  blocks.map((b) => ({
    ...b,
    anchorIds: b.anchorIds.filter((id) => !reservedAnchors.has(id)),
  }));

function EditorialContact({ content }: { content: PublicSiteContent }) {
  return (
    <section className="editorial-contact" id="contact">
      <span id="lead" className="section-anchor" />
      <p className="editorial-print-contact-title">
        {content.siteSettings.businessName} · יצירת קשר
      </p>
      <div>
        <AdminEditButton scope="copy" contentKey="contact">עריכת אזור יצירת הקשר / Edit contact section</AdminEditButton>
        <p className="editorial-kicker">{copy(content, "contact.kicker")}</p>
        <h2>{copy(content, "contact.title")}</h2>
        <p>{copy(content, "contact.body")}</p>
      </div>
      <div>
        <WhatsAppLink presentation={content.presentation} />
        <ContactLinks settings={content.siteSettings} presentation={content.presentation} />
      </div>
      <CallbackForm content={content}/>
    </section>
  );
}

function Team({
  content,
  tour,
}: {
  content: PublicSiteContent;
  tour?: SitePage;
}) {
  const page = content.pages.find((p) => p.pageType === "guides");
  if (!page) return null;
  const groups = guideProfiles(page).filter(group => {
    if (tour?.tourDetails) return tour.tourDetails.guide.includes(group.title.split(" ").at(-1)!);
    return true;
  });
  if (!groups.length) return null;
  return (
    <section className="editorial-team" id={tour ? "guides" : undefined}>
      <div className="editorial-section-intro">
        <AdminEditButton scope="copy" contentKey="team">עריכת פתיח הצוות / Edit guides introduction</AdminEditButton>
        <AdminManageButton pageId={page.id} mode="guides">הוספה, עריכה והסרה של אנשי צוות / Manage guides</AdminManageButton>
        <p className="editorial-kicker">{copy(content, "team.kicker")}</p>
        <h2>{tour ? "הדרכה שעושה את ההבדל" : copy(content, "team.title")}</h2>
        <p>
          {tour ? tour.tourDetails?.guide : copy(content, "team.body")}
        </p>
        <Link className="editorial-text-link" to={paths.guides}>
          להיכרות עם הצוות <span aria-hidden="true">←</span>
        </Link>
      </div>
      <div className="editorial-people">
        {groups.map((g) => {
          const bio = g.blocks.find((b) => b.type === "paragraph");
          const portrait=guidePortrait(g.blocks);
          const anchor = g.anchors.find(id => id.startsWith("guide-"));
          return (
            <article className="editorial-person" key={anchor}>
              {portrait?<Photograph name={portrait.mediaId} alt={portrait.alt} showCaption={false} className="guide-portrait"/>:<span className="person-initials" aria-hidden="true">
                {g.title
                  .split(" ")
                  .map((w) => w[0])
                  .join("")}
              </span>}
              <div>
                <h3><Link to={`${paths.guides}#${anchor}`}>{g.title} <Arrow /></Link></h3>
                <AdminManageButton pageId={page.id} mode="guides" guideAnchor={anchor}>עריכת איש הצוות והתמונה / Edit guide profile and portrait</AdminManageButton>
                <p>{bio ? blockText(bio).split(/\n+/)[0] : ""}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function TravelerStories({ reviews }: { reviews: ReturnType<typeof homeReviews> }) {
  return (
    <div className="editorial-quotes">
      {reviews.map(({ name, quote, source }) => {
        const excerpt = quote.length > 180 ? quote.slice(0, 170).replace(/\s+\S*$/, "") : null;
        const story = <blockquote><p dir="auto">{quote}</p></blockquote>;
        return (
          <figure key={name}>
            <figcaption>
              <span className="editorial-quote-mark" aria-hidden="true">״</span>
              <strong><bdi>{name}</bdi></strong>
              <span>{source}</span>
            </figcaption>
            {excerpt ? (
              <details className="traveler-story">
                <summary>
                  <span className="story-teaser" dir="auto">{excerpt}…</span>
                  <span className="story-expand"><SiteText contentKey="text.editorial.text2" /></span>
                  <span className="story-collapse">סגירת הסיפור</span>
                  <span className="visually-hidden"> — <bdi>{name}</bdi></span>
                </summary>
                {story}
              </details>
            ) : story}
          </figure>
        );
      })}
    </div>
  );
}

export function EditorialHome({ page, content }: PageProps) {
  const reviews = homeReviews(content);
  function featuredCard(id: string) {
    const target = content.pages.find(item => item.id === id)!;
    const homeCard = page.cards.find(card => card.pageId === id);
    const summary = target.pageType === "tour" ? sourceCard(target, content)?.summary : homeCard?.summary;
    return <TravelCard key={id} page={target} summary={summary ?? homeCard?.summary ?? ""} featured />;
  }
  const headings = page.blocks.flatMap(block => block.type === 'heading' ? [block.text] : []);
  const rank = (destination: SitePage) => {
    const position = headings.indexOf(destination.title);
    return position < 0 ? headings.length : position;
  };
  const destinations = content.pages
    .filter(destination => destination.pageType === 'destinationArchive' && (destination.destinationDetails || headings.includes(destination.title)))
    .sort((a, b) => rank(a) - rank(b));
  return (
    <article className="editorial-home">
      <header className="editorial-home-hero">
        <div className="editorial-hero-copy">
          <div className="admin-hero-controls">
            <AdminEditButton scope="copy" contentKey="home.hero">עריכת פתיח דף הבית / Edit homepage introduction</AdminEditButton>
            <AdminPhotoButton slot="home.hero">עריכת תמונת הרקע / Edit hero image</AdminPhotoButton>
          </div>
          <p className="editorial-kicker">{copy(content, "home.hero.kicker")}</p>
          <h1>{copy(content, "home.hero.heading")}</h1>
          <p className="editorial-hero-description">{copy(content, "home.hero.description")}</p>
          <div className="hero-actions">
            <Link className="editorial-button" to={paths.tours} prefetch="intent">
              לראות את הטיולים <Arrow />
            </Link>
            <a className="hero-discover-link" href="#destinations">להכיר את היעדים שלנו <Arrow down /></a>
          </div>
        </div>
        <Photograph name={page.heroMediaId ?? "samarkand"} slot="home.hero" priority sizes="max(100vw, 760px)"
          className="editorial-hero-photo" showCaption={false} showEditButton={false} />
      </header>
      <section className="travel-welcome">
        <div className="welcome-heading">
          <AdminEditButton scope="copy" contentKey="home.welcome">עריכת ההיכרות / Edit welcome text</AdminEditButton>
          <CompassRose />
          <p className="editorial-kicker">{copy(content, "home.welcome.kicker")}</p>
          <h2>{copy(content, "home.welcome.title")}</h2>
        </div>
        <div className="welcome-copy">
          {copy(content, "home.welcome.body").split("\n\n").map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          <Link className="editorial-text-link" to={paths.about}>להיכרות עם טיולי העולם העתיק <span aria-hidden="true">←</span></Link>
        </div>
      </section>
      <section className="travel-destinations" id="destinations">
        <AdminEditButton scope="copy" contentKey="home.destinations">עריכת פתיח היעדים / Edit destinations introduction</AdminEditButton>
        <AdminManageButton collection="destinationArchive">הוספה והסרה של יעדים / Manage destinations</AdminManageButton>
        <div className="editorial-section-heading">
          <div><p className="editorial-kicker">{copy(content, "home.destinations.kicker")}</p><h2>{copy(content, "home.destinations.title")}</h2></div>
          <p className="destination-intro">{copy(content, "home.destinations.intro")}</p>
        </div>
        <div className="destination-spread">
          {destinations.map((destination, index) => {
            const legacy = destination.path.includes('uzbekistan') ? 'uzbekistan' : destination.path.includes('china') ? 'china' : '';
            const details = destination.destinationDetails;
            return <article className="destination-feature" key={destination.id}>
              <PagePhotograph page={destination} placeholder linked />
              <div className="destination-feature-copy">
                <AdminManageButton pageId={destination.id} mode="settings" collection="destinationArchive">עריכת היעד, המועד והתמונה / Edit destination, dates and photo</AdminManageButton>
                <div><p className="editorial-kicker"><bdi>{String(index + 1).padStart(2, '0')}</bdi> · {legacy ? copy(content, `home.${legacy}.kicker`) : 'היעדים שלנו'}</p><h3><Link to={destination.path} prefetch="intent">{destination.displayTitle ?? destination.title}</Link></h3></div>
                <div><p>{details?.summary ?? (legacy ? copy(content, `home.${legacy}.body`) : '')}</p>{details?.dates && <p className="destination-date">מועד הנסיעה: <bdi>{details.dates}</bdi></p>}<Link to={destination.path} className="editorial-text-link">לגלות את היעד <Arrow /></Link></div>
              </div>
            </article>;
          })}
        </div>
      </section>
      <section className="editorial-approach">
        <Photograph name={content.pages.find(p => p.path === "/about/")?.heroMediaId ?? "samarkand"} slot="home.approach" />
        <div>
          <p className="editorial-kicker">{copy(content, "home.approach.kicker")}</p>
          <AdminEditButton scope="copy" contentKey="home.approach">עריכת הגישה שלנו / Edit our approach</AdminEditButton>
          <h2>{copy(content, "home.approach.title")}</h2>
          <p>{copy(content, "home.approach.body")}</p>
          <ul className="editorial-principles">
            <li>
              <span aria-hidden="true">01</span>
              <div>
                <h3>{copy(content, "home.principle.1.title")}</h3>
                <AdminEditButton scope="copy" contentKey="home.principle.1">עריכת עיקרון ראשון / Edit first principle</AdminEditButton>
                <p>{copy(content, "home.principle.1.body")}</p>
              </div>
            </li>
            <li>
              <span aria-hidden="true">02</span>
              <div>
                <h3>{copy(content, "home.principle.2.title")}</h3>
                <AdminEditButton scope="copy" contentKey="home.principle.2">עריכת עיקרון שני / Edit second principle</AdminEditButton>
                <p>{copy(content, "home.principle.2.body")}</p>
              </div>
            </li>
            <li>
              <span aria-hidden="true">03</span>
              <div>
                <h3>{copy(content, "home.principle.3.title")}</h3>
                <AdminEditButton scope="copy" contentKey="home.principle.3">עריכת עיקרון שלישי / Edit third principle</AdminEditButton>
                <p>{copy(content, "home.principle.3.body")}</p>
              </div>
            </li>
          </ul>
          <Link to={paths.about} className="editorial-text-link">
            על הדרך שלנו <span aria-hidden="true">←</span>
          </Link>
        </div>
      </section>
      <section className="editorial-departures" id="departures">
        <div className="editorial-section-heading">
          <div>
            <p className="editorial-kicker">{copy(content, "home.departures.kicker")}</p>
            <AdminEditButton scope="copy" contentKey="home.departures">עריכת פתיח המסעות / Edit tours introduction</AdminEditButton>
            <AdminManageButton>הוספה והסרה של טיולים / Manage tours</AdminManageButton>
            <h2>{copy(content, "home.departures.title")}</h2>
          </div>
          <Link className="editorial-text-link" to={paths.tours}>
            כל הטיולים <span aria-hidden="true">←</span>
          </Link>
        </div>
        <div className="grid page-cards">
          {content.siteSettings.featuredTourIds.map(featuredCard)}
        </div>
      </section>
      <Team content={content} />
      <section className="editorial-traveler-stories">
        <div className="editorial-section-heading">
          <div>
            <p className="editorial-kicker">{copy(content, "home.reviews.kicker")}</p>
            <AdminEditButton scope="copy" contentKey="home.reviews">עריכת כותרת ההמלצות / Edit testimonials heading</AdminEditButton>
            <h2>{copy(content, "home.reviews.title")}</h2>
          </div>
          <Link className="editorial-text-link" to={paths.testimonials}>
            לכל ההמלצות ←
          </Link>
        </div>
        <TravelerStories reviews={reviews.slice(0, 2)} />
        {reviews.length > 2 && (
          <details className="more-stories">
            <summary>
              <span className="story-expand">עוד סיפורים מהמסעות</span>
              <span className="story-collapse">הצגת פחות סיפורים</span>
            </summary>
            <TravelerStories reviews={reviews.slice(2)} />
          </details>
        )}
      </section>
      <section className="travel-journal">
        <div className="editorial-section-heading">
          <div>
            <p className="editorial-kicker">{copy(content, "home.journal.kicker")}</p>
            <AdminEditButton scope="copy" contentKey="home.journal">עריכת פתיח המאמרים / Edit journal introduction</AdminEditButton>
            <AdminManageButton collection="article">הוספה, עריכה והסרה של מאמרים / Manage articles</AdminManageButton>
            <h2>{copy(content, "home.journal.title")}</h2>
          </div>
          <Link className="editorial-text-link" to={paths.blog}>
            לכל המאמרים ←
          </Link>
        </div>
        <div className="grid page-cards">
          {content.siteSettings.featuredPostIds.map(featuredCard)}
        </div>
      </section>
      <EditorialContact content={content} />
    </article>
  );
}


export function EditorialTour({ page, content }: PageProps) {
  const sections = tourSections(page);
  const details = cardCopy(page, sourceCard(page, content)?.summary ?? "");
  const journey = useRef<HTMLDivElement>(null);
  const intro = sections.overview.filter(
    (b) =>
      (b.type === "paragraph" || b.type === "heading") &&
      blockText(b).length > 130,
  );
  const logistics = groupBlocks(sections.prices, (b) =>
    /^(?:המחיר כולל|מה לא כלול|המחיר לא כולל)[:?]?$/.test(blockText(b)),
  );
  const included = logistics.find((s) => s.title.startsWith("המחיר כולל"));
  const excluded = logistics.find(
    (s) =>
      s.title.startsWith("מה לא כלול") || s.title.startsWith("המחיר לא כולל"),
  );
  return (
    <article className="editorial-tour">
      <header className="editorial-tour-hero">
        <div className="editorial-hero-copy">
          <p className="editorial-kicker"><SiteText contentKey="text.pages.text4" /></p>
          <h1>{displayHeading(page)}</h1>
          <p className="editorial-tour-subtitle">
            {details.summary}
          </p>
          <dl className="editorial-hero-facts">
            <div>
              <dt>מועדי המסע</dt>
              <dd>
                <bdi dir="ltr">{details.dates}</bdi>
              </dd>
            </div>
            <div>
              <dt>משך והדרכה</dt>
              <dd>
                {[details.duration, details.guide].filter(Boolean).join(' · ')}
              </dd>
            </div>
            {details?.price && <div><dt>מחיר</dt><dd>{details.price}</dd></div>}
            {details?.status && <div><dt>סטטוס הרשמה</dt><dd>{details.status}</dd></div>}
          </dl>
          <TourActions />
        </div>
        <PagePhotograph page={page} priority placeholder sizes="(max-width: 56rem) 95vw, (max-width: 86rem) 50vw, 650px" />
      </header>
      <nav className="editorial-section-nav" aria-label="תוכן עמוד הטיול">
        <a href="#overview">על המסע</a>
        <a href="#route">הדרך</a>
        <a href="#journy">יום אחר יום</a>
        <a href="#guides">הדרכה</a>
        <a href="#include">מה כלול</a>
        <a href="#cost">מחיר ותנאים</a>
      </nav>
      <div className="editorial-journey-printable" ref={journey}>
        <section className="editorial-overview" id="overview">
          <div>
            <p className="editorial-kicker"><SiteText contentKey="text.editorial.text7" /></p>
            <h2>על המסע</h2>
          </div>
          <div>
            <details className="editorial-disclosure">
              <summary><SiteText contentKey="text.editorial.text8" /></summary>
              <ArchiveBlocks blocks={sourceBlocks(sections.overview)} />
            </details>
            <ArchiveBlocks blocks={sourceBlocks(intro.slice(0, 2))} />
          </div>
        </section>
        <section className="editorial-highlights">
          {[1,2,3].map(number => <article key={number}>
            <AdminEditButton scope="copy" contentKey={`april.highlight.${number}`}>עריכת נקודת עניין / Edit highlight</AdminEditButton>
            <span aria-hidden="true">0{number}</span>
            <h3>{copy(content, `april.highlight.${number}.title`)}</h3>
            <p>{copy(content, `april.highlight.${number}.body`)}</p>
          </article>)}
        </section>
        <section id="route" className="editorial-route">
          <div>
            <AdminEditButton scope="copy" contentKey="april.route">עריכת תחנות המסלול / Edit route stops</AdminEditButton>
            <p className="editorial-kicker"><SiteText contentKey="text.editorial.text9" /></p>
            <h2>הדרך שלנו</h2>
            <p><SiteText contentKey="text.editorial.text10" /></p>
          </div>
          <ol aria-label="סדר הערים במסלול">
            {copy(content, "april.route.stops").split("\n").map((city, index) => <li key={`${city}-${index}`}>{city}</li>)}
          </ol>
        </section>
        <section id="journy" className="editorial-itinerary">
          <div className="editorial-section-heading">
            <div>
              <p className="editorial-kicker">לאורך הדרך</p>
              <h2><SiteText contentKey="text.editorial.text11" /></h2>
            </div>
            <ItineraryControls scope={journey} />
          </div>

          <div className="editorial-day-list">
            <AdminManageButton pageId={page.id} mode="itinerary">הוספה, עריכה והסרה של ימים / Edit itinerary days</AdminManageButton>
            {sections.days.map((day, i) =>
              day.title ? (
                <details className="editorial-day" key={i} open={i === 0}>
                  <summary>
                    <span className="editorial-day-number" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3>{day.title}</h3>
                    <span className="editorial-toggle" aria-hidden="true" />
                  </summary>
                  {day.heading && <AdminBlockButton block={day.heading} />}
                  <ArchiveBlocks blocks={sourceBlocks(day.blocks)} />
                  {!day.blocks.length && <p>פרטי היום יתווספו בהמשך.</p>}
                </details>
              ) : (
                <ArchiveBlocks key={i} blocks={sourceBlocks(day.blocks)} />
              ),
            )}
          </div>
        </section>
        <Photograph name={page.heroMediaId ?? "bukhara"} slot="tour.april.interlude" className="editorial-interlude-photo" />
        <Team content={content} tour={page} />
        <section id="include" className="editorial-logistics">
          <div className="editorial-section-heading">
            <div>
              <p className="editorial-kicker">לתכנן בנחת</p>
              <h2><SiteText contentKey="text.editorial.text13" /></h2>
            </div>
          </div>

          <div className="editorial-logistics-grid">
            <div>
              <h3><SiteText contentKey="text.editorial.text15" /></h3>
              {included && (
                <ArchiveBlocks blocks={sourceBlocks(included.blocks)} />
              )}
            </div>
            <div>
              <h3><SiteText contentKey="text.editorial.text16" /></h3>
              {excluded && (
                <ArchiveBlocks blocks={sourceBlocks(excluded.blocks)} />
              )}

            </div>
          </div>
        </section>
        <section id="cost" className="editorial-pricing">
          <div>
            <p className="editorial-kicker"><SiteText contentKey="text.editorial.text18" /></p>
            <h2>{sections.priceTitle}</h2>
            <a className="editorial-button" href="#contact">
              לשיחה על הטיול <span aria-hidden="true">←</span>
            </a>
          </div>
          <div>
            <ArchiveBlocks blocks={sourceBlocks(sections.prices)} />
          </div>
        </section>
        <section id="terms" className="editorial-terms">
          <p className="editorial-kicker"><SiteText contentKey="text.editorial.text22" /></p>
          <h2><SiteText contentKey="text.editorial.text23" /></h2>

          {sections.terms.map((s, i) =>
            s.title ? (
              <details className="editorial-disclosure" key={i}>
                <summary>{s.title}</summary>
                <ArchiveBlocks blocks={sourceBlocks(s.blocks)} />
              </details>
            ) : (
              <ArchiveBlocks key={i} blocks={sourceBlocks(s.blocks)} />
            ),
          )}
        </section>
        <Videos page={page} />
        {sections.more.length > 0 && (
          <details className="editorial-disclosure editorial-more">
            <summary><SiteText contentKey="text.editorial.text28" /></summary>
            <ArchiveBlocks blocks={sourceBlocks(sections.more)} />
          </details>
        )}
      </div>
      <EditorialContact content={content} />
    </article>
  );
}
