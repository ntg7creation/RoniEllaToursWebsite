import { useEffect, useRef, useState } from "react";
import { Form, Link, useNavigation } from "react-router";
import type { PublicSiteContent, SitePage } from "@roniella/shared/site-content";
import { AdminEditButton } from "./admin-context";
import { Arrow } from "./travel-visuals";

export function GalleryPage({ page, content, total }: { page: SitePage; content: PublicSiteContent; total: number }) {
  const gallery = content.gallery;
  const navigation = useNavigation();
  const shuffling = navigation.state !== "idle" && navigation.formAction === page.path;
  const dialog = useRef<HTMLDialogElement>(null);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const photos = gallery?.photos ?? [];
  const active = selected === null ? null : photos[selected];
  useEffect(() => {
    if (active && !dialog.current?.open) dialog.current?.showModal();
  }, [active]);
  useEffect(() => {
    dialog.current?.close();
    setSelected(null);
  }, [gallery]);
  const step = (direction: number) => setSelected(index => index === null || !photos.length ? null : (index + direction + photos.length) % photos.length);
  const shuffleButton = (
    <button className="button" type="submit" disabled={shuffling}>
      {shuffling ? "טוענים תמונות…" : gallery?.shuffleLabel}
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 10a8 8 0 1 0-.7 6M20 4v6h-6" />
      </svg>
    </button>
  );
  return (
    <article className="gallery-page">
      <header className="gallery-heading">
        <div>
          <AdminEditButton scope="gallery" contentKey="gallery">עריכת פתיח הגלריה / Edit gallery introduction</AdminEditButton>
          <p className="editorial-kicker">{gallery?.heading ?? "רגעים מהמסעות שלנו"}</p>
          <h1>{page.title}</h1>
          <p className="gallery-introduction">{gallery?.introduction}</p>
        </div>
        {gallery && <div className="gallery-actions">
          {photos.length > 0 && <Form method="get" action={page.path} preventScrollReset>
            {shuffleButton}
          </Form>}
          <a className="editorial-text-link" href={gallery.albumUrl} rel="noreferrer">{gallery.openAlbumLabel} <span aria-hidden="true">↗</span></a>
        </div>}
      </header>
      {photos.length > 0 ? <>
        <div className="gallery-note">
          <p>{gallery?.sourceLabel}</p>
          <p>{photos.length} מתוך {total} תצלומים <span aria-hidden="true">·</span> לחצו על תמונה להגדלה</p>
        </div>
        <div className="gallery-wall" aria-busy={shuffling}>
          {photos.map((photo, index) => <figure className="gallery-memory" key={photo.id} data-photo-id={photo.id}>
            <a href={photo.src} aria-label={`הגדלה: ${photo.alt}`} onClick={event => {
              if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault(); setSelected(index);
            }}>
              <img src={photo.src} srcSet={photo.variants.map(variant => `${variant.src} ${variant.width}w`).join(", ")}
                sizes="(max-width: 560px) 93vw, (max-width: 900px) 46vw, (max-width: 1380px) 31vw, 423px"
                width={photo.width} height={photo.height} alt={photo.alt}
                loading={index < 2 ? "eager" : "lazy"} decoding="async" />
              <span className="gallery-enlarge" aria-hidden="true">הגדלה ↗</span>
            </a>
            <AdminEditButton scope="media" contentKey={photo.id}>עריכת תיאור התמונה / Edit image alt text</AdminEditButton>
          </figure>)}
        </div>
        <div className="gallery-ending">
          <p>יש עוד הרבה רגעים לגלות.</p>
          <Form method="get" action={page.path}>
            {shuffleButton}
          </Form>
          <Link to="/tours/" className="editorial-text-link">למסעות הבאים שלנו <span aria-hidden="true">←</span></Link>
        </div>
      </> : <p className="empty-state">התמונות יופיעו כאן לאחר עדכון האלבום. בינתיים אפשר לבקר באלבום המלא.</p>}
      <dialog ref={dialog} className="gallery-viewer" aria-labelledby="gallery-photo-title" aria-describedby="gallery-photo-description"
        onClose={() => { swipe.current = null; setSelected(null); }}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onKeyDown={event => {
          if (event.key === "Tab") {
            const controls = event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not([disabled])");
            const first = controls[0], last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
          }
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault(); step(event.key === "ArrowLeft" ? 1 : -1);
          }
        }}>
        <div className="gallery-viewer-content">
          <div className="gallery-viewer-toolbar">
            <h2 id="gallery-photo-title">{selected === null ? "תצלום מהמסע" : `תמונה ${selected + 1} מתוך ${photos.length}`}</h2>
            <button type="button" autoFocus onClick={() => dialog.current?.close()}>סגירה <span aria-hidden="true">×</span></button>
          </div>
          <div className="gallery-viewer-stage"
            onPointerDown={event => {
              swipe.current = event.isPrimary && event.pointerType === "touch" && (window.visualViewport?.scale ?? 1) <= 1
                ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
            }}
            onPointerCancel={() => { swipe.current = null; }}
            onPointerUp={event => {
              const start = swipe.current;
              swipe.current = null;
              if (!start || start.id !== event.pointerId) return;
              const dx = event.clientX - start.x;
              const dy = event.clientY - start.y;
              // In RTL the next image is on the left. Drag right to bring it into view.
              if (Math.abs(dx) > Math.max(44, 1.5 * Math.abs(dy))) step(dx > 0 ? 1 : -1);
            }}
          >
            {active && <img src={active.src} alt={active.alt} width={active.width} height={active.height} />}
            <p id="gallery-photo-description" className="gallery-photo-description" aria-live="polite" aria-atomic="true">{active?.alt}</p>
          </div>
          <div className="gallery-viewer-navigation">
            <button type="button" onClick={() => step(-1)}><Arrow /> התמונה הקודמת</button>
            <button type="button" onClick={() => step(1)}>התמונה הבאה <Arrow /></button>
          </div>
        </div>
      </dialog>
    </article>
  );
}
