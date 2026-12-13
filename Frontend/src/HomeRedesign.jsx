import { Fragment, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaTwitter,
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
} from "react-icons/fa";
import {
  MdVerified,
  MdShield,
  MdSearch,
  MdArrowForward,
  MdStar,
  MdFavorite,
  MdFavoriteBorder,
  MdTravelExplore,
  MdChatBubble,
  MdRateReview,
  MdSchool,
  MdRealEstateAgent,
  MdCheckCircle,
} from "react-icons/md";
import logo from "./assets/logo-header.png";

/* ------------------------------------------------------------------
   ROUTES — change these to the real paths in your main.jsx.
   /login and /register already exist in your app. The others are
   guesses, so check them.
------------------------------------------------------------------- */
const ROUTES = {
  home: "/",
  login: "/login",
  register: "/Register",
  search: "/find-boardings",
  listings: "/find-boardings",
  student: "/login",
  details: (id) => `/boarding/${id}`,
};

/* ---------- Data (replace with your own arrays / API data) ---------- */
const heroStats = [
  { value: "140+", label: "Verified Listings" },
  { value: "1,850+", label: "USJ Students Housed" },
  { value: "4.8/5", label: "Student Rating" },
];

const featured = [
  {
    id: 1,
    image:"/images/image1.jpeg",
    title: "Wijerama Heights Residence",
    location: "Wijerama Junction, Nugegoda",
    rating: "4.9",
    price: "LKR 18,500/mo",
    distance: "450m from USJ",
    gender: "Girls Only",
    tags: ["Single Room", "Wi-Fi", "Attached Bath"],
  },
  {
    id: 2,
    image:"/images/image2.jpeg",
    title: "Sarasavi Twin Villa",
    location: "Soratha Mawatha, Gangodawila",
    rating: "4.7",
    price: "LKR 13,000/mo",
    distance: "300m from USJ",
    gender: "Boys Only",
    tags: ["Shared (2-Bed)", "Meals Included", "Parking"],
  },
  {
    id: 3,
    image:
      "/images/image3.jpeg",
    title: "Greenway Student Annex",
    location: "Old Kesbewa Rd, Nugegoda",
    rating: "4.8",
    price: "LKR 24,000/mo",
    distance: "850m from USJ",
    gender: "Any Gender",
    tags: ["Private Annex", "Kitchen", "CCTV Security"],
  },
];

const steps = [
  {
    icon: MdTravelExplore,
    gold: false,
    title: "Search by Campus & Budget",
    text: "Filter listings by exact distance to USJ gates, monthly rent in LKR, gender preference, and essential facilities.",
  },
  {
    icon: MdChatBubble,
    gold: true,
    title: "Message Verified Owners",
    text: "Chat directly with property owners inside Boarding.lk, ask about house rules, and schedule a safe daytime visit.",
  },
  {
    icon: MdRateReview,
    gold: false,
    title: "Move In & Review",
    text: "Rate your boarding experience with five-star reviews to help incoming batches choose trustworthy accommodation.",
  },
];

const studentPoints = [
  "Verified owner identities and admin-reviewed property listings",
  "Exact walking distance from USJ main gate and nearby bus routes",
  "Save favourites to your wishlist and compare monthly facilities",
];

const ownerPoints = [
  "First property advertisement is completely free to publish",
  "Manage room availability, inquiries, and occupancy in one portal",
  "Two-way student reviews to build a reliable house reputation",
];

const testimonials = [
  {
    quote:
      "“Finding a safe girls' boarding near Wijerama used to take weeks of walking around. I compared three places here and booked in two days.”",
    name: "Nethmi Fernando",
    role: "3rd Year, Management • USJ",
    image:
      "/images/user1.jpeg",
  },
  {
    quote:
      "“The distance badge and facility filters saved me from hidden bus fares. Everything matched the photos when I visited.”",
    name: "Kavinda Jayasuriya",
    role: "2nd Year, Applied Sciences • USJ",
    image:
      "/images/user2.jpeg",
    },
  {
    quote:
      "“Listing our Gangodawila annex took ten minutes. All four rooms were filled before the new semester started.”",
    name: "Rohan Wickramasinghe",
    role: "Verified Boarding Owner • Gangodawila",
    image:
    "/images/user3.jpeg",
   },
];

