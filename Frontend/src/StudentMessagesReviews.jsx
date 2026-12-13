import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiHome, FiSend } from "react-icons/fi";
import { MdStar, MdStarBorder } from "react-icons/md";

import DashboardLayout from "./DashboardLayout.jsx";

/*
  Student "Messages & Reviews" page (look only).
  Your api.js has no messaging or review functions yet, so the chats and the
  review form use demo data and live only in this page's state.
  When the backend adds endpoints: load the chats in useEffect, call the API
  inside sendMessage() / submitReview() before updating state, keep the markup.
*/
const demoThreads = [
  {
    id: "mala",
    owner: "Mrs. Mala Gunasekara",
    property: "Wijerama Heights Residence",
    price: "LKR 18,500/mo",
    time: "10m",
    unread: true,
    messages: [
      { from: "me", text: "Ayubowan Aunty, I am a 2nd-year USJ student. Is Room 4 still available for next semester?", time: "10:15 AM" },
      { from: "owner", text: "Yes, Room 4 is open! You can visit this Saturday at 10:00 AM with your parents.", time: "10:22 AM" },
    ],
  },
  {
    id: "rohan",
    owner: "Mr. Rohan Wickramasinghe",
    property: "Sarasavi Twin Villa",
    price: "LKR 13,000/mo",
    time: "1d",
    unread: true,
    messages: [
      { from: "me", text: "Hi, are meals included in the monthly fee?", time: "9:40 AM" },
      { from: "owner", text: "Breakfast and dinner are included in the fee.", time: "9:52 AM" },
    ],
  },
];

