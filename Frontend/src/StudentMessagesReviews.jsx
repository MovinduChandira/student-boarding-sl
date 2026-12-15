import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  FiCheckCircle,
  FiHome,
  FiMail,
  FiMessageSquare,
  FiPhone,
  FiSend,
} from "react-icons/fi";

import DashboardLayout from "./DashboardLayout.jsx";
import StaysAndReviewsPanel from "./StaysAndReviewsPanel.jsx";
import { messagesApi } from "./api.js";
import { allListings } from "./listingsData.js";
import { owners } from "./ownersData.js";

const demoThreads = [
  {
    id: "mala",
    listingId: 1,
    owner: "Mrs. Mala Gunasekara",
    ownerPhone: "+94 77 234 5601",
    ownerEmail: "mala.gunasekara@example.com",
    ownerVerified: true,
    property: "Wijerama Heights Residence",
    price: "Rs. 18,500/ month",
    lastMessageAt: new Date(Date.now() - 10 * 60000).toISOString(),
    unreadCount: 1,
    unread: true,
    messages: [
      {
        id: 1,
        from: "me",
        text: "Ayubowan, I am a 2nd-year USJ student. Is Room 4 still available for next semester?",
        sentAt: new Date(Date.now() - 20 * 60000).toISOString(),
      },
      {
        id: 2,
        from: "owner",
        text: "Yes, Room 4 is open! You can visit this Saturday at 10:00 AM with your parents.",
        sentAt: new Date(Date.now() - 10 * 60000).toISOString(),
      },
    ],
  },
  {
    id: "rohan",
    listingId: 2,
    owner: "Mr. Rohan Wickramasinghe",
    ownerPhone: "+94 77 234 5602",
    ownerEmail: "rohan.w@example.com",
    ownerVerified: true,
    property: "Sarasavi Twin Villa",
    price: "Rs. 13,000/ month",
    lastMessageAt: new Date(Date.now() - 24 * 3600000).toISOString(),
    unreadCount: 1,
    unread: true,
    messages: [
      {
        id: 3,
        from: "me",
        text: "Hi, are meals included in the monthly fee?",
        sentAt: new Date(Date.now() - 25 * 3600000).toISOString(),
      },
      {
        id: 4,
        from: "owner",
        text: "Breakfast and dinner are included in the fee.",
        sentAt: new Date(Date.now() - 24 * 3600000).toISOString(),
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

function initialOf(name = "") {
  return String(name || "O")
    .replace(/^(Mr|Mrs|Ms)\.?\s+/i, "")
    .charAt(0)
    .toUpperCase();
}

export default function StudentMessagesReviews() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isTesting =
    import.meta.env.DEV && location.pathname.startsWith("/test-");

  const homePath = isTesting ? "/test-student" : "/student-home";
  const detailsBasePath = isTesting ? "/test-boarding-details" : "/boarding-details";

  const targetListingId = searchParams.get("listingId");
  const targetConversationId = searchParams.get("conversationId");
  const initialTab =
    searchParams.get("tab") === "stays" && !targetListingId && !targetConversationId
      ? "stays"
      : "chats";
  const startListingState = location.state?.startListing || null;

  const [tab, setTab] = useState(initialTab);
  const [threads, setThreads] = useState(() => (isTesting ? demoThreads : []));
  const [activeId, setActiveId] = useState(() =>
    isTesting ? demoThreads[0]?.id ?? null : null
  );
  const [loading, setLoading] = useState(!isTesting);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const startInFlightRef = useRef(new Map());

  const notifySync = () => {
    window.dispatchEvent(new Event("boarding:notifications-updated"));
  };

  const ensureThreadForListing = useCallback(async (listingId) => {
    const key = String(listingId);
    if (!startInFlightRef.current.has(key)) {
      const promise = messagesApi.startThread(listingId).finally(() => {
        startInFlightRef.current.delete(key);
      });
      startInFlightRef.current.set(key, promise);
    }
    return startInFlightRef.current.get(key);
  }, []);

  const loadThreads = useCallback(
    async ({ silent = false } = {}) => {
      if (isTesting) return;
      if (!silent) setLoading(true);
      setError("");

      try {
        const list = await messagesApi.getThreads();
        let nextList = Array.isArray(list) ? list : [];

        let preferredId = null;
        if (targetListingId) {
          const existing = nextList.find(
            (t) => String(t.listingId) === String(targetListingId)
          );
          if (existing) {
            preferredId = existing.id;
          } else {
            const res = await ensureThreadForListing(targetListingId);
            if (res?.thread) {
              nextList = [
                res.thread,
                ...nextList.filter((t) => String(t.id) !== String(res.thread.id)),
              ];
              preferredId = res.thread.id;
            }
          }
        } else if (targetConversationId) {
          const matched = nextList.find(
            (t) => String(t.id) === String(targetConversationId)
          );
          if (matched) preferredId = matched.id;
        }

        // Deduplicate by thread id in case of stale in-flight merges
        const deduped = [];
        const seenIds = new Set();
        for (const item of nextList) {
          const idKey = String(item.id);
          if (!seenIds.has(idKey)) {
            seenIds.add(idKey);
            deduped.push(item);
          }
        }
        nextList = deduped;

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
        if (!silent) {
          setError(err.message || "Unable to load messages.");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [isTesting, targetListingId, targetConversationId, ensureThreadForListing]
  );

  useEffect(() => {
    if (isTesting && targetListingId) {
      const sample =
        allListings.find((l) => String(l.id) === String(targetListingId)) || null;
      const sampleOwner = sample
        ? owners.find((o) => String(o.id) === String(sample.ownerId))
        : null;
      const meta = startListingState || {
        id: sample?.id ?? targetListingId,
        title: sample?.title || sample?.type || "Boarding Listing",
        price: sample?.price || "",
        owner: sampleOwner?.displayName || sampleOwner?.name || "Boarding Owner",
        ownerPhone: sampleOwner?.phone || "+94 77 000 0000",
        ownerEmail: sampleOwner?.email || "",
        ownerVerified: true,
      };
      setThreads((prev) => {
        const exists = prev.find((t) => String(t.listingId) === String(meta.id));
        if (exists) {
          setActiveId(exists.id);
          return prev;
        }
        const created = {
          id: `demo-${meta.id}`,
          listingId: meta.id,
          owner: meta.owner,
          ownerPhone: meta.ownerPhone,
          ownerEmail: meta.ownerEmail,
          ownerVerified: meta.ownerVerified,
          property: meta.title,
          price: meta.price,
          lastMessageAt: new Date().toISOString(),
          unreadCount: 0,
          unread: false,
          messages: [],
        };
        setActiveId(created.id);
        return [created, ...prev];
      });
      return;
    }

    loadThreads();
  }, [isTesting, targetListingId, startListingState, loadThreads]);

  useEffect(() => {
    if (targetListingId || targetConversationId) {
      setTab("chats");
    } else if (searchParams.get("tab") === "stays") {
      setTab("stays");
    }
  }, [targetListingId, targetConversationId, searchParams]);

  useEffect(() => {
    if (isTesting) return undefined;
    const timer = setInterval(() => {
      loadThreads({ silent: true });
    }, 15000);
    return () => clearInterval(timer);
  }, [isTesting, loadThreads]);

  const active = threads.find((t) => String(t.id) === String(activeId)) || null;
  const unreadThreads = threads.filter((t) => t.unread).length;

  async function openThread(thread) {
    setActiveId(thread.id);
    if (targetListingId || targetConversationId) {
      setSearchParams({}, { replace: true });
    }
    if (!thread.unread) return;

    setThreads((prev) =>
      prev.map((t) =>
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

  async function sendMessage(e) {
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
      setThreads((prev) =>
        prev.map((t) =>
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
        setThreads((prev) => {
          const rest = prev.filter((t) => String(t.id) !== String(res.thread.id));
          return [res.thread, ...rest];
        });
      }
      setDraft("");
      notifySync();
    } catch (err) {
      setError(err.message || "Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <DashboardLayout role="student">
      {/* TOP BAR */}
      <div className="-mx-5 -mt-6 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#C4C6CF]/60 bg-white px-5 py-3 md:-mx-8 md:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-base font-bold text-[#191C1E] sm:text-lg">
            Messages &amp; Reviews
          </h1>
          <div className="inline-flex rounded-lg bg-[#F2F4F7] p-1">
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
              Owner Chats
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
          to={homePath}
          className="flex shrink-0 items-center gap-2 rounded bg-[#00152F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F2A4A] sm:px-4 sm:text-sm"
        >
          <FiHome size={15} />
          <span className="hidden sm:inline">Browse Boardings</span>
          <span className="sm:hidden">Boardings</span>
        </Link>
      </div>

      {tab === "stays" ? (
        <div className="max-w-6xl">
          <StaysAndReviewsPanel role="student" isTesting={isTesting} />
        </div>
      ) : (
        <>

      {error && (
        <p
          role="alert"
          className="mb-4 max-w-6xl rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="max-w-6xl rounded-md border border-[#C4C6CF]/60 bg-white p-8 text-center text-sm text-[#43474E]">
          Loading your conversations...
        </div>
      ) : threads.length === 0 ? (
        <div className="flex max-w-6xl flex-col items-center gap-3 rounded-md border border-[#C4C6CF]/60 bg-white p-10 text-center">
          <FiMessageSquare className="text-3xl text-[#74777F]" />
          <p className="text-base font-semibold text-[#191C1E]">No conversations yet</p>
          <p className="text-xs text-[#43474E]">
            Open any boarding listing and click Message Owner to contact the boarding owner directly.
          </p>
          <Link
            to={homePath}
            className="mt-1 rounded bg-[#00152F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2A4A]"
          >
            Find Boardings
          </Link>
        </div>
      ) : (
        <div className="grid max-w-6xl grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* OWNER CHATS */}
          <aside className="overflow-hidden rounded-md border border-[#C4C6CF]/60 bg-white shadow-sm lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[#C4C6CF]/40 p-4">
              <h2 className="text-base font-semibold text-[#191C1E]">Owner Chats</h2>
              {unreadThreads > 0 && (
                <span className="rounded-full bg-[#FDBF35] px-2 py-0.5 text-xs font-semibold tabular-nums text-[#412D00]">
                  {unreadThreads} Unread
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
                    onClick={() => openThread(t)}
                    className={`flex w-full items-start gap-2.5 p-4 text-left transition-colors ${
                      selected ? "bg-[#F2F4F7]" : "hover:bg-[#F2F4F7]"
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDBF35] text-sm font-bold text-[#412D00]">
                      {initialOf(t.owner)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-sm text-[#191C1E] ${
                            t.unread ? "font-bold" : "font-semibold"
                          }`}
                        >
                          {t.owner}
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
                        {last ? last.text : "Start the conversation"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* CHAT WINDOW */}
          <section className="flex flex-col lg:col-span-8">
            {active && (
              <div className="flex flex-col rounded-md border border-[#C4C6CF]/60 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C4C6CF]/40 p-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDBF35] text-sm font-bold text-[#412D00]">
                      {initialOf(active.owner)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-semibold text-[#191C1E]">
                          {active.owner}
                        </h2>
                        {active.ownerVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold text-[#14532D]">
                            <FiCheckCircle size={11} />
                            Verified
                          </span>
                        )}
                        {active.ownerAvgRating != null && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#78350F]">
                            ★ {active.ownerAvgRating} ({active.ownerReviewCount})
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[#43474E]">
                        {active.property}
                        {active.price ? ` • ${active.price}` : ""}
                      </p>
                    </div>
                  </div>
                  {active.listingId && (
                    <Link
                      to={`${detailsBasePath}/${encodeURIComponent(active.listingId)}`}
                      className="shrink-0 text-xs font-semibold text-[#00152F] hover:underline"
                    >
                      View Listing
                    </Link>
                  )}
                </div>

                {(active.ownerPhone || active.ownerEmail) && (
                  <div className="flex flex-wrap items-center gap-4 border-b border-[#C4C6CF]/40 bg-[#F7F9FC] px-4 py-2 text-xs text-[#43474E]">
                    {active.ownerPhone && (
                      <a
                        href={`tel:${active.ownerPhone}`}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#00152F] hover:underline"
                      >
                        <FiPhone size={12} />
                        {active.ownerPhone}
                      </a>
                    )}
                    {active.ownerEmail && (
                      <a
                        href={`mailto:${active.ownerEmail}`}
                        className="inline-flex items-center gap-1.5 font-medium text-[#191C1E] hover:underline"
                      >
                        <FiMail size={12} />
                        {active.ownerEmail}
                      </a>
                    )}
                  </div>
                )}

                <div className="flex min-h-72 max-h-[420px] flex-col gap-3 overflow-y-auto bg-[#F2F4F7]/40 p-5">
                  {active.messages.length === 0 ? (
                    <p className="my-auto text-center text-xs text-[#43474E]">
                      Send your first message to {active.owner} about {active.property}.
                    </p>
                  ) : (
                    active.messages.map((m, i) =>
                      m.from === "me" ? (
                        <div
                          key={m.id || i}
                          className="max-w-md self-end rounded-md bg-[#00152F] px-4 py-2.5 text-white"
                        >
                          <p className="text-sm">{m.text}</p>
                          <span className="mt-1 block text-xs text-[#D4E3FF]">
                            {formatMsgTime(m.sentAt || m.time)}
                          </span>
                        </div>
                      ) : (
                        <div
                          key={m.id || i}
                          className="max-w-md self-start rounded-md border border-[#C4C6CF]/60 bg-white px-4 py-2.5"
                        >
                          <p className="text-sm text-[#191C1E]">{m.text}</p>
                          <span className="mt-1 block text-xs text-[#43474E]">
                            {formatMsgTime(m.sentAt || m.time)}
                          </span>
                        </div>
                      )
                    )
                  )}
                </div>

                <form
                  onSubmit={sendMessage}
                  className="flex items-center gap-2 border-t border-[#C4C6CF]/40 p-4"
                >
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    required
                    disabled={sending}
                    placeholder={`Message ${active.owner}...`}
                    className="flex-1 rounded border border-[#C4C6CF] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="flex shrink-0 items-center gap-1.5 rounded bg-[#00152F] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0F2A4A] disabled:opacity-60"
                  >
                    <FiSend size={15} />
                    {sending ? "Sending..." : "Send"}
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      )}
        </>
      )}
    </DashboardLayout>
  );
}