const socials = [
  { label: "Twitter", href: "#twitter", Icon: FaTwitter },
  { label: "Instagram", href: "#instagram", Icon: FaInstagram },
  { label: "Facebook", href: "#facebook", Icon: FaFacebookF },
  { label: "LinkedIn", href: "#linkedin", Icon: FaLinkedinIn },
];

/* ---------- Shared class strings ---------- */
const wrap = "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8";
const selectCls =
  "w-full rounded-[10px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary";
const h2Cls =
  "font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface";

export default function HomeRedesign() {
  const navigate = useNavigate();
  const [saved, setSaved] = useState({});

  const toggleWish = (id) => setSaved((s) => ({ ...s, [id]: !s[id] }));

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(new FormData(e.currentTarget));
    navigate(`${ROUTES.search}?${params.toString()}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body antialiased">
      {/* ---------- Header ---------- */}
      <header className="sticky top-0 z-30 bg-light-primary text-light-on-primary border-b border-light-primary-container">
        <div className={`${wrap} h-16 flex items-center justify-between gap-4`}>
          <Link to={ROUTES.home} className="flex items-center gap-2 shrink-0">
            <img src={logo} alt="Boarding.lk" className="h-12 w-auto object-contain" />
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
            <Link to={ROUTES.home} className="font-label text-label-lg text-gold-accent transition-colors duration-150">Home</Link>
            <Link to={ROUTES.search} className="font-label text-label-lg text-light-on-primary hover:text-gold-accent transition-colors duration-150">Find Boardings</Link>
            <Link to={ROUTES.listings} className="font-label text-label-lg text-light-on-primary hover:text-gold-accent transition-colors duration-150">All Listings</Link>
            <a href="#footer" className="font-label text-label-lg text-light-on-primary hover:text-gold-accent transition-colors duration-150">About &amp; Contact</a>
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
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ---------- Hero ---------- */}
        <section className="relative bg-light-primary text-light-on-primary overflow-hidden">
          <div className={`${wrap} py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center`}>
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container">
                <MdVerified className="text-title-md text-gold-accent" aria-hidden="true" />
                <span className="font-label text-label-md">
                  Verified Student Accommodation • University of Sri Jayewardenepura
                </span>
              </div>
              <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-primary text-balance">
                Find Your Perfect Boarding Place Near Your University
              </h1>
              <p className="text-body-lg text-light-on-primary-container max-w-prose text-pretty">
                Browse verified single rooms, shared rooms, and student annexes within walking distance of Wijerama, Gangodawila, and Nugegoda—with transparent pricing and direct owner messaging.
              </p>
              <div className="flex flex-wrap items-center gap-6 pt-1">
                {heroStats.map((s, i) => (
                  <Fragment key={s.label}>
                    {i > 0 && <div className="w-px h-8 bg-light-on-primary/20" />}
                    <div className="flex items-center gap-2">
                      <span className="font-numeric text-headline-md text-gold-accent font-semibold tabular-nums">{s.value}</span>
                      <span className="text-body-sm text-light-on-primary-container">{s.label}</span>
                    </div>
                  </Fragment>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[16px] overflow-hidden border border-light-on-primary/15 shadow-lg bg-light-primary-container">
                <img
                  src="/images/home.jpeg"
                  alt="Modern student boarding house near University of Sri Jayewardenepura"
                  className="w-full aspect-[16/10] object-cover"
                />
                <div className="p-4 flex items-center justify-between gap-4 bg-light-primary-container">
                  <div>
                    <p className="font-headline text-title-md text-light-on-primary">Wijerama &amp; Gangodawila</p>
                    <p className="text-body-sm text-light-on-primary-container">From LKR 12,000/mo • 5 min walk to Gate 1</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                    <MdShield className="text-body-md" aria-hidden="true" />
                    Safe Pick
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Quick search ---------- */}
        <section className={`${wrap} -mt-7 relative z-20`}>
          <form
            onSubmit={handleSearch}
            className="bg-light-surface-container-lowest rounded-[16px] shadow-md border border-light-outline-variant/60 p-4 lg:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
          >
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">University</span>
              <select name="university" className={selectCls} defaultValue="usj">
                <option value="usj">Univ. of Sri Jayewardenepura</option>
                <option value="colombo">University of Colombo</option>
                <option value="moratuwa">University of Moratuwa</option>
                <option value="kelaniya">University of Kelaniya</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">Location</span>
              <select name="location" className={selectCls} defaultValue="all">
                <option value="all">All USJ Areas</option>
                <option value="wijerama">Wijerama Junction</option>
                <option value="gangodawila">Gangodawila</option>
                <option value="nugegoda">Nugegoda</option>
                <option value="maharagama">Maharagama</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">Max Monthly Rent</span>
              <select name="price" className={selectCls} defaultValue="any">
                <option value="any">Any Budget</option>
                <option value="15000">Up to LKR 15,000</option>
                <option value="22000">Up to LKR 22,000</option>
                <option value="30000">Up to LKR 30,000</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">Room Type</span>
              <select name="roomType" className={selectCls} defaultValue="all">
                <option value="all">All Room Types</option>
                <option value="single">Single Room</option>
                <option value="shared">Shared Room (2-Bed)</option>
                <option value="annex">Private Annex</option>
              </select>
            </label>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[10px] bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150"
            >
              <MdSearch className="text-title-md" aria-hidden="true" />
              Search Boardings
            </button>
          </form>
        </section>

        {/* ---------- Featured ---------- */}
        <section className={`${wrap} py-16`}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className={h2Cls}>Featured Boarding Places</h2>
              <p className="text-body-md text-light-on-surface-variant mt-1">
                Hand-checked student rooms near University of Sri Jayewardenepura
              </p>
            </div>
            <Link
              to={ROUTES.listings}
              className="inline-flex items-center gap-1 font-label text-label-lg text-light-primary hover:underline shrink-0"
            >
              <span>View All 142 Listings</span>
              <MdArrowForward className="text-title-md" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {featured.map((p) => (
              <article
                key={p.id}
                className="bg-light-surface-container-lowest rounded-[12px] border border-light-outline-variant/60 shadow-sm overflow-hidden flex flex-col h-full"
              >
                <div className="relative aspect-[4/3] bg-light-surface-container">
                  <img src={p.image} alt={p.title} className="w-full h-full object-cover" />
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                    <MdVerified className="text-body-md" aria-hidden="true" />
                    Verified
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md">
                    {p.gender}
                  </span>
                </div>
                <div className="p-6 flex flex-col gap-2 flex-1">
                  <header className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-headline text-title-lg text-light-on-surface">{p.title}</h3>
                      <p className="text-body-sm text-light-on-surface-variant">{p.location}</p>
                    </div>
                    <div className="inline-flex items-center gap-1 shrink-0">
                      <MdStar className="text-gold-accent text-title-md" aria-hidden="true" />
                      <span className="font-label text-label-md tabular-nums">{p.rating}</span>
                    </div>
                  </header>
                  <div className="flex items-baseline justify-between pt-1">
                    <span className="font-numeric text-title-lg text-light-primary font-semibold tabular-nums">{p.price}</span>
                    <span className="font-numeric text-body-sm text-light-on-surface-variant tabular-nums">{p.distance}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {p.tags.map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded-[6px] bg-light-surface-container-low text-light-on-surface-variant text-label-md">
                        {t}
                      </span>
                    ))}
                  </div>
                  <footer className="pt-4 mt-auto border-t border-light-outline-variant/40 flex items-center justify-between gap-2">
                    <Link
                      to={ROUTES.details(p.id)}
                      className="inline-flex items-center justify-center flex-1 px-4 py-2 rounded-[10px] bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150"
                    >
                      View Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleWish(p.id)}
                      aria-label="Save to wishlist"
                      aria-pressed={!!saved[p.id]}
                      className={`inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-150 ${
                        saved[p.id] ? "text-light-error" : "text-light-primary"
                      }`}
                    >
                      {saved[p.id] ? (
                        <MdFavorite className="text-title-lg" aria-hidden="true" />
                      ) : (
                        <MdFavoriteBorder className="text-title-lg" aria-hidden="true" />
                      )}
                    </button>
                  </footer>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how-it-works" className="bg-light-surface-container-low py-16 border-y border-light-outline-variant/40">
          <div className={wrap}>
            <div className="max-w-2xl mb-8">
              <h2 className={h2Cls}>How Boarding.lk Works</h2>
              <p className="text-body-md text-light-on-surface-variant mt-1">
                From campus search to moving in—structured for student safety and owner clarity.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {steps.map(({ icon: Icon, gold, title, text }) => (
                <div key={title} className="bg-light-surface-container-lowest rounded-[12px] border border-light-outline-variant/60 p-6 flex flex-col gap-2">
                  <div
                    className={`w-11 h-11 rounded-[10px] flex items-center justify-center ${
                      gold
                        ? "bg-light-secondary-container text-light-on-secondary-container"
                        : "bg-light-primary text-light-on-primary"
                    }`}
                  >
                    <Icon className="text-headline-sm" aria-hidden="true" />
                  </div>
                  <h3 className="font-headline text-title-lg text-light-on-surface pt-1">{title}</h3>
                  <p className="text-body-md text-light-on-surface-variant text-pretty">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Students & owners ---------- */}
        <section className={`${wrap} py-16`}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            <div className="bg-light-surface-container-lowest rounded-[16px] border border-light-outline-variant/60 p-8 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <MdSchool className="text-light-primary text-headline-md" aria-hidden="true" />
                <h2 className="font-headline text-headline-md text-light-primary">For University Students</h2>
              </div>
              <ul className="flex flex-col gap-2 text-body-md text-light-on-surface-variant">
                {studentPoints.map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <MdCheckCircle className="text-success text-title-md shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 mt-auto">
                <Link
                  to={ROUTES.search}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-[10px] bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150"
                >
                  Explore Student Listings
                </Link>
              </div>
            </div>

            <div className="bg-light-primary text-light-on-primary rounded-[16px] p-8 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <MdRealEstateAgent className="text-gold-accent text-headline-md" aria-hidden="true" />
                <h2 className="font-headline text-headline-md text-light-on-primary">For Boarding Owners</h2>
              </div>
              <ul className="flex flex-col gap-2 text-body-md text-light-on-primary-container">
                {ownerPoints.map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <MdCheckCircle className="text-gold-accent text-title-md shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 mt-auto">
                <Link
                  to={ROUTES.register}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-[10px] bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg hover:bg-gold-accent transition-colors duration-150"
                >
                  Register as Boarding Owner
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Testimonials ---------- */}
        <section className="bg-light-surface-container-low py-16 border-t border-light-outline-variant/40">
          <div className={wrap}>
            <h2 className={`${h2Cls} mb-8`}>Trusted by Students &amp; Owners</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {testimonials.map((t) => (
                <blockquote
                  key={t.name}
                  className="bg-light-surface-container-lowest rounded-[12px] border border-light-outline-variant/60 p-6 flex flex-col gap-4"
                >
                  <div className="flex items-center gap-0.5 text-gold-accent">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <MdStar key={i} className="text-title-md" aria-hidden="true" />
                    ))}
                  </div>
                  <p className="text-body-md text-light-on-surface text-pretty">{t.quote}</p>
                  <footer className="flex items-center gap-2 mt-auto pt-2">
                    <img src={t.image} alt={t.name} className="w-10 h-10 rounded-full object-cover" />
                    <div>
                      <p className="font-label text-label-lg text-light-on-surface">{t.name}</p>
                      <p className="text-body-sm text-light-on-surface-variant">{t.role}</p>
                    </div>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ---------- Footer ---------- */}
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
            <Link to={ROUTES.student} className="text-body-md text-light-on-primary-container hover:text-light-on-primary">Student Portal</Link>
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