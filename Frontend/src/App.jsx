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
const ACCENT_BLUE = "#5B86C9";
function StatIcon({ name }) {
  const common = { width: 22, height: 22, viewBox: "0 0 24 24", fill: ACCENT_BLUE };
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
const PinIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...stroke}>
    <path d="M12 21.5s7-6.4 7-12a7 7 0 0 0-14 0c0 5.6 7 12 7 12z" /><circle cx="12" cy="9.5" r="2.6" />
  </svg>
);
const HeartIcon = ({ filled }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} fill={filled ? "#e11d48" : "none"} stroke={filled ? "#e11d48" : "#475569"}>
    <path d="M12 20.5s-8-5-8-10.5A4.6 4.6 0 0 1 12 7.2 4.6 4.6 0 0 1 20 10c0 5.5-8 10.5-8 10.5z" />
  </svg>
);
const PhoneIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...stroke}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
);
const MailIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...stroke}>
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
    "relative py-1 text-[#294973] transition hover:text-[#5B86C9] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:rounded-full after:bg-[#5B86C9] after:transition-all after:duration-300 hover:after:w-full";

  return (
    <header className="sticky top-0 z-30 mx-auto max-w-[1100px] px-4 pt-3 md:px-6">
      <div className="liquid-glass relative flex items-center justify-between rounded-2xl px-4 py-2 md:px-6">
        <Link to="/" className="inline-flex items-center rounded-xl bg-[#5B86C9] px-3 py-1 shadow-xs">
          <img src="/images/logo.png" alt="boarding.lk" className="h-8 w-auto object-contain" />
        </Link>

        <nav className="hidden items-center gap-7 text-xs font-bold md:flex">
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
            className="rounded-xl bg-[#5B86C9] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#4A75BA]"
          >
            Join Now
          </Link>
        </nav>

        <button
          className="rounded-xl border border-[#C7DDFB] bg-white/80 px-2.5 py-1 text-xl text-[#1E3A5F] md:hidden"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>

        {open && (
          <nav className="glass-panel absolute left-0 right-0 top-full z-20 mt-2 flex flex-col gap-1.5 rounded-2xl p-3 text-xs font-bold text-[#1E3A5F] md:hidden">
            {links.map((l) => (
              <Link key={l.label} to={l.to} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2 hover:bg-[#EAF3FC]">
                {l.label}
              </Link>
            ))}
            <a href="#footer" onClick={goToFooter} className="rounded-xl px-3 py-2 hover:bg-[#EAF3FC]">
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
    <section className="mx-auto mt-5 max-w-[1100px] px-4 md:px-6">
      <div className="pastel-blue-surface relative overflow-hidden rounded-3xl px-6 py-8 text-white md:px-10 md:py-10">
        <div className="relative grid items-center gap-8 md:grid-cols-[1.25fr_1fr]">
          <div>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white md:text-4xl">
              Find Your Safe Boarding
              <br />
              Stay Close to Campus
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/90">
              Get started with the easiest and most trusted way to find verified student boarding near your university.
            </p>

            <form
              className="mt-6 flex max-w-[440px] items-center rounded-xl border border-white/40 bg-white p-1 shadow-md"
              onSubmit={(e) => {
                e.preventDefault();
                console.log("Search:", query);
              }}
            >
              <span className="pl-3 text-[#5B86C9]"><PinIcon /></span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by location..."
                aria-label="Search by location"
                className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-sm text-[#1E3A5F] outline-none placeholder:text-slate-400"
              />
              <button className="rounded-lg bg-[#5B86C9] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#4A75BA]">
                Search
              </button>
            </form>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#listings"
                className="flex h-10 items-center justify-center rounded-xl border border-white/40 bg-white/15 px-6 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/25"
              >
                Explore more
              </a>
              <Link
                to="/Register"
                className="flex h-10 items-center justify-center rounded-xl bg-white px-6 text-xs font-extrabold text-[#3B64A6] shadow-sm transition hover:bg-[#EEF4FC]"
              >
                Join Now
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-white/30 bg-white/15 p-2 backdrop-blur-md">
            <img
              src="/images/hero.jpg"
              alt="Student boarding building"
              className="h-56 w-full rounded-xl object-cover md:h-[300px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function WhyChooseUs() {
  return (
    <section className="mx-auto mt-12 grid max-w-[1100px] items-center gap-6 px-4 md:grid-cols-[310px_1fr] md:px-6">
      <div>
        <h2 className="text-2xl font-extrabold leading-tight text-[#1E3A5F]">
          Your Trusted Partner in Student Housing
        </h2>
        <p className="mt-3 text-xs leading-relaxed text-[#4A6587] md:text-sm">
          At Boarding.lk, we make finding student accommodation simple, safe, and stress-free. Every listing is verified by our team, so you can search, compare, and connect with boarding owners near your campus with confidence.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="glass-card flex min-h-[115px] flex-col justify-between rounded-2xl p-3.5 transition hover:-translate-y-0.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F1FD]">
              <StatIcon name={s.icon} />
            </div>
            <div className="mt-2">
              <div className="text-xl font-extrabold leading-tight text-[#1E3A5F]">{s.value}</div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#557094]">{s.label}</div>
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
    <article className="glass-card group flex h-full flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1">
      <div className="relative overflow-hidden">
        <img
          src={item.img}
          alt={item.type}
          className="h-[175px] w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <button
          onClick={() => setLiked(!liked)}
          aria-pressed={liked}
          aria-label="Save listing"
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-white/85 shadow-xs backdrop-blur-md transition hover:scale-110"
        >
          <HeartIcon filled={liked} />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-bold text-[#1E3A5F]">{item.type}</h3>
        <p className="mt-1 flex items-start gap-1.5 text-xs text-[#557094]">
          <span className="mt-0.5 shrink-0 text-[#5B86C9]"><PinIcon size={14} /></span>
          <span>{item.place}</span>
        </p>
        <p className="mb-4 mt-3 text-base font-extrabold text-[#4B75BA]">{item.price}</p>
        <Link
          to="/login"
          className="mt-auto block w-full rounded-xl bg-[#5B86C9] py-2 text-center text-xs font-bold text-white shadow-xs transition hover:bg-[#4A75BA]"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}

function RecentListings() {
  return (
    <section id="listings" className="mx-auto mt-14 max-w-[1100px] px-4 md:px-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-2xl font-extrabold text-[#1E3A5F]">Recent Listings</h2>
        <Link
          to="/login"
          aria-label="Next listings"
          className="glass-card flex h-9 w-9 items-center justify-center rounded-full text-lg text-[#5B86C9] transition hover:bg-[#5B86C9] hover:text-white"
        >
          <FiArrowRightCircle strokeWidth={1.7} />
        </Link>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {listings.map((l) => (
          <ListingCard key={l.id} item={l} />
        ))}
      </div>
    </section>
  );
}

function ReviewCard({ r }) {
  return (
    <figure className="glass-card relative rounded-2xl px-5 pb-4 pt-5">
      <div className="text-sm tracking-[0.25em] text-[#5B86C9]" aria-label={`${r.stars} out of 5 stars`}>
        {"★".repeat(r.stars)}
      </div>
      <span className="absolute right-5 top-2 text-4xl font-black leading-none text-[#5B86C9]/20" aria-hidden="true">❞</span>
      <blockquote className="mt-2.5 text-xs italic leading-relaxed text-[#4A6587] md:text-sm">{r.text}</blockquote>
      <figcaption className="mt-3 text-xs font-bold text-[#3D608C]">— {r.name}</figcaption>
    </figure>
  );
}

function Testimonials() {
  return (
    <section className="mx-auto mt-14 max-w-[1100px] px-4 pb-14 md:px-6">
      <h2 className="text-center text-2xl font-extrabold text-[#1E3A5F]">Testimonials</h2>

      <div className="mx-auto mt-8 max-w-[880px]">
        <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#5B86C9]">Student testimonials</h3>
        <div className="grid gap-5 md:grid-cols-2">
          {studentReviews.map((r) => (
            <ReviewCard key={r.name} r={r} />
          ))}
        </div>

        <h3 className="mb-3 mt-8 text-xs font-extrabold uppercase tracking-wider text-[#5B86C9]">Boarding owner testimonials</h3>
        <div className="grid gap-5 md:grid-cols-2">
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
    <footer id="footer" className="pastel-blue-surface border-x-0 border-b-0 text-white">
      <div className="mx-auto grid max-w-[1100px] gap-6 px-5 pb-6 pt-8 md:grid-cols-[1.2fr_0.8fr_0.9fr_1.3fr] md:px-8">
        <div>
          <img src="/images/logo.png" alt="boarding.lk" className="h-9 w-auto" />
          <p className="mt-2.5 max-w-[240px] text-xs leading-relaxed text-white/85">
            A smart boarding rental platform connecting university students with verified boarding owners across Sri Lanka.
          </p>
          <div className="mt-3 flex gap-2">
            {social.map((s) => (
              <a
                key={s.name}
                href={s.href}
                aria-label={s.name}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-white/15 text-[11px] text-white transition hover:bg-white hover:text-[#4B75BA]"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Quick Links</h4>
          <ul className="mt-2.5 space-y-1.5 text-xs text-white/85">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            <li><a href="#footer" className="hover:text-white">About Us</a></li>
            <li><span className="cursor-default">FAQ</span></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Our Services</h4>
          <ul className="mt-2.5 space-y-1.5 text-xs text-white/85">
            <li>Verified Listings</li>
            <li>Reviews &amp; Ratings</li>
            <li>Report a Problem</li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Contact Info</h4>
          <ul className="mt-2.5 space-y-2 text-xs text-white/85">
            <li className="flex gap-2"><span className="mt-0.5 text-white"><PinIcon size={15} /></span>University of Sri Jayewardenepura, Gangodawila, Nugegoda</li>
            <li className="flex items-center gap-2"><PhoneIcon />+94 77 123 4567</li>
            <li className="flex items-center gap-2"><MailIcon />hello@boarding.lk</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/20 px-5 py-3.5 text-center text-[11px] text-white/80">
        <p>© 2026 Boarding.lk. All rights reserved. · Privacy Policy · Terms of Service</p>
      </div>
    </footer>
  );
}

/* ---------- Page ---------- */
export function Home() {
  return (
    <div className="app-bg min-h-screen text-[#1E3A5F]">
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
