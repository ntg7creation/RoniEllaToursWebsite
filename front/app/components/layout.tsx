import { useEffect, useRef, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { paths, type SiteSettings } from "@roniella/shared";
import { Arrow, CompassRose } from "./travel-visuals";
import { SocialLinks } from "./social-links";
import { AdminEditButton, AdminLogout } from "./admin-context";
const fallbackSettings: SiteSettings = {
  businessName: "טיולי העולם העתיק",
  language: "he",
  timezone: "Asia/Jerusalem",
  contact: { phone: "073-3744686", email: "roniellatours@gmail.com" },
  navigation: [
    { label: "ראשי", path: paths.home },
    { label: "הטיולים שלנו", path: paths.tours },
    { label: "יצירת קשר", path: paths.contact },
  ],
  footerLinks: [
    { label: "מדיניות פרטיות", path: paths.privacy },
    { label: "הצהרת נגישות", path: paths.accessibility },
  ],
  featuredPostIds: [],
  featuredTourIds: [],
};
export function SiteLayout({
  settings = fallbackSettings,
  notice = "לבירור פרטים עדכניים פנו אלינו.",
  showReviewNote = false,
  editorial = true,
  presentation,
  additionalFooterLinks = [],
  children,
}: {
  settings?: SiteSettings;
  notice?: string;
  showReviewNote?: boolean;
  editorial?: boolean;
  presentation?: Record<string, string>;
  additionalFooterLinks?: SiteSettings["footerLinks"];
  children: ReactNode;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const header = useRef<HTMLElement>(null);
  const location = useLocation();
  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [location.key]);
  useEffect(() => {
    const panel = menu.current;
    if (!panel) return;
    function closeOutside(event: Event) {
      if (panel?.open && event.target instanceof Node && !panel.contains(event.target)) {
        panel.open = false;
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, []);
  useEffect(() => {
    if (!header.current) return;
    const measure = () => {
      if (menu.current?.open && !menu.current.offsetWidth) menu.current.open = false;
      const height = header.current?.getBoundingClientRect().height ?? 0;
      const tall = height > window.innerHeight * .45;
      header.current?.classList.toggle("site-header-tall", tall);
      document.documentElement.style.setProperty("--site-header-height", `${tall ? 0 : height}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header.current);
    if (menu.current) observer.observe(menu.current);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); document.documentElement.style.removeProperty("--site-header-height"); };
  }, []);
  const navigationLinks = editorial
    ? settings.navigation.filter((l) =>
        [paths.home, paths.tours, paths.about, paths.guides, paths.blog, "/gallery/"].some(
          (path) => path === l.path,
        ),
      )
    : settings.navigation;
  // Publication checks use no-store, so an intent prefetch would be repeated on click.
  const navigation = navigationLinks.map((link) => (
    <li key={link.path}>
      <NavLink end={link.path === "/"} to={link.path}>
        {link.label}
      </NavLink>
    </li>
  ));
  return (
    <div className={editorial ? "editorial-shell" : undefined}>
      <header className="site-header" ref={header}>
        <div className="container header-inner">
          <Link className="brand" to={paths.home}>
            <CompassRose className="brand-mark" />
            <span className="brand-name">
              {settings.businessName}
              <span><bdi lang="en">RONIELLA TOURS</bdi> · תרבות והיסטוריה</span>
            </span>
            <span className="visually-hidden"> — דף הבית</span>
          </Link>
          <AdminLogout />
          <nav className="desktop-nav" aria-label="ניווט ראשי">
            <ul>{navigation}</ul>
          </nav>
          {editorial && (
            <>
              <a
                className="header-phone"
                href={`tel:${settings.contact.phone.replace(/[ -]/g, "")}`}
                aria-label={`התקשרו אלינו ${settings.contact.phone}`}
              >
                <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                  <path d="M7.5 3H4.4A1.4 1.4 0 0 0 3 4.5C3.8 13.4 10.6 20.2 19.5 21a1.4 1.4 0 0 0 1.5-1.4v-3.1l-5-2.1-2 2.2a16.6 16.6 0 0 1-6.6-6.6L9.6 8Z" />
                </svg>
              </a>
              <Link to={paths.contact} className="editorial-header-contact">
                בואו נדבר <Arrow />
              </Link>
            </>
          )}
          <details
            className="mobile-menu"
            ref={menu}
            onKeyDown={(event) => {
              if (event.key === "Escape" && menu.current) {
                menu.current.open = false;
                menu.current.querySelector("summary")?.focus();
              }
            }}
          >
            <summary>
              <span className="menu-label">תפריט</span>
              <span className="menu-icon" aria-hidden="true" />
            </summary>
            <nav
              aria-label="ניווט ראשי במובייל"
              onClick={(event) => {
                if (menu.current && event.target instanceof Element && event.target.closest("a")) menu.current.open = false;
              }}
            >
              <ul>
                {navigation}
                {editorial && (
                  <li>
                    <NavLink to={paths.contact}>יצירת קשר <Arrow /></NavLink>
                  </li>
                )}
              </ul>
            </nav>
          </details>
        </div>
      </header>
      <main id="main-content" className="container main-content" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer" id="footer-1">
        <div className="container">
          <div className="footer-main">
          <div className="footer-heading">
            <AdminEditButton scope="copy" contentKey="footer">עריכת טקסט בתחתית האתר / Edit footer copy</AdminEditButton>
            <CompassRose />
            <p className="footer-brand">{settings.businessName}</p>
            <p>{presentation?.["footer.tagline"] ?? "היסטוריה, תרבות ואנשים. בדרך אחרת."}</p>
            <p className="footer-invitation">{presentation?.["footer.invitation"] ?? "מסעות שמתחילים בסקרנות"}</p>
          </div>
          <nav aria-label="לגלות עוד באתר">
            <p className="footer-label">להמשיך לגלות</p>
            <ul>
              {settings.navigation.filter((l) => l.path !== "/" && l.path !== paths.contact).map((l) => (
                <li key={l.path}>
                  <Link to={l.path}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="footer-contact">
            <p className="footer-label">כל מסע מתחיל בשיחה</p>
            <p>{notice}</p>
            <ContactLinks settings={settings} presentation={presentation} />
            <Link to={paths.contact} className="editorial-text-link">לכל דרכי הקשר <span aria-hidden="true">←</span></Link>
          </div>
          </div>
          <div className="footer-bottom">
          <nav aria-label="קישורים בתחתית האתר"><ul>{[...settings.footerLinks, ...additionalFooterLinks.filter(link => !settings.footerLinks.some(existing => existing.path === link.path))].filter((link) => [paths.privacy, paths.accessibility, "/prices-and-terms/"].some(path => path === link.path)).map((link) => <li key={link.path}><Link to={link.path}>{link.label}</Link></li>)}</ul></nav>
          {showReviewNote && (
            <p className="footer-note">סביבת פיתוח · התוכן מהאתר הקיים וטעון בדיקה לפני פרסום</p>
          )}
          </div>
        </div>
      </footer>
    </div>
  );
}
export function ContactLinks({ settings,presentation }: { settings: SiteSettings;presentation?:Record<string,string> }) {
  return (
    <div className="contact-links">
      <AdminEditButton scope="site" contentKey="site">עריכת פרטי העסק / Edit business and contact details</AdminEditButton>
      <a dir="ltr" href={`tel:${settings.contact.phone.replace(/[ -]/g, "")}`}>
        {settings.contact.phone}
      </a>
      <a dir="ltr" href={`mailto:${settings.contact.email}`}>
        {settings.contact.email}
      </a>
      {settings.contact.address && <p>{settings.contact.address}</p>}
      <SocialLinks presentation={presentation}/>
    </div>
  );
}
export function Breadcrumbs({
  title,
  parent,
}: {
  title: string;
  parent?: { title: string; path: string };
}) {
  return (
    <nav id="breadcrumbs" className="breadcrumbs" aria-label="מיקומך באתר">
      <ol>
        <li>
          <Link to={paths.home}>דף הבית</Link>
        </li>
        {parent && (
          <li>
            <Link to={parent.path}>{parent.title}</Link>
          </li>
        )}
        <li aria-current="page">{title}</li>
      </ol>
    </nav>
  );
}
export function PageHeading({
  title,
  summary,
}: {
  title: string;
  summary?: string;
}) {
  return (
    <header className="page-heading">
      <h1>{title}</h1>
      {summary && <p className="lead">{summary}</p>}
    </header>
  );
}
