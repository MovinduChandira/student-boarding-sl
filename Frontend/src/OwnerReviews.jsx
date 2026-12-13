import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiHome, FiSearch, FiStar, FiEdit3, FiCheckCircle } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";

// In /test- mode, links stay on the /test- versions of the pages
function useTestPath() {
  const { pathname } = useLocation();
  const testing = pathname.startsWith("/test-");
  return (path) => (testing ? "/test-" + path.slice(1) : path);
}

// Demo data from the design. There is no reviews endpoint in api.js yet, so
// replies are kept in this page's state only and disappear on refresh.
// When the backend has reviews, load them with useEffect + useState and make
// postReply call the API before updating state.
const initialReviews = [
  {
    id: 1,
    student: "Tharindu Silva",
    property: "Twin Room • Sarasavi Twin Villa",
    date: "Verified Stay • 2 days ago",
    rating: 5,
    comment:
      "Super clean study area, 6 minutes walk to USJ main gate, and Mr. Sarath is always helpful with maintenance.",
    reply: "",
  },
  {
    id: 2,
    student: "Sanduni Perera",
    property: "Single Room • Wijerama Study Wing",
    date: "Verified Stay • Last week",
    rating: 5,
    comment: "Quiet environment during exam weeks and reliable fiber Wi-Fi.",
    reply: "Thank you Sanduni! Wishing you all the best with your final-year exams.",
  },
  {
    id: 3,
    student: "Kasun Bandara",
    property: "Shared Room • Gangodawila",
    date: "Verified Stay • 2 weeks ago",
    rating: 4,
    comment: "Great value for money and very safe neighborhood with CCTV.",
    reply: "Glad you felt comfortable here, Kasun!",
  },
];

function Stars({ rating }) {
  return (
    <div
      className="flex items-center text-[#F7D878]"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: rating }, (_, i) => (
        <FiStar key={i} className="text-base" fill="currentColor" />
      ))}
    </div>
  );
}

function ReviewCard({ review, onReply }) {
  const [draft, setDraft] = useState("");

  function submit(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onReply(review.id, text);
    setDraft("");
  }

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDBF35] text-base font-bold text-[#412D00]">
            {review.student.charAt(0)}
          </span>
          <div>
            <p className="text-sm font-semibold text-[#191C1E]">
              {review.student} •{" "}
              <span className="text-[#00152F]">{review.property}</span>
            </p>
            <p className="text-xs text-[#43474E]">{review.date}</p>
          </div>
        </div>
        <Stars rating={review.rating} />
      </div>

      <p className="text-sm text-[#191C1E]">{review.comment}</p>

      {review.reply ? (
        <div className="rounded-lg bg-[#F2F4F7] px-3.5 py-2.5 text-xs text-[#43474E]">
          <span className="font-semibold text-[#00152F]">Owner Reply:</span>{" "}
          {review.reply}
        </div>
      ) : (
        <form onSubmit={submit} className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a public thank-you or response..."
            className="flex-1 rounded-lg border border-[#C4C6CF] px-3 py-1.5 text-xs focus:border-[#00152F] focus:outline-none focus:ring-1 focus:ring-[#00152F]"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="shrink-0 rounded-lg bg-[#FDBF35] px-4 py-1.5 text-xs font-semibold text-[#412D00] hover:bg-[#F7D878] disabled:opacity-60"
          >
            Post Reply
          </button>
        </form>
      )}
    </article>
  );
}

function SummaryCard({ label, value, note, valueClass, iconClass, Icon }) {
  return (
    <article className="flex items-center justify-between gap-4 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm">
      <div>
        <p className="text-xs font-semibold text-[#43474E]">{label}</p>
        <p className={`mt-1 text-4xl font-bold tabular-nums ${valueClass}`}>
          {value}
        </p>
        <p className="text-xs text-[#43474E]">{note}</p>
      </div>
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${iconClass}`}
      >
        <Icon className="text-xl" />
      </span>
    </article>
  );
}

export default function OwnerReviews() {
  const testPath = useTestPath();
  const [reviews, setReviews] = useState(initialReviews);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const total = reviews.length;
  const needsReply = reviews.filter((r) => !r.reply).length;
  const average = total
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)
    : "–";
  const responseRate = total
    ? Math.round(((total - needsReply) / total) * 100)
    : 0;

  function postReply(id, text) {
    setReviews((list) =>
      list.map((r) => (r.id === id ? { ...r, reply: text } : r))
    );
  }

  const q = query.trim().toLowerCase();
  const visible = reviews.filter((r) => {
    if (filter === "pending" && r.reply) return false;
    if (filter === "replied" && !r.reply) return false;
    if (
      q &&
      !r.student.toLowerCase().includes(q) &&
      !r.property.toLowerCase().includes(q) &&
      !r.comment.toLowerCase().includes(q)
    )
      return false;
    return true;
  });

  const filters = [
    { key: "all", label: `All Reviews (${total})` },
    { key: "pending", label: `Needs Reply (${needsReply})` },
    { key: "replied", label: `Replied (${total - needsReply})` },
  ];

  return (
    <DashboardLayout role="owner">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#191C1E]">
              Student Reviews &amp; Ratings
            </h1>
            <p className="text-xs text-[#43474E]">
              Respond to verified student stay feedback across your boarding
              listings
            </p>
          </div>
          <Link
            to={testPath("/my-listings")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#00152F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F2A4A]"
          >
            <FiHome />
            My Listings
          </Link>
        </div>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SummaryCard
            label="Average Rating"
            value={average}
            note={`Based on ${total} verified stays`}
            valueClass="text-[#00152F]"
            iconClass="bg-[#FDBF35] text-[#412D00]"
            Icon={FiStar}
          />
          <SummaryCard
            label="Needs Reply"
            value={needsReply}
            note="Recent student feedback"
            valueClass="text-[#B45309]"
            iconClass="bg-[#FEF3C7] text-[#78350F]"
            Icon={FiEdit3}
          />
          <SummaryCard
            label="Response Rate"
            value={`${responseRate}%`}
            note="Reviews you have replied to"
            valueClass="text-[#15803D]"
            iconClass="bg-[#DCFCE7] text-[#14532D]"
            Icon={FiCheckCircle}
          />
        </section>

        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  filter === f.key
                    ? "bg-[#00152F] text-white"
                    : "border border-[#C4C6CF] bg-white text-[#43474E] hover:bg-[#F2F4F7]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#43474E]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reviews or rooms..."
              className="w-full rounded-full border border-[#C4C6CF] bg-white py-2 pl-9 pr-4 text-sm focus:border-[#00152F] focus:outline-none focus:ring-1 focus:ring-[#00152F]"
            />
          </div>
        </section>

        <section className="flex flex-col gap-4">
          {visible.length ? (
            visible.map((r) => (
              <ReviewCard key={r.id} review={r} onReply={postReply} />
            ))
          ) : (
            <div className="rounded-xl border border-[#C4C6CF]/60 bg-white p-8 text-center text-sm text-[#43474E]">
              No matching reviews found.
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
