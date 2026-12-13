import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FaTwitter, FaFacebookF, FaInstagram, FaLinkedinIn } from "react-icons/fa";
import logo from "./assets/logo-header.png";
import { ROUTES } from "./publicRoutes";

/* Header + footer shared by the public pages (search, all listings, about, login). */
const wrap = "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8";
const navBase = "font-label text-label-lg transition-colors duration-150";
const navIdle = `${navBase} text-light-on-primary hover:text-gold-accent`;
const navActive = `${navBase} text-gold-accent`;
const mobileLink = "rounded-md px-3 py-2 font-label text-label-lg hover:bg-light-primary";

// Safe fallback so a missing entry in publicRoutes.js can never crash the page.
const aboutPath = ROUTES.about ?? "/about";

const socials = [
  { label: "Twitter", href: "#twitter", Icon: FaTwitter },
  { label: "Instagram", href: "#instagram", Icon: FaInstagram },
  { label: "Facebook", href: "#facebook", Icon: FaFacebookF },
  { label: "LinkedIn", href: "#linkedin", Icon: FaLinkedinIn },
];

/**
 * active   which menu item to highlight ("home" | "search" | "all" | "about").
 *          If omitted it is worked out from the address.
 * action   optional { label, to }: shows a gold button instead of "Back to Home" (minimal header only)
 * minimal  simple header with only the logo and "Back to Home" (used by the login page)
 */
export default function PublicLayout({ active, minimal = false, action, children }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  const current =
    active ??
    (pathname === "/about" ? "about"
      : pathname.startsWith("/find-boardings") ? "search"
      : pathname.startsWith("/all-listings") ? "all"
      : pathname === "/" ? "home"
      : "");
  const cls = (name) => (current === name ? navActive : navIdle);
  const close = () => setOpen(false);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body antialiased">
      <header className="sticky top-0 z-30 bg-light-primary text-light-on-primary border-b border-light-primary-container">
        <div className={`${wrap} h-16 flex items-center justify-between gap-4 relative`}>
          <Link to={ROUTES.home} className="flex items-center gap-2 shrink-0">
            <img src={logo} alt="Boarding.lk" className="h-12 w-auto object-contain" />
          </Link>

          {minimal ? (
            action ? (
              <Link to={action.to} className="px-4 py-2 rounded bg-[#FDBF35] text-[#412D00] font-semibold text-sm hover:bg-[#F7D878]">{action.label}</Link>
            ) : (
              <Link to={ROUTES.home} className={navIdle}>Back to Home</Link>
            )
          ) : (
            <>
              <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
                <Link to={ROUTES.home} className={cls("home")}>Home</Link>
                <Link to={ROUTES.search} className={cls("search")}>Find Boardings</Link>
                <Link to={ROUTES.allListings} className={cls("all")}>All Listings</Link>
                <Link to={aboutPath} className={cls("about")}>About &amp; Contact</Link>
              </nav>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={ROUTES.login}
                  className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-md border border-light-on-primary/30 text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150"
                >
                  Sign In
                </Link>
                <Link
                  to={ROUTES.register}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg hover:bg-gold-accent transition-colors duration-150"
                >
                  List Your Property
                </Link>
                <button
                  className="md:hidden ml-1 rounded-md border border-light-on-primary/30 px-2.5 py-1 text-xl"
                  aria-label="Toggle menu"
                  aria-expanded={open}
                  onClick={() => setOpen(!open)}
                >
                  ☰
                </button>
              </div>

              {open && (
                <nav className="md:hidden absolute left-4 right-4 top-full mt-2 flex flex-col gap-1 rounded-[12px] bg-light-primary-container p-3 shadow-lg">
                  <Link to={ROUTES.home} onClick={close} className={mobileLink}>Home</Link>
                  <Link to={ROUTES.search} onClick={close} className={mobileLink}>Find Boardings</Link>
                  <Link to={ROUTES.allListings} onClick={close} className={mobileLink}>All Listings</Link>
                  <Link to={aboutPath} onClick={close} className={mobileLink}>About &amp; Contact</Link>
                  <Link to={ROUTES.login} onClick={close} className={`${mobileLink} sm:hidden`}>Sign In</Link>
                </nav>
              )}
            </>
          )}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer id="footer" className="bg-light-primary text-light-on-primary border-t border-light-primary-container">
        <div className={`${wrap} py-12 grid grid-cols-1 md:grid-cols-4 gap-8`}>
          <div className="md:col-span-2 flex flex-col gap-2">
            <div className="flex items-center">
              <img src={logo} alt="Boarding.lk" className="h-12 w-auto object-contain" />
            </div>
            <p className="text-body-md text-light-on-primary-container max-w-prose">
              Sri Lanka's dedicated student boarding marketplace, connecting university students with safe, verified accommodation near campus.
            </p>
            <div className="flex items-center gap-2 pt-2" aria-label="Social media">
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-9 h-9 rounded-full bg-light-primary-container text-light-on-primary-container hover:text-gold-accent flex items-center justify-center transition-colors"
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-label text-label-lg text-gold-accent">Platform</h3>
            <Link to={ROUTES.search} className="text-body-md text-light-on-primary-container hover:text-light-on-primary">Search Boardings</Link>
            <Link to={ROUTES.login} className="text-body-md text-light-on-primary-container hover:text-light-on-primary">Student Portal</Link>
            <Link to={ROUTES.login} className="text-body-md text-light-on-primary-container hover:text-light-on-primary">Owner &amp; Admin Sign In</Link>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-label text-label-lg text-gold-accent">Support</h3>
            <p className="text-body-md text-light-on-primary-container">support@boarding.lk</p>
            <p className="font-numeric text-body-md text-light-on-primary-container tabular-nums">+94 11 280 4500</p>
            <p className="text-body-sm text-light-on-primary-container">Wijerama, Nugegoda, Sri Lanka</p>
          </div>
        </div>
        <div className="border-t border-light-on-primary/15 py-4 text-center text-body-sm text-light-on-primary-container">
          © 2026 Boarding.lk — University Student Boarding Rental Platform.
        </div>
      </footer>
    </div>
  );
}