import { useCallback, useEffect, useState } from "react";
import {
  FiCalendar,
  FiCheckCircle,
  FiHome,
  FiPlus,
  FiStar,
  FiUser,
} from "react-icons/fi";
import { reviewsApi } from "./api.js";

const DEMO_DATA = {
  student: {
    ratingSummary: { average: 5, count: 1 },
    stays: [
      {
        id: 1,
        listingId: 1,
        listingTitle: "Wijerama Heights Residence",
        listingStatus: "deleted",
        roomType: "Single Room",
        startDate: "2026-09-01",
        endDate: "2026-09-30",
        status: "completed",
        ownerConfirmed: true,
        ownerName: "Ruwan Silva",
        studentName: "Kavindu Perera",
        canReview: true,
        myReview: null,
        counterpartReview: {
          id: 2,
          reviewerName: "Ruwan Silva",
          rating: 5,
          comment: "Respectful and responsible student who maintained the room well.",
          createdAt: "2026-10-02T09:00:00Z",
        },
      },
    ],
    receivedReviews: [
      {
        id: 2,
        reviewerName: "Ruwan Silva",
        rating: 5,
        comment: "Respectful and responsible student who maintained the room well.",
        listingTitle: "Wijerama Heights Residence",
        listingStatus: "deleted",
        stayStartDate: "2026-09-01",
        stayEndDate: "2026-09-30",
        createdAt: "2026-10-02T09:00:00Z",
      },
    ],
    eligibleConversations: [],
  },
  owner: {
    ratingSummary: { average: 5, count: 1 },
    stays: [
      {
        id: 1,
        listingId: 1,
        listingTitle: "Wijerama Heights Residence",
        listingStatus: "approved",
        roomType: "Single Room",
        startDate: "2026-09-01",
        endDate: "2026-09-30",
        status: "completed",
        ownerConfirmed: true,
        ownerName: "Ruwan Silva",
        studentName: "Kavindu Perera",
        canReview: true,
        myReview: null,
        counterpartReview: {
          id: 1,
          reviewerName: "Kavindu Perera",
          rating: 5,
          comment: "Clean accommodation near USJ and responsive owner.",
          createdAt: "2026-10-01T08:00:00Z",
        },
      },
    ],
    receivedReviews: [
      {
        id: 1,
        reviewerName: "Kavindu Perera",
        rating: 5,
        comment: "Clean accommodation near USJ and responsive owner.",
        listingTitle: "Wijerama Heights Residence",
        listingStatus: "approved",
        stayStartDate: "2026-09-01",
        stayEndDate: "2026-09-30",
        createdAt: "2026-10-01T08:00:00Z",
      },
    ],
    eligibleConversations: [],
  },
};

export function StarDisplay({ rating, size = 14 }) {
  const val = Math.round(Number(rating || 0));
  return (
    <span className="inline-flex items-center gap-0.5 text-[#F59E0B]" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <FiStar
          key={n}
          size={size}
          fill={n <= val ? "currentColor" : "none"}
          className={n <= val ? "text-[#F59E0B]" : "text-[#C4C6CF]"}
        />
      ))}
    </span>
  );
}

