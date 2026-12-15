import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { FiCheckCircle, FiHome, FiMail, FiMessageSquare, FiPhone, FiSend } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import StaysAndReviewsPanel from "./StaysAndReviewsPanel.jsx";
import { messagesApi, reviewsApi } from "./api.js";

function useTestPath() {
  const { pathname } = useLocation();
  const testing = import.meta.env.DEV && pathname.startsWith("/test-");
  return (path) => (testing ? "/test-" + path.slice(1) : path);
}

const initialThreads = [
  {
    id: "kavinda",
    listingId: 2,
    name: "Kavinda Jayasuriya",
    studentPhone: "+94 71 000 0001",
    studentEmail: "kavinda.perera@example.com",
    property: "Sarasavi Twin Villa",
    university: "University of Sri Jayewardenepura",
    lastMessageAt: new Date(Date.now() - 8 * 60000).toISOString(),
    unreadCount: 1,
    unread: true,
    messages: [
      {
        id: 1,
        from: "them",
        text: "Ayubowan Sir, I visited Sarasavi Twin Villa yesterday. Can I reserve Twin Bed B starting next Monday?",
        sentAt: new Date(Date.now() - 16 * 60000).toISOString(),
      },
      {
        id: 2,
        from: "me",
        text: "Ayubowan Kavinda! Yes, Twin Bed B is held for you. Please bring your USJ student ID on Monday.",
        sentAt: new Date(Date.now() - 8 * 60000).toISOString(),
      },
    ],
  },
  {
    id: "nethmi",
    listingId: 1,
    name: "Nethmi Fernando",
    studentPhone: "+94 71 000 0002",
    studentEmail: "nethmi.f@example.com",
    property: "Wijerama Study Wing",
    university: "University of Sri Jayewardenepura",
    lastMessageAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    unreadCount: 1,
    unread: true,
    messages: [
      {
        id: 3,
        from: "them",
        text: "Thank you, my parents will visit at 4 PM today to inspect the single room.",
        sentAt: new Date(Date.now() - 2 * 3600000).toISOString(),
      },
    ],
  },
];

function formatMsgTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function formatShortAge(value) {
  if (!value) return "";
  const diffMs = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return "now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function OwnerMessages() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isTesting =
    import.meta.env.DEV && location.pathname.startsWith("/test-");
  const testPath = useTestPath();
  const targetConversationId = searchParams.get("conversationId");
  const initialTab =
    searchParams.get("tab") === "stays" && !targetConversationId ? "stays" : "chats";

  const [tab, setTab] = useState(initialTab);
  const [stayNotice, setStayNotice] = useState("");
  const [recordingStay, setRecordingStay] = useState(false);
  const [threads, setThreads] = useState(() => (isTesting ? initialThreads : []));
  const [activeId, setActiveId] = useState(() =>
    isTesting ? initialThreads[0]?.id ?? null : null
  );
  const [loading, setLoading] = useState(!isTesting);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");

  const notifySync = () => {
    window.dispatchEvent(new Event("boarding:notifications-updated"));
  };

  const loadThreads = useCallback(
    async ({ silent = false } = {}) => {
      if (isTesting) return;
      if (!silent) setLoading(true);
      setError("");
      try {
        const data = await messagesApi.getThreads();
        const nextList = Array.isArray(data) ? data : [];
        let preferredId = null;

        if (targetConversationId) {
          const matched = nextList.find(
            (t) => String(t.id) === String(targetConversationId)
          );
          if (matched) preferredId = matched.id;
        }

        setThreads(nextList);
        setActiveId((prev) => {
          if (preferredId != null) return preferredId;
          if (prev != null && nextList.some((t) => String(t.id) === String(prev))) {
            return prev;
          }
          return nextList[0]?.id ?? null;
        });

        if (preferredId != null) {
          const targetThread = nextList.find((t) => String(t.id) === String(preferredId));
          if (targetThread?.unread) {
            messagesApi
              .markRead(preferredId)
              .then(notifySync)
              .catch(() => {});
          }
        }
      } catch (err) {
        if (!silent) setError(err.message || "Unable to load student messages.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [isTesting, targetConversationId]
  );

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (targetConversationId) {
      setTab("chats");
    } else if (searchParams.get("tab") === "stays") {
      setTab("stays");
    }
  }, [targetConversationId, searchParams]);

  useEffect(() => {
    if (isTesting) return undefined;
    const timer = setInterval(() => {
      loadThreads({ silent: true });
    }, 15000);
    return () => clearInterval(timer);
  }, [isTesting, loadThreads]);

  const active = threads.find((t) => String(t.id) === String(activeId)) || null;
  const unreadCount = threads.filter((t) => t.unread).length;

  async function selectThread(thread) {
    setActiveId(thread.id);
    if (targetConversationId) {
      setSearchParams({}, { replace: true });
    }
    if (!thread.unread) return;

    setThreads((list) =>
      list.map((t) =>
        String(t.id) === String(thread.id) ? { ...t, unread: false, unreadCount: 0 } : t
      )
    );

    if (!isTesting) {
      try {
        await messagesApi.markRead(thread.id);
        notifySync();
      } catch {
        // Non-blocking
      }
    }
  }

  async function sendReply(e) {
    e.preventDefault();
    if (!active) return;
    const text = draft.trim();
    if (!text) return;

    if (isTesting) {
      const nextMsg = {
        id: Date.now(),
        from: "me",
        text,
        sentAt: new Date().toISOString(),
      };
      setThreads((list) =>
        list.map((t) =>
          String(t.id) === String(active.id)
            ? {
                ...t,
                lastMessageAt: nextMsg.sentAt,
                messages: [...t.messages, nextMsg],
              }
            : t
        )
      );
      setDraft("");
      return;
    }

    setSending(true);
    setError("");
    try {
      const res = await messagesApi.sendMessage(active.id, text);
      if (res?.thread) {
        setThreads((list) => {
          const rest = list.filter((t) => String(t.id) !== String(res.thread.id));
          return [res.thread, ...rest];
        });
      }
      setDraft("");
      notifySync();
    } catch (err) {
      setError(err.message || "Could not send reply.");
    } finally {
      setSending(false);
    }
  }

  async function handleConfirmCompletedStay() {
    if (!active) return;
    setStayNotice("");
    setError("");
    if (isTesting) {
      setStayNotice("Stay recorded and completed! Switch to Stays & Reviews to rate this student.");
      return;
    }
    setRecordingStay(true);
    try {
      const res = await reviewsApi.createStay({
        conversationId: active.id,
        markCompleted: true,
      });
      setStayNotice(res.message || "Stay confirmed and marked completed.");
      notifySync();
    } catch (err) {
      setError(err.message || "Could not record stay for this conversation.");
    } finally {
      setRecordingStay(false);
    }
  }

  return (
    <DashboardLayout role="owner">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-semibold text-[#191C1E]">Messages &amp; Reviews</h1>
            <div className="inline-flex rounded-lg border border-[#C4C6CF]/60 bg-white p-1">
              <button
                type="button"
                onClick={() => {
                  setTab("chats");
                  if (searchParams.get("tab")) setSearchParams({}, { replace: true });
                }}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  tab === "chats" ? "bg-[#00152F] text-white" : "text-[#43474E] hover:text-[#191C1E]"
                }`}
              >
                Student Chats
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("stays");
                  setSearchParams({ tab: "stays" }, { replace: true });
                }}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  tab === "stays" ? "bg-[#00152F] text-white" : "text-[#43474E] hover:text-[#191C1E]"
                }`}
              >
                Stays &amp; Reviews
              </button>
            </div>
          </div>
          <Link
            to={testPath("/my-listings")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#00152F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F2A4A]"
          >
            <FiHome />
            My Listings
          </Link>
        </div>

        {tab === "stays" ? (
          <StaysAndReviewsPanel role="owner" isTesting={isTesting} />
        ) : (
          <>
            {stayNotice && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#86EFAC] bg-[#DCFCE7] px-4 py-2.5 text-xs font-semibold text-[#14532D]">
                <span>{stayNotice}</span>
                <button
                  type="button"
                  onClick={() => setTab("stays")}
                  className="underline"
                >
                  Open Stays &amp; Reviews
                </button>
              </div>
            )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700"
          >
            {error}
          </p>
        )}

        {loading ? (
          <div className="rounded-xl border border-[#C4C6CF]/60 bg-white p-8 text-center text-sm text-[#43474E]">
            Loading student inquiries...
          </div>
        ) : threads.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-[#C4C6CF]/60 bg-white p-10 text-center">
            <FiMessageSquare className="text-3xl text-[#74777F]" />
            <p className="text-base font-semibold text-[#191C1E]">No student inquiries yet</p>
            <p className="text-xs text-[#43474E]">
              When students message you from any of your boarding listings, their conversations will appear here.
            </p>
          </div>
        ) : (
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
                  const selected = String(t.id) === String(active?.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => selectThread(t)}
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
                          {formatShortAge(t.lastMessageAt)}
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
                        {last ? last.text : "New inquiry opened"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Chat window */}
            <section className="flex flex-col rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm lg:col-span-8">
              {active && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C4C6CF]/40 p-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-semibold text-[#191C1E]">
                          {active.name}
                        </h2>
                        {active.studentAvgRating != null && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#78350F]">
                            ★ {active.studentAvgRating} ({active.studentReviewCount})
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[#43474E]">
                        {active.property} • {active.university}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <button
                        type="button"
                        disabled={recordingStay}
                        onClick={handleConfirmCompletedStay}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#C4C6CF] px-2.5 py-1 text-xs font-semibold text-[#00152F] hover:bg-[#F2F4F7] disabled:opacity-50"
                      >
                        <FiCheckCircle size={12} />
                        {recordingStay ? "Saving..." : "Complete Stay"}
                      </button>
                      {active.listingId && (
                        <Link
                          to={testPath(`/owner-boarding-details/${encodeURIComponent(active.listingId)}`)}
                          className="shrink-0 text-xs font-semibold text-[#00152F] hover:underline"
                        >
                          View Listing
                        </Link>
                      )}
                    </div>
                  </div>

                  {(active.studentPhone || active.studentEmail) && (
                    <div className="flex flex-wrap items-center gap-4 border-b border-[#C4C6CF]/40 bg-[#F7F9FC] px-4 py-2 text-xs text-[#43474E]">
                      {active.studentPhone && (
                        <a
                          href={`tel:${active.studentPhone}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-[#00152F] hover:underline"
                        >
                          <FiPhone size={12} />
                          {active.studentPhone}
                        </a>
                      )}
                      {active.studentEmail && (
                        <a
                          href={`mailto:${active.studentEmail}`}
                          className="inline-flex items-center gap-1.5 font-medium text-[#191C1E] hover:underline"
                        >
                          <FiMail size={12} />
                          {active.studentEmail}
                        </a>
                      )}
                    </div>
                  )}

                  <div className="flex min-h-72 max-h-[420px] flex-col gap-3 overflow-y-auto bg-[#F2F4F7]/40 p-5">
                    {active.messages.length === 0 ? (
                      <p className="my-auto text-center text-xs text-[#43474E]">
                        No messages in this conversation yet.
                      </p>
                    ) : (
                      active.messages.map((m, i) => {
                        const mine = m.from === "me";
                        return (
                          <div
                            key={m.id || i}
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
                              {formatMsgTime(m.sentAt || m.time)}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <form
                    onSubmit={sendReply}
                    className="flex items-center gap-2 border-t border-[#C4C6CF]/40 p-4"
                  >
                    <input
                      type="text"
                      value={draft}
                      disabled={sending}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Reply to ${active.name}...`}
                      className="flex-1 rounded-lg border border-[#C4C6CF] bg-white px-3.5 py-2 text-sm focus:border-[#00152F] focus:outline-none focus:ring-1 focus:ring-[#00152F]"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#00152F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F2A4A] disabled:opacity-60"
                    >
                      <FiSend />
                      {sending ? "Sending..." : "Reply"}
                    </button>
                  </form>
                </>
              )}
            </section>
          </div>
        )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
