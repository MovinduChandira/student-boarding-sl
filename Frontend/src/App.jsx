import { useState } from "react";
import { FaTwitter, FaFacebookF, FaInstagram, FaLinkedinIn } from "react-icons/fa";
import { FiArrowRightCircle } from "react-icons/fi";
import { Link } from "react-router-dom";

/* ---------- Data ---------- */
const stats = [
  { icon: "house", value: "12+", label: "Boarding areas covered" },
  { icon: "building", value: "150+", label: "Active Listings" },
  { icon: "users", value: "100+", label: "Registered Students" },
  { icon: "star", value: "4.6/5", label: "Average Rating" },
];

const listings = [
  { id: 1, type: "Shared Room", place: "Pasal Mawatha, Nugegoda, Colombo", price: "Rs. 10,000/ month", img: "/images/shared-room.jpg" },
  { id: 2, type: "Twin Room", place: "Nugegoda, Colombo", price: "Rs. 12,000/ month", img: "/images/twin-room.jpg" },
  { id: 3, type: "Single Room", place: "Maharagama, Colombo", price: "Rs. 15,000/ month", img: "/images/single-room.jpg" },
];

const studentReviews = [
  { stars: 5, text: "\"I'm from Jaffna and knew nothing about Nugegoda when I started my first year. Boarding.lk showed me the distance to campus and real photos before I even messaged the owner. Found my room in two days.\"", name: "Nimasha Perera, Faculty of Computing, 1st year" },
  { stars: 4, text: "\"What I liked most was messaging the owner directly instead of going through a broker. No extra fees, no pressure, and I could ask about meals and Wi-Fi before deciding.\"", name: "Kasun Fernando, Faculty of Management Studies, 2nd year" },
];

const ownerReviews = [
  { stars: 5, text: "\"My annex used to sit empty for weeks between tenants. After listing on Boarding.lk, I started getting genuine student inquiries within days, not random calls from people who weren't even students.\"", name: "Mrs. Chandrika Wijesinghe, Boarding Owner, Nugegoda" },
  { stars: 4, text: "\"The review system keeps both sides honest. I know the students contacting me are verified, and they can see I'm a trusted owner too. It just makes the whole process smoother.\"", name: "Mr. Sunil Rathnayake, Boarding Owner, Gangodawila" },
];

/* ---------- Icons ---------- */
const ACCENT_BLUE = "#2563EB";
function StatIcon({ name }) {
  const common = { width: 28, height: 28, viewBox: "0 0 24 24", fill: ACCENT_BLUE };
  if (name === "house") return <svg {...common}><path d="M12 3 1.5 12.5H5V21h5.5v-6h3v6H19v-8.5h3.5z" /></svg>;
  if (name === "building")
    return (
      <svg {...common}>
        <path d="M3 21V9h7v12zm8 0V3h10v18zM5 11v2h2v-2zm0 4v2h2v-2zm8-9v2h2V6zm4 0v2h2V6zm-4 4v2h2v-2zm4 0v2h2v-2zm-4 4v2h2v-2zm4 0v2h2v-2z" fillRule="evenodd" />
      </svg>
    );
  if (name === "users")
    return (
      <svg {...common}>
        <circle cx="12" cy="7" r="3.2" /><circle cx="5" cy="9" r="2.6" /><circle cx="19" cy="9" r="2.6" />
        <path d="M6.5 19c0-3.2 2.5-5.5 5.5-5.5s5.5 2.3 5.5 5.5zM0 17c0-2.3 1.8-4 4.2-4 .8 0 1.6.2 2.2.6C5 14.8 4.3 16 4.2 17zm24 0c0-2.3-1.8-4-4.2-4-.8 0-1.6.2-2.2.6 1.4 1.2 2.1 2.4 2.2 3.4z" />
      </svg>
    );
  return <svg {...common}><polygon points="12,1.5 15,8.8 23,9.4 17,14.6 18.8,22.4 12,18.3 5.2,22.4 7,14.6 1,9.4 9,8.8" /></svg>;
}

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
const PinIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...stroke}>
    <path d="M12 21.5s7-6.4 7-12a7 7 0 0 0-14 0c0 5.6 7 12 7 12z" /><circle cx="12" cy="9.5" r="2.6" />
  </svg>
);
const HeartIcon = ({ filled }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} fill={filled ? "#e11d48" : "none"} stroke={filled ? "#e11d48" : "#334155"}>
    <path d="M12 20.5s-8-5-8-10.5A4.6 4.6 0 0 1 12 7.2 4.6 4.6 0 0 1 20 10c0 5.5-8 10.5-8 10.5z" />
  </svg>
);
const PhoneIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...stroke}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
);
const MailIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...stroke}>
    <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" />
  </svg>
);

