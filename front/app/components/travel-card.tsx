import { Link } from "react-router";
import type { SitePage } from "@roniella/shared/site-content";
import { AdminEditButton, AdminManageButton } from "./admin-context";
import { blockText, cardCopy } from "./content-sections";
import { SiteText } from "./site-content-context";
import { Arrow, PagePhotograph } from "./travel-visuals";

const publicationDate = new Intl.DateTimeFormat("he-IL", {
  day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem",
});

export function PublicationDate({ value }: { value: string }) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return <bdi>{value}</bdi>;
  return <time dateTime={value}>{publicationDate.format(date)}</time>;
}

export function TravelCard({ page, summary, featured = false, prioritySizes }: {
  page: SitePage;
  summary: string;
  featured?: boolean;
  prioritySizes?: string;
}) {
  const tour = page.pageType === "tour";
  const title = page.displayTitle ?? page.title;
  const Heading = featured ? "h3" : "h2";
  const facts = cardCopy(page, summary);
  const byline = tour && !page.tourDetails && page.blocks.find(
    block => block.type === "heading" && block.level === 2 && block.text.includes("עם "),
  );
  const guide = byline ? blockText(byline).split(/\n+/).filter(Boolean).at(-1) : facts.guide;
  const action = tour ? "למסלול ולפרטי המסע" : featured ? "להמשך הקריאה" : "לקריאת המאמר";
  return (
    <article className={`card destination-card ${tour ? "tour-card" : "post-card"}`}>
      <PagePhotograph page={page} linked placeholder={tour} priority={!!prioritySizes} sizes={prioritySizes} />
      <div className="card-body">
        {tour ? (
          <AdminEditButton scope="trip" contentKey={page.id}>עריכת כל פרטי הטיול / Edit tour details and dates</AdminEditButton>
        ) : (
          <AdminManageButton pageId={page.id} mode="settings" collection="article">עריכת המאמר והתמונה / Edit article and photo</AdminManageButton>
        )}
        {tour && (facts.dates || facts.duration || facts.status) && (
          <div className="card-schedule">
            {facts.dates && <bdi dir="ltr">{facts.dates}</bdi>}
            {facts.duration && <span>{facts.duration}</span>}
            {facts.status && <span className="status-pill">{facts.status}</span>}
          </div>
        )}
        {!tour && (
          <p className="editorial-kicker">
            {featured ? <SiteText contentKey="text.editorial.text3" />
              : page.publicationDate ? <PublicationDate value={page.publicationDate} /> : "מהבלוג"}
          </p>
        )}
        <Heading>
          <Link to={page.path} prefetch="intent">{title}</Link>
        </Heading>
        {facts.summary && <p className="card-description">{facts.summary}</p>}
        {tour && (guide || (!featured && facts.price)) && (
          <dl className="trip-facts">
            {guide && <div><dt>הדרכה</dt><dd>{guide}</dd></div>}
            {!featured && facts.price && <div><dt>מחיר</dt><dd>{facts.price}</dd></div>}
          </dl>
        )}
        <Link className="card-link" prefetch="intent" to={page.path} aria-label={`${action}: ${page.title}`}>
          {action} <Arrow />
        </Link>
      </div>
    </article>
  );
}