function formatDate(val) {
  if (!val) return "-";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function UserRatingSummaryCard({ userId, role, isTesting = false }) {
  const direction = role === "owner" ? "student_to_owner" : "owner_to_student";
  const [summary, setSummary] = useState(() =>
    isTesting
      ? {
          averageRating: DEMO_DATA[role]?.ratingSummary?.average ?? 5,
          reviewCount: DEMO_DATA[role]?.ratingSummary?.count ?? 1,
          reviews: DEMO_DATA[role]?.receivedReviews ?? [],
        }
      : { averageRating: null, reviewCount: 0, reviews: [] }
  );
  const [loading, setLoading] = useState(!isTesting && Boolean(userId));

  useEffect(() => {
    if (isTesting || !userId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    reviewsApi
      .getUserReviews(userId, direction)
      .then((res) => {
        if (!active) return;
        setSummary({
          averageRating: res?.averageRating ?? null,
          reviewCount: Number(res?.reviewCount || 0),
          reviews: Array.isArray(res?.reviews) ? res.reviews : [],
        });
      })
      .catch(() => {
        /* keep default empty state */
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, direction, isTesting]);

  return (
    <section className="rounded-xl border border-[#C4C6CF]/60 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C4C6CF]/40 pb-3">
        <div className="flex items-center gap-2">
          <FiStar className="text-[#F59E0B]" />
          <h2 className="text-base font-semibold text-[#191C1E]">
            Stay Ratings &amp; Reviews
          </h2>
        </div>
        {summary.averageRating != null ? (
          <div className="flex items-center gap-2 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#78350F]">
            <StarDisplay rating={summary.averageRating} size={13} />
            <span className="tabular-nums">
              {summary.averageRating} ({summary.reviewCount}{" "}
              {summary.reviewCount === 1 ? "stay" : "stays"})
            </span>
          </div>
        ) : (
          <span className="text-xs text-[#43474E]">No completed stay reviews yet</span>
        )}
      </div>

      {loading ? (
        <p className="pt-4 text-xs text-[#43474E]">Loading stay reviews...</p>
      ) : summary.reviews.length === 0 ? (
        <p className="pt-4 text-xs text-[#43474E]">
          Verified reviews from completed boarding stays remain visible here permanently, even after listings expire.
        </p>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {summary.reviews.slice(0, 6).map((rev) => (
            <article
              key={rev.id}
              className="flex flex-col gap-1.5 rounded-lg border border-[#C4C6CF]/50 bg-[#F7F9FC] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#191C1E]">
                  {rev.reviewerName}
                </span>
                <StarDisplay rating={rev.rating} size={13} />
              </div>
              <p className="text-[11px] font-semibold text-[#00152F]">
                {rev.listingTitle}
                {rev.listingStatus && rev.listingStatus !== "approved" ? " (Past Listing)" : ""}
              </p>
              <p className="text-xs text-[#191C1E]">{rev.comment}</p>
              <span className="text-[11px] text-[#43474E]">
                {formatDate(rev.createdAt)}
              </span>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default function StaysAndReviewsPanel({ role = "student", isTesting = false }) {
  const isOwner = role === "owner";

  const [data, setData] = useState(() =>
    isTesting ? DEMO_DATA[role] || DEMO_DATA.student : null
  );
  const [loading, setLoading] = useState(!isTesting);
  const [busyKey, setBusyKey] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Per-stay review drafts { [stayId]: { rating: 5, comment: "" } }
  const [drafts, setDrafts] = useState({});
  // Quick record-stay selector from eligible conversations
  const [selectedConvId, setSelectedConvId] = useState("");
  const [markCompletedOnAdd, setMarkCompletedOnAdd] = useState(true);

  const notifySync = () => {
    window.dispatchEvent(new Event("boarding:notifications-updated"));
  };

  const loadData = useCallback(async () => {
    if (isTesting) return;
    setLoading(true);
    setError("");
    try {
      const res = await reviewsApi.getMyStays();
      setData(res);
      if (res?.eligibleConversations?.length && !selectedConvId) {
        setSelectedConvId(String(res.eligibleConversations[0].conversationId));
      }
    } catch (err) {
      setError(err.message || "Unable to load stays and reviews.");
    } finally {
      setLoading(false);
    }
  }, [isTesting, selectedConvId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function getDraft(stayId) {
    return drafts[stayId] || { rating: 5, comment: "" };
  }

  function setDraftField(stayId, patch) {
    setDrafts((prev) => ({
      ...prev,
      [stayId]: { ...(prev[stayId] || { rating: 5, comment: "" }), ...patch },
    }));
  }

  async function handleRecordStay(e) {
    e.preventDefault();
    if (!selectedConvId) return;
    setMessage("");
    setError("");

    if (isTesting) {
      setMessage("Stay creation simulated in demo mode.");
      return;
    }

    setBusyKey("create-stay");
    try {
      const res = await reviewsApi.createStay({
        conversationId: Number(selectedConvId),
        markCompleted: isOwner ? markCompletedOnAdd : false,
      });
      setMessage(res.message || "Stay recorded.");
      await loadData();
      notifySync();
    } catch (err) {
      setError(err.message || "Could not record stay.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleStayAction(stayId, status) {
    setMessage("");
    setError("");

    if (isTesting) {
      setData((prev) => ({
        ...prev,
        stays: (prev?.stays || []).map((s) =>
          s.id === stayId
            ? {
                ...s,
                status,
                ownerConfirmed: status !== "cancelled",
                canReview: status === "completed" && !s.myReview,
              }
            : s
        ),
      }));
      setMessage(`Stay marked as ${status}.`);
      return;
    }

    setBusyKey(`stay-${stayId}`);
    try {
      const res = await reviewsApi.updateStay(stayId, { status });
      setMessage(res.message || "Stay updated.");
      await loadData();
      notifySync();
    } catch (err) {
      setError(err.message || "Could not update stay.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSubmitReview(e, stayId) {
    e.preventDefault();
    const d = getDraft(stayId);
    const comment = String(d.comment || "").trim();
    if (!comment) {
      setError("Please enter a comment before submitting your review.");
      return;
    }
    setMessage("");
    setError("");

    if (isTesting) {
      setData((prev) => ({
        ...prev,
        stays: (prev?.stays || []).map((s) =>
          s.id === stayId
            ? {
                ...s,
                canReview: false,
                myReview: {
                  id: Date.now(),
                  rating: d.rating,
                  comment,
                  createdAt: new Date().toISOString(),
                },
              }
            : s
        ),
      }));
      setMessage("Review published.");
      return;
    }

    setBusyKey(`rev-${stayId}`);
    try {
      const res = await reviewsApi.submitReview({
        stayId,
        rating: d.rating,
        comment,
      });
      setMessage(res.message || "Review published.");
      await loadData();
      notifySync();
    } catch (err) {
      setError(err.message || "Could not submit review.");
    } finally {
      setBusyKey(null);
    }
  }

  const stays = data?.stays || [];
  const received = data?.receivedReviews || [];
  const eligible = data?.eligibleConversations || [];
  const ratingSummary = data?.ratingSummary || { average: null, count: 0 };

  return (
    <div className="flex flex-col gap-5">
      {message && (
        <p
          role="status"
          className="rounded-lg border border-[#86EFAC] bg-[#DCFCE7] px-4 py-2.5 text-sm font-semibold text-[#14532D]"
        >
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700"
        >
          {error}
        </p>
      )}

      {/* Rating Summary & Record New Stay */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#C4C6CF]/60 bg-white p-4 shadow-sm lg:col-span-5">
          <div>
            <p className="text-xs font-semibold text-[#43474E]">
              {isOwner ? "Your Owner Reputation" : "Your Student Stay Rating"}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-2xl font-bold tabular-nums text-[#00152F]">
                {ratingSummary.average != null ? `${ratingSummary.average} / 5` : "New"}
              </span>
              {ratingSummary.average != null && (
                <StarDisplay rating={ratingSummary.average} size={15} />
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#43474E]">
              Based on {ratingSummary.count}{" "}
              {ratingSummary.count === 1 ? "completed stay" : "completed stays"}
            </p>
          </div>
          <FiCheckCircle className="text-2xl text-[#15803D]" />
        </div>

        <form
          onSubmit={handleRecordStay}
          className="flex flex-col justify-between gap-3 rounded-xl border border-[#C4C6CF]/60 bg-white p-4 shadow-sm lg:col-span-7"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-[#00152F]">
            {isOwner ? "Record Stay From Student Inquiry" : "Request Stay Confirmation"}
          </p>
          {eligible.length === 0 ? (
            <p className="text-xs text-[#43474E]">
              {isOwner
                ? "New student inquiries that have not yet been recorded as stays will appear here."
                : "Message a boarding owner about a listing first to request stay confirmation."}
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={selectedConvId}
                onChange={(e) => setSelectedConvId(e.target.value)}
                aria-label="Select conversation to record stay"
                className="min-w-[200px] flex-1 rounded-lg border border-[#C4C6CF] bg-white px-3 py-2 text-xs font-semibold text-[#191C1E] outline-none focus:border-[#00152F]"
              >
                {eligible.map((c) => (
                  <option key={c.conversationId} value={c.conversationId}>
                    {isOwner ? c.studentName : c.ownerName} — {c.listingTitle}
                  </option>
                ))}
              </select>

              {isOwner && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#191C1E]">
                  <input
                    type="checkbox"
                    checked={markCompletedOnAdd}
                    onChange={(e) => setMarkCompletedOnAdd(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#00152F]"
                  />
                  Mark completed
                </label>
              )}

              <button
                type="submit"
                disabled={busyKey === "create-stay"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00152F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2A4A] disabled:opacity-60"
              >
                <FiPlus size={14} />
                {busyKey === "create-stay"
                  ? "Saving..."
                  : isOwner
                  ? "Confirm Stay"
                  : "Request Confirmation"}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Stays List + Two-Way Review Forms */}
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-bold text-[#191C1E]">
          Your Stays ({stays.length})
        </h2>

        {loading ? (
          <div className="rounded-xl border border-[#C4C6CF]/60 bg-white p-6 text-center text-sm text-[#43474E]">
            Loading your boarding stays...
          </div>
        ) : stays.length === 0 ? (
          <div className="rounded-xl border border-[#C4C6CF]/60 bg-white p-8 text-center text-sm text-[#43474E]">
            No stay records yet. Once a stay is confirmed and completed, both student and owner can rate and review each other here.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {stays.map((stay) => {
              const draft = getDraft(stay.id);
              const busy = busyKey === `stay-${stay.id}` || busyKey === `rev-${stay.id}`;
              const statusTone =
                stay.status === "completed" && stay.ownerConfirmed
                  ? "bg-[#DCFCE7] text-[#14532D]"
                  : stay.ownerConfirmed
                  ? "bg-[#E0F2FE] text-[#0369A1]"
                  : "bg-[#FEF3C7] text-[#78350F]";
              const statusText =
                stay.status === "completed" && stay.ownerConfirmed
                  ? "Completed Stay"
                  : stay.ownerConfirmed
                  ? "Active Stay"
                  : "Awaiting Owner Confirmation";

              return (
                <article
                  key={stay.id}
                  className="flex flex-col gap-3 rounded-xl border border-[#C4C6CF]/60 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <FiHome className="text-[#00152F]" />
                        <h3 className="text-sm font-bold text-[#191C1E]">
                          {stay.listingTitle}
                        </h3>
                        {stay.listingStatus !== "approved" && (
                          <span className="rounded bg-[#ECEEF1] px-2 py-0.5 text-[11px] font-semibold text-[#43474E]">
                            Past Listing ({stay.listingStatus})
                          </span>
                        )}
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusTone}`}>
                          {statusText}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-[#43474E]">
                        <span className="inline-flex items-center gap-1">
                          <FiUser size={12} />
                          {isOwner ? `Student: ${stay.studentName}` : `Owner: ${stay.ownerName}`}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <FiCalendar size={12} />
                          {formatDate(stay.startDate)}
                          {stay.endDate ? ` → ${formatDate(stay.endDate)}` : ""}
                        </span>
                      </div>
                    </div>

                    {isOwner && stay.status !== "completed" && stay.status !== "cancelled" && (
                      <div className="flex flex-wrap gap-2">
                        {!stay.ownerConfirmed && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStayAction(stay.id, "active")}
                            className="rounded-lg border border-[#C4C6CF] px-3 py-1.5 text-xs font-semibold text-[#00152F] hover:bg-[#F2F4F7] disabled:opacity-50"
                          >
                            Confirm Stay
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStayAction(stay.id, "completed")}
                          className="rounded-lg bg-[#00152F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2A4A] disabled:opacity-50"
                        >
                          Mark Stay Completed
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Submitted Reviews (Both Directions) */}
                  {(stay.myReview || stay.counterpartReview) && (
                    <div className="grid gap-3 border-t border-[#C4C6CF]/40 pt-3 md:grid-cols-2">
                      {stay.myReview && (
                        <div className="rounded-lg border border-[#C4C6CF]/50 bg-[#F7F9FC] p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#00152F]">
                              Your Review
                            </span>
                            <StarDisplay rating={stay.myReview.rating} />
                          </div>
                          <p className="mt-1 text-xs text-[#191C1E]">
                            {stay.myReview.comment}
                          </p>
                        </div>
                      )}

                      {stay.counterpartReview && (
                        <div className="rounded-lg border border-[#C4C6CF]/50 bg-[#FFFBEB] p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#78350F]">
                              {isOwner ? "Student's Review of You" : "Owner's Review of You"}
                            </span>
                            <StarDisplay rating={stay.counterpartReview.rating} />
                          </div>
                          <p className="mt-1 text-xs text-[#191C1E]">
                            {stay.counterpartReview.comment}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Review Submission Form (after stay completion) */}
                  {stay.canReview && (
                    <form
                      onSubmit={(e) => handleSubmitReview(e, stay.id)}
                      className="flex flex-col gap-2.5 border-t border-[#C4C6CF]/40 pt-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#191C1E]">
                          Rate &amp; review {isOwner ? stay.studentName : stay.ownerName}
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setDraftField(stay.id, { rating: n })}
                              aria-label={`${n} star${n > 1 ? "s" : ""}`}
                              className="p-0.5 text-[#F59E0B]"
                            >
                              <FiStar
                                size={18}
                                fill={n <= draft.rating ? "currentColor" : "none"}
                                className={
                                  n <= draft.rating ? "text-[#F59E0B]" : "text-[#C4C6CF]"
                                }
                              />
                            </button>
                          ))}
                          <span className="ml-1.5 text-xs font-semibold tabular-nums text-[#43474E]">
                            {draft.rating}/5
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={draft.comment}
                          disabled={busy}
                          onChange={(e) =>
                            setDraftField(stay.id, { comment: e.target.value })
                          }
                          placeholder={
                            isOwner
                              ? "Share feedback on punctuality, room care, and communication..."
                              : "Share feedback on the owner, cleanliness, safety, and accuracy..."
                          }
                          className="flex-1 rounded-lg border border-[#C4C6CF] bg-white px-3 py-2 text-xs text-[#191C1E] outline-none focus:border-[#00152F]"
                        />
                        <button
                          type="submit"
                          disabled={busy || !String(draft.comment || "").trim()}
                          className="shrink-0 rounded-lg bg-[#FDBF35] px-4 py-2 text-xs font-bold text-[#412D00] hover:bg-[#F7D878] disabled:opacity-50"
                        >
                          {busy ? "Posting..." : "Submit Review"}
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Historical Reviews Received (Persists Across Expired Listings) */}
      {received.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-bold text-[#191C1E]">
            Reviews Received ({received.length})
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {received.map((rev) => (
              <article
                key={rev.id}
                className="flex flex-col gap-1.5 rounded-xl border border-[#C4C6CF]/60 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#191C1E]">
                    {rev.reviewerName}
                  </span>
                  <StarDisplay rating={rev.rating} />
                </div>
                <p className="text-[11px] font-semibold text-[#00152F]">
                  {rev.listingTitle}
                  {rev.listingStatus !== "approved" ? " (Past Listing)" : ""}
                </p>
                <p className="text-xs text-[#191C1E]">{rev.comment}</p>
                <span className="text-[11px] text-[#43474E]">
                  {formatDate(rev.createdAt)}
                </span>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