/* ---------- Sections ---------- */
function Navbar() {
  const [open, setOpen] = useState(false);

  const goToFooter = (e) => {
    e.preventDefault();
    document.getElementById("footer")?.scrollIntoView({ behavior: "smooth" });
    setOpen(false);
  };

  const links = [
    { label: "Home", to: "/" },
    { label: "Login", to: "/login" },
  ];

  const linkStyle =
    "relative py-1.5 text-slate-700 transition hover:text-blue-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:rounded-full after:bg-blue-600 after:transition-all after:duration-300 hover:after:w-full";

  return (
    <header className="sticky top-0 z-30 mx-auto max-w-[1200px] px-4 pt-4 md:px-8">
      <div className="glass-panel relative flex items-center justify-between rounded-2xl px-4 py-2.5 md:px-7">
        <Link to="/" className="inline-flex items-center rounded-xl bg-[#0A2558] px-3.5 py-1.5 shadow-sm">
          <img src="/images/logo.png" alt="boarding.lk" className="h-[38px] w-auto object-contain md:h-[44px]" />
        </Link>

        <nav className="hidden items-center gap-9 text-sm font-bold md:flex">
          {links.map((l) => (
            <Link key={l.label} to={l.to} className={linkStyle}>
              {l.label}
            </Link>
          ))}
          <a href="#footer" onClick={goToFooter} className={linkStyle}>
            About Us
          </a>
          <Link
            to="/Register"
            className="rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/25 transition hover:from-blue-500 hover:to-sky-400"
          >
            Join Now
          </Link>
        </nav>

        <button
          className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-2xl text-slate-800 md:hidden"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>

        {open && (
          <nav className="glass-panel absolute left-0 right-0 top-full z-20 mt-2 flex flex-col gap-2 rounded-2xl p-4 text-sm font-bold text-slate-800 md:hidden">
            {links.map((l) => (
              <Link key={l.label} to={l.to} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-blue-50 hover:text-blue-600">
                {l.label}
              </Link>
            ))}
            <a href="#footer" onClick={goToFooter} className="rounded-xl px-3 py-2.5 hover:bg-blue-50 hover:text-blue-600">
              About Us
            </a>
          </nav>
        )}
      </div>
    </header>
  );
}

