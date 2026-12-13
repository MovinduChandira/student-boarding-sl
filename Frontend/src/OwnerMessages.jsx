import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiHome, FiSend } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";

// In /test- mode, links stay on the /test- versions of the pages
function useTestPath() {
  const { pathname } = useLocation();
  const testing = pathname.startsWith("/test-");
  return (path) => (testing ? "/test-" + path.slice(1) : path);
}

// Demo data from the design. There is no messaging endpoint in api.js yet, so
// replies are kept in this page's state only and disappear on refresh.
// When the backend has messaging, replace `initialThreads` with an API load
// (useEffect + useState) and make sendReply call the API before updating state.
const initialThreads = [
  {
    id: "kavinda",
    name: "Kavinda Jayasuriya",
    property: "Sarasavi Twin Villa",
    university: "USJ Applied Sciences",
    ago: "8m",
    unread: true,
    messages: [
      {
        from: "them",
        text: "Ayubowan Sir, I visited Sarasavi Twin Villa yesterday. Can I reserve Twin Bed B starting next Monday?",
        time: "9:40 AM",
      },
      {
        from: "me",
        text: "Ayubowan Kavinda! Yes, Twin Bed B is held for you. Please bring your USJ student ID on Monday.",
        time: "9:48 AM",
      },
    ],
  },
  {
    id: "nethmi",
    name: "Nethmi Fernando",
    property: "Wijerama Study Wing",
    university: "USJ Management",
    ago: "2h",
    unread: true,
    messages: [
      {
        from: "them",
        text: "Thank you, my parents will visit at 4 PM today to inspect the single room.",
        time: "2 hours ago",
      },
    ],
  },
  {
    id: "dilshan",
    name: "Dilshan Perera",
    property: "Greenway Student Annex",
    university: "USJ Engineering",
    ago: "1d",
    unread: true,
    messages: [
      {
        from: "them",
        text: "Is the fiber Wi-Fi included in LKR 16,000 per month?",
        time: "Yesterday",
      },
    ],
  },
];

export default function OwnerMessages() {
  const testPath = useTestPath();
  const [threads, setThreads] = useState(initialThreads);
  const [activeId, setActiveId] = useState(initialThreads[0].id);
  const [draft, setDraft] = useState("");

  const active = threads.find((t) => t.id === activeId);
  const unreadCount = threads.filter((t) => t.unread).length;

  function selectThread(id) {
    setActiveId(id);
    setThreads((list) =>
      list.map((t) => (t.id === id ? { ...t, unread: false } : t))
    );
  }

  function sendReply(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;

    const time = new Date().toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });

    setThreads((list) =>
      list.map((t) =>
        t.id === activeId
          ? { ...t, ago: "now", messages: [...t.messages, { from: "me", text, time }] }
          : t
      )
    );
    setDraft("");
  }

  return (
    <DashboardLayout role="owner">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#191C1E]">Messages</h1>
            <p className="text-xs text-[#43474E]">
              Reply to student inquiries and manage active conversations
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

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Student conversation list */}
          <aside className="overflow-hidden rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[#C4C6CF]/40 p-4">
              <h2 className="text-base font-semibold text-[#191C1E]">
                Student Chats
              </h2>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#FDBF35] px-2 py-0.5 text-xs font-semibold tabular-nums text-[#412D00]">
                  {unreadCount} Unread
                </span>
              )}
            </div>
            <div className="divide-y divide-[#C4C6CF]/40">
              {threads.map((t) => {
                const last = t.messages[t.messages.length - 1];
                const selected = t.id === activeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectThread(t.id)}
                    className={`block w-full p-4 text-left transition hover:bg-[#F2F4F7] ${
                      selected ? "bg-[#F2F4F7]" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-sm text-[#191C1E] ${
                          t.unread ? "font-bold" : "font-semibold"
                        }`}
                      >
                        {t.name}
                      </span>
                      <span className="shrink-0 text-xs text-[#43474E]">
                        {t.ago}
                      </span>
                    </div>
                    <p
                      className={`truncate text-xs font-semibold ${
                        selected ? "text-[#00152F]" : "text-[#43474E]"
                      }`}
                    >
                      {t.property}
                    </p>
                    <p className="truncate text-xs text-[#43474E]">
                      {last.text}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Chat window */}
          <section className="flex flex-col rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm lg:col-span-8">
            <div className="flex items-center justify-between gap-3 border-b border-[#C4C6CF]/40 p-4">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-[#191C1E]">
                  {active.name}
                </h2>
                <p className="truncate text-xs text-[#43474E]">
                  {active.property} • {active.university}
                </p>
              </div>
              <Link
                to={testPath("/owner-inquiries")}
                className="shrink-0 text-xs font-semibold text-[#00152F] hover:underline"
              >
                Manage Occupancy
              </Link>
            </div>

            <div className="flex min-h-64 flex-col gap-4 bg-[#F2F4F7]/40 p-6">
              {active.messages.map((m, i) => {
                const mine = m.from === "me";
                return (
                  <div
                    key={i}
                    className={`max-w-md rounded-xl px-4 py-2.5 ${
                      mine
                        ? "self-end bg-[#00152F] text-white"
                        : "self-start border border-[#C4C6CF]/60 bg-white text-[#191C1E]"
                    }`}
                  >
                    <p className="text-sm">{m.text}</p>
                    <span
                      className={`mt-1 block text-xs ${
                        mine ? "text-[#D4E3FF]" : "text-[#43474E]"
                      }`}
                    >
                      {m.time}
                    </span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={sendReply}
              className="flex items-center gap-2 border-t border-[#C4C6CF]/40 p-4"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Reply to the student..."
                className="flex-1 rounded-lg border border-[#C4C6CF] bg-white px-3.5 py-2 text-sm focus:border-[#00152F] focus:outline-none focus:ring-1 focus:ring-[#00152F]"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#00152F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F2A4A] disabled:opacity-60"
              >
                <FiSend />
                Reply
              </button>
            </form>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
