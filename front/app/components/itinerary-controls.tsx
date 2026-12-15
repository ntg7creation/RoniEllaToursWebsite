import { useEffect, useState, type RefObject } from "react";
import { Arrow } from "./travel-visuals";

export function TourActions() {
  return (
    <div className="tour-actions">
      <a className="editorial-button" href="#journy">לגלות את המסלול <Arrow down /></a>
      <a className="editorial-text-link" href="#contact">לשיחה על הטיול <Arrow /></a>
    </div>
  );
}

export function ItineraryControls({ scope }: { scope: RefObject<HTMLDivElement | null> }) {
  const [interactive, setInteractive] = useState(false);
  useEffect(() => {
    setInteractive(true);
    // Print the complete itinerary and terms, then restore the reader's selection.
    const opened = new Set<HTMLDetailsElement>();
    function beforePrint() {
      scope.current?.querySelectorAll("details").forEach(details => {
        if (!details.open) {
          opened.add(details);
          details.open = true;
        }
      });
    }
    function afterPrint() {
      opened.forEach(details => { details.open = false; });
      opened.clear();
    }
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      window.removeEventListener("beforeprint", beforePrint);
      window.removeEventListener("afterprint", afterPrint);
    };
  }, [scope]);

  function setDaysOpen(open: boolean) {
    scope.current?.querySelectorAll<HTMLDetailsElement>("#journy details").forEach(day => {
      day.open = open;
    });
  }
  if (!interactive) return null;
  return (
    <div className="editorial-itinerary-controls" role="group" aria-label="אפשרויות מסלול">
      <button type="button" onClick={() => setDaysOpen(true)}>פתיחת כל הימים</button>
      <button type="button" onClick={() => setDaysOpen(false)}>סגירת כל הימים</button>
      <button type="button" onClick={() => window.print()}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
          <path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM16 11h2" />
        </svg>
        הדפסה
      </button>
    </div>
  );
}