function Hero() {
  const [query, setQuery] = useState("");
  return (
    <section className="mx-auto mt-6 max-w-[1200px] px-4 md:px-8">
      <div className="glass-blue relative overflow-hidden rounded-3xl px-6 py-10 text-white md:px-12 md:py-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />

        <div className="relative grid items-center gap-10 md:grid-cols-[1.25fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/35 bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-sky-200 backdrop-blur-md">
              JOIN FOR FREE · VERIFIED STUDENT HOUSING
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.12] tracking-tight md:text-[50px]">
              Find Your{" "}
              <span className="bg-gradient-to-r from-sky-200 via-cyan-100 to-white bg-clip-text text-transparent">
                Safe Boarding
              </span>
              <br />
              Stay Close to Campus
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-blue-100/90 md:text-lg">
              Get started with the easiest and most trusted way to find verified student boarding near your university.
            </p>

            <form
              className="mt-8 flex max-w-[500px] items-center rounded-2xl border border-white/30 bg-white/95 p-1.5 shadow-xl backdrop-blur-md"
              onSubmit={(e) => {
                e.preventDefault();
                console.log("Search:", query);
              }}
            >
              <span className="pl-3.5 text-blue-600"><PinIcon /></span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by location..."
                aria-label="Search by location"
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-400"
              />
              <button className="rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-7 py-2.5 text-sm font-bold text-white shadow-md transition hover:from-blue-500 hover:to-sky-400">
                Search
              </button>
            </form>

            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#listings"
                className="flex h-12 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-8 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                Explore more
              </a>
              <Link
                to="/Register"
                className="flex h-12 items-center justify-center rounded-xl bg-white px-8 text-sm font-extrabold text-blue-900 shadow-lg transition hover:bg-sky-50"
              >
                Join Now
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-white/25 bg-white/10 p-2.5 backdrop-blur-md">
            <img
              src="/images/hero.jpg"
              alt="Student boarding building"
              className="h-72 w-full rounded-2xl object-cover md:h-[380px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function WhyChooseUs() {
  return (
    <section className="mx-auto mt-16 grid max-w-[1200px] items-center gap-8 px-6 md:grid-cols-[360px_1fr] md:px-10">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">WHY CHOOSE US?</p>
        <h2 className="mt-2 text-3xl font-extrabold leading-tight text-slate-900">
          Your Trusted Partner in{" "}
          <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
            Student Housing
          </span>
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-slate-600 md:text-[15px]">
          At Boarding.lk, we make finding student accommodation simple, safe, and stress-free. Every listing is verified by our team, so you can search, compare, and connect with boarding owners near your campus with confidence.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="glass-card flex min-h-[144px] flex-col justify-between rounded-2xl p-4 transition hover:-translate-y-1 hover:border-blue-300"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 ring-1 ring-blue-200/80">
              <StatIcon name={s.icon} />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold leading-tight text-slate-900 md:text-[28px]">{s.value}</div>
              <div className="mt-0.5 text-xs font-semibold text-slate-500">{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ListingCard({ item }) {
  const [liked, setLiked] = useState(false);
  return (
    <article className="glass-card group flex h-full flex-col overflow-hidden rounded-3xl transition duration-300 hover:-translate-y-1.5 hover:border-blue-300">
      <div className="relative overflow-hidden">
        <img
          src={item.img}
          alt={item.type}
          className="h-[240px] w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <button
          onClick={() => setLiked(!liked)}
          aria-pressed={liked}
          aria-label="Save listing"
          className="absolute right-3.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/85 shadow-md backdrop-blur-md transition hover:scale-110"
        >
          <HeartIcon filled={liked} />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-xl font-bold text-slate-900">{item.type}</h3>
        <p className="mt-1.5 flex items-start gap-2 text-sm text-slate-500">
          <span className="mt-0.5 shrink-0 text-blue-600"><PinIcon size={18} /></span>
          <span>{item.place}</span>
        </p>
        <p className="mb-5 mt-4 text-xl font-extrabold text-blue-600">{item.price}</p>
        <Link
          to="/login"
          className="mt-auto block w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-2.5 text-center text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}

function RecentListings() {
  return (
    <section id="listings" className="mx-auto mt-20 max-w-[1200px] px-6 md:px-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">EXPLORE ACCOMMODATIONS</p>
          <h2 className="mt-1 text-3xl font-extrabold text-slate-900">Recent Listings</h2>
        </div>
        <Link
          to="/login"
          aria-label="Next listings"
          className="glass-card flex h-11 w-11 items-center justify-center rounded-full text-2xl text-blue-600 transition hover:bg-blue-600 hover:text-white"
        >
          <FiArrowRightCircle strokeWidth={1.7} />
        </Link>
      </div>
      <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {listings.map((l) => (
          <ListingCard key={l.id} item={l} />
        ))}
      </div>
    </section>
  );
}

function ReviewCard({ r }) {
  return (
    <figure className="glass-card relative rounded-2xl px-6 pb-5 pt-6">
      <div className="text-lg tracking-[0.3em] text-blue-600" aria-label={`${r.stars} out of 5 stars`}>
        {"★".repeat(r.stars)}
      </div>
      <span className="absolute right-6 top-2 text-5xl font-black leading-none text-blue-500/15" aria-hidden="true">❞</span>
      <blockquote className="mt-3 text-[15px] italic leading-relaxed text-slate-600">{r.text}</blockquote>
      <figcaption className="mt-4 text-sm font-bold text-blue-700">— {r.name}</figcaption>
    </figure>
  );
}

function Testimonials() {
  return (
    <section className="mx-auto mt-20 max-w-[1200px] px-6 pb-20 md:px-10">
      <div className="text-center">
        <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">TESTIMONIALS</p>
        <h2 className="mt-2 text-3xl font-extrabold text-slate-900">Real experiences and real stories</h2>
      </div>

      <div className="mx-auto mt-12 max-w-[960px]">
        <h3 className="mb-4 text-xs font-extrabold uppercase tracking-wider text-blue-600">Student testimonials</h3>
        <div className="grid gap-6 md:grid-cols-2">
          {studentReviews.map((r) => (
            <ReviewCard key={r.name} r={r} />
          ))}
        </div>

        <h3 className="mb-4 mt-12 text-xs font-extrabold uppercase tracking-wider text-blue-600">Boarding owner testimonials</h3>
        <div className="grid gap-6 md:grid-cols-2">
          {ownerReviews.map((r) => (
            <ReviewCard key={r.name} r={r} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const social = [
    { name: "Twitter", icon: <FaTwitter />, href: "#" },
    { name: "Facebook", icon: <FaFacebookF />, href: "#" },
    { name: "Instagram", icon: <FaInstagram />, href: "#" },
    { name: "LinkedIn", icon: <FaLinkedinIn />, href: "#" },
  ];

  return (
    <footer id="footer" className="glass-blue border-x-0 border-b-0 text-white">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-6 pb-8 pt-10 md:grid-cols-[1.2fr_0.8fr_0.9fr_1.3fr] md:px-10">
        <div>
          <img src="/images/logo.png" alt="boarding.lk" className="h-12 w-auto" />
          <p className="mt-3 max-w-[250px] text-sm leading-relaxed text-blue-100/80">
            A smart boarding rental platform connecting university students with verified boarding owners across Sri Lanka.
          </p>
          <div className="mt-4 flex gap-2.5">
            {social.map((s) => (
              <a
                key={s.name}
                href={s.href}
                aria-label={s.name}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-xs text-sky-200 transition hover:bg-white hover:text-blue-900"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-bold text-sky-200">Quick Links</h4>
          <ul className="mt-3 space-y-2 text-sm text-blue-100/80">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            <li><a href="#footer" className="hover:text-white">About Us</a></li>
            <li><span className="cursor-default">FAQ</span></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-sky-200">Our Services</h4>
          <ul className="mt-3 space-y-2 text-sm text-blue-100/80">
            <li>Verified Listings</li>
            <li>Reviews &amp; Ratings</li>
            <li>Report a Problem</li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-sky-200">Contact Info</h4>
          <ul className="mt-3 space-y-3 text-sm text-blue-100/80">
            <li className="flex gap-2.5"><span className="mt-0.5 text-sky-300"><PinIcon size={18} /></span>University of Sri Jayewardenepura, Gangodawila, Nugegoda</li>
            <li className="flex items-center gap-2.5"><span className="text-sky-300"><PhoneIcon /></span>+94 77 123 4567</li>
            <li className="flex items-center gap-2.5"><span className="text-sky-300"><MailIcon /></span>hello@boarding.lk</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15 px-6 py-5 text-center text-xs text-blue-200/75">
        <p>© 2026 Boarding.lk. All rights reserved. · Privacy Policy · Terms of Service</p>
      </div>
    </footer>
  );
}

/* ---------- Page ---------- */
export function Home() {
  return (
    <div className="app-bg min-h-screen text-slate-900">
      <Navbar />
      <main>
        <Hero />
        <WhyChooseUs />
        <RecentListings />
        <Testimonials />
      </main>
      <Footer />
    </div>
  );
}