const reviewable = ["Sarasavi Twin Villa", "Wijerama Heights Residence"];

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function StudentMessagesReviews() {
  const location = useLocation();
  const isTesting =
    import.meta.env.DEV && location.pathname.startsWith("/test-");

  const listingsPath = isTesting ? "/test-student-listings" : "/student-listings";

  const [threads, setThreads] = useState(demoThreads);
  const [activeId, setActiveId] = useState(demoThreads[0].id);
  const [draft, setDraft] = useState("");

  const [reviewFor, setReviewFor] = useState(reviewable[0]);
  const [stars, setStars] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewPosted, setReviewPosted] = useState(false);

  const active = threads.find((t) => t.id === activeId) || threads[0];
  const unreadCount = threads.filter((t) => t.unread).length;

  function openThread(id) {
    setActiveId(id);
    setThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, unread: false } : t))
    );
  }

  function sendMessage(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeId
          ? { ...t, messages: [...t.messages, { from: "me", text, time: nowTime() }] }
          : t
      )
    );
    setDraft("");
  }

  function submitReview(e) {
    e.preventDefault();
    if (!reviewText.trim()) return;
    setReviewPosted(true);
    setReviewText("");
  }

  const initial = (name) =>
    name.replace(/^(Mr|Mrs|Ms)\.?\s+/i, "").charAt(0).toUpperCase();

  return (
    <DashboardLayout role="student">
      {/* TOP BAR */}
      <div className="-mx-5 -mt-6 mb-6 flex items-center justify-between gap-3 border-b border-[#C4C6CF]/60 bg-white px-5 py-3 md:-mx-8 md:px-8">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-[#191C1E] sm:text-lg">
            Messages &amp; Reviews
          </h1>
          <p className="truncate text-xs text-[#43474E]">
            Chat with boarding owners and manage your stay reviews
          </p>
        </div>
        <Link
          to={listingsPath}
          className="flex shrink-0 items-center gap-2 rounded bg-[#00152F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F2A4A] sm:px-4 sm:text-sm"
        >
          <FiHome size={15} />
          <span className="hidden sm:inline">Browse Boardings</span>
          <span className="sm:hidden">Boardings</span>
        </Link>
      </div>

      <div className="grid max-w-6xl grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* OWNER CHATS */}
        <aside className="overflow-hidden rounded-md border border-[#C4C6CF]/60 bg-white shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[#C4C6CF]/40 p-4">
            <h2 className="text-base font-semibold text-[#191C1E]">Owner Chats</h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[#FDBF35] px-2 py-0.5 text-xs font-semibold tabular-nums text-[#412D00]">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <div className="divide-y divide-[#C4C6CF]/40">
            {threads.map((t) => {
              const last = t.messages[t.messages.length - 1];
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openThread(t.id)}
                  className={`flex w-full items-start gap-2.5 p-4 text-left transition-colors ${
                    t.id === activeId ? "bg-[#F2F4F7]" : "hover:bg-[#F2F4F7]"
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDBF35] text-sm font-bold text-[#412D00]">
                    {initial(t.owner)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-[#191C1E]">
                        {t.owner}
                      </span>
                      <span className="shrink-0 text-xs text-[#43474E]">{t.time}</span>
                    </div>
                    <p className={`truncate text-xs font-semibold ${t.id === activeId ? "text-[#00152F]" : "text-[#43474E]"}`}>
                      {t.property}
                    </p>
                    <p className="truncate text-xs text-[#43474E]">{last.text}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="flex flex-col gap-6 lg:col-span-8">
          {/* CHAT WINDOW */}
          <div className="flex flex-col rounded-md border border-[#C4C6CF]/60 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-[#C4C6CF]/40 p-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDBF35] text-sm font-bold text-[#412D00]">
                  {initial(active.owner)}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-[#191C1E]">
                    {active.owner}
                  </h2>
                  <p className="truncate text-xs text-[#43474E]">
                    {active.property} • {active.price}
                  </p>
                </div>
              </div>
              <Link
                to={listingsPath}
                className="shrink-0 text-xs font-semibold text-[#00152F] hover:underline"
              >
                View Listing
              </Link>
            </div>

            <div className="flex min-h-64 flex-col gap-4 bg-[#F2F4F7]/40 p-6">
              {active.messages.map((m, i) =>
                m.from === "me" ? (
                  <div key={i} className="max-w-md self-end rounded-md bg-[#00152F] px-4 py-2.5 text-white">
                    <p className="text-sm">{m.text}</p>
                    <span className="mt-1 block text-xs text-[#D4E3FF]">{m.time}</span>
                  </div>
                ) : (
                  <div key={i} className="max-w-md self-start rounded-md border border-[#C4C6CF]/60 bg-white px-4 py-2.5">
                    <p className="text-sm text-[#191C1E]">{m.text}</p>
                    <span className="mt-1 block text-xs text-[#43474E]">{m.time}</span>
                  </div>
                )
              )}
            </div>

            <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-[#C4C6CF]/40 p-4">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                required
                placeholder="Type a message to the boarding owner..."
                className="flex-1 rounded border border-[#C4C6CF] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]"
              />
              <button
                type="submit"
                className="flex shrink-0 items-center gap-1.5 rounded bg-[#00152F] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0F2A4A]"
              >
                <FiSend size={15} />
                Send
              </button>
            </form>
          </div>

          {/* REVIEW PANEL */}
          <div className="flex flex-col gap-4 rounded-md border border-[#C4C6CF]/60 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#191C1E]">
                  Leave a Five-Star Boarding Review
                </h2>
                <p className="text-xs text-[#43474E]">
                  Rate your verified stay to help fellow USJ students
                </p>
              </div>
              <select
                value={reviewFor}
                onChange={(e) => setReviewFor(e.target.value)}
                aria-label="Select boarding to review"
                className="rounded border border-[#C4C6CF] bg-white px-3 py-1.5 text-xs font-semibold text-[#191C1E] outline-none focus:border-[#00152F]"
              >
                {reviewable.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStars(n)}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  className="text-[#F7D878]"
                >
                  {n <= stars ? <MdStar size={28} /> : <MdStarBorder size={28} />}
                </button>
              ))}
              <span className="ml-2 text-xs font-semibold text-[#43474E]">
                {stars} / 5 Stars
              </span>
            </div>

            <form onSubmit={submitReview} className="flex flex-col gap-2">
              <textarea
                value={reviewText}
                onChange={(e) => {
                  setReviewText(e.target.value);
                  setReviewPosted(false);
                }}
                rows={2}
                required
                placeholder="Share your experience with cleanliness, distance to USJ, and owner support..."
                className="w-full rounded border border-[#C4C6CF] px-3 py-2 text-sm outline-none focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]"
              />
              <div className="flex items-center justify-between gap-2">
                {reviewPosted && (
                  <span className="text-xs text-[#14532D]">
                    Thank you! Your review has been posted to the listing.
                  </span>
                )}
                <button
                  type="submit"
                  className="ml-auto rounded bg-[#FDBF35] px-4 py-2 text-sm font-semibold text-[#412D00] transition-colors hover:bg-[#F7D878]"
                >
                  Submit Review
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}