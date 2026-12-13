import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";

import {
  FiHome,
  FiCheckCircle,
  FiXCircle,
  FiImage,
  FiMapPin,
  FiUser,
  FiCalendar,
  FiSearch,
  FiArrowLeft,
  FiX,
} from "react-icons/fi";

import DashboardLayout from "./DashboardLayout.jsx";
import { listingsApi } from "./api.js";

import {
  getApprovalListings,
  listingVerificationCriteria,
  updateListingStatus,
} from "./listingApprovalStorage.js";

function ListingImage({ src, title }) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#C4C6CF]/60 bg-[#ECEEF1]">
      {src && !imageError ? (
        <img
          src={src}
          alt={title}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <FiImage
          className="text-2xl text-[#74777F]"
          aria-label="Room image unavailable"
        />
      )}
    </div>
  );
}

function formatGenderPreference(value) {
  if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "Any";
  }
  const s = String(value || "").trim().toLowerCase();
  if (s === "male") return "Male";
  if (s === "female") return "Female";
  if (s === "any") return "Male, Female";
  return value ? String(value) : "Any";
}

function galleryOf(listing) {
  if (Array.isArray(listing.images) && listing.images.length > 0) return listing.images;
  return listing.image ? [listing.image] : [];
}

const statusBadge = {
  approved: { label: "Approved", cls: "bg-[#DCFCE7] text-[#14532D]" },
  rejected: { label: "Rejected", cls: "bg-[#FFDAD6] text-[#93000A]" },
  pending: { label: "Pending", cls: "bg-[#FEF3C7] text-[#78350F]" },
};

export default function ListingApprovals() {
  const location = useLocation();
  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const [listings, setListings] = useState(() =>
    isTesting ? getApprovalListings() : []
  );
  const [records, setRecords] = useState(() =>
    isTesting
      ? Object.fromEntries(
          getApprovalListings().map((item) => [
            item.id,
            {
              checks: item.checks || {},
              remarks: item.rejectionReason || "",
            },
          ])
        )
      : {}
  );

  const [loading, setLoading] = useState(!isTesting);
  const [savingId, setSavingId] = useState(null);
  const [filter, setFilter] = useState("pending");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [inspected, setInspected] = useState(null);

  useEffect(() => {
    if (isTesting) return;

    let mounted = true;
    setLoading(true);

    listingsApi
      .getAdminListings()
      .then((data) => {
        if (!mounted || !Array.isArray(data)) return;
        setListings(data);
        setRecords(
          Object.fromEntries(
            data.map((item) => [
              item.id,
              {
                checks: item.checks || {},
                remarks: item.rejectionReason || "",
              },
            ])
          )
        );
      })
      .catch((err) => {
        if (mounted) {
          setMessage(err.message || "Failed to load listing approvals.");
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [isTesting]);

  useEffect(() => {
    if (!inspected) return;
    const onKey = (e) => {
      if (e.key === "Escape") setInspected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspected]);

  function updateRecord(id, changes) {
    setRecords((prev) => ({
      ...prev,
      [id]: {
        checks: prev[id]?.checks || {},
        remarks: prev[id]?.remarks || "",
        ...changes,
      },
    }));
  }

  function updateCheckbox(id, criterionId, checked) {
    setRecords((prev) => ({
      ...prev,
      [id]: {
        remarks: prev[id]?.remarks || "",
        checks: {
          ...(prev[id]?.checks || {}),
          [criterionId]: checked,
        },
      },
    }));
  }

  const pendingCount = listings.filter((listing) => listing.status === "pending").length;
  const approvedCount = listings.filter((listing) => listing.status === "approved").length;
  const rejectedCount = listings.filter((listing) => listing.status === "rejected").length;

  const q = query.trim().toLowerCase();
  const visibleListings = listings.filter(
    (listing) =>
      listing.status === filter &&
      (!q ||
        `${listing.title ?? ""} ${listing.owner ?? ""} ${listing.address ?? ""} ${listing.id ?? ""}`
          .toLowerCase()
          .includes(q))
  );

  async function handleStatusChange(listing, status) {
    const record = records[listing.id] || {
      checks: listing.checks || {},
      remarks: listing.rejectionReason || "",
    };
    const checks = record.checks || {};
    const remarks = String(record.remarks || "").trim();

    if (status === "approved") {
      const allChecked = listingVerificationCriteria.every(
        (criterion) => checks[criterion.id] === true
      );
      if (!allChecked) {
        setMessage("Complete all verification criteria first.");
        return;
      }
    }

    if (status === "rejected" && !remarks) {
      setMessage("Please enter a rejection reason in Admin Remarks before rejecting.");
      return;
    }

    const nextChecks = status === "pending" ? {} : checks;
    const nextRemarks = status === "pending" ? "" : remarks;

    if (isTesting) {
      const updatedList = updateListingStatus(
        listing.id,
        status,
        nextRemarks,
        nextChecks
      );
      setListings(updatedList);
      updateRecord(listing.id, {
        checks: nextChecks,
        remarks: nextRemarks,
      });
      setMessage(
        status === "approved"
          ? "Listing approved in demo mode."
          : status === "rejected"
          ? "Listing rejected in demo mode."
          : "Listing verification reopened in demo mode."
      );
      return;
    }

    setSavingId(listing.id);
    setMessage("");
    try {
      const res = await listingsApi.updateApprovalStatus(
        listing.id,
        status,
        nextRemarks,
        nextChecks
      );
      setListings((prev) =>
        prev.map((item) =>
          item.id === listing.id
            ? {
                ...item,
                status: res.status || status,
                checks: res.checks || nextChecks,
                rejectionReason: res.remarks ?? nextRemarks,
              }
            : item
        )
      );
      updateRecord(listing.id, {
        checks: res.checks || nextChecks,
        remarks: status === "pending" ? "" : (res.remarks ?? nextRemarks),
      });
      setMessage(
        res.message ||
          (status === "approved"
            ? "Listing approved successfully."
            : status === "rejected"
            ? "Listing rejected successfully."
            : "Listing reopened for verification.")
      );
    } catch (err) {
      setMessage(err.message || "Failed to update listing status.");
    } finally {
      setSavingId(null);
    }
  }

  const filterWord =
    filter === "pending" ? "Pending" : filter === "approved" ? "Approved" : "Rejected";
  const heading = `${filterWord} Listings (${visibleListings.length})`;

  const outlineBtn =
    "rounded-[10px] border border-[#C4C6CF] px-4 py-2 text-sm font-bold text-[#00152F] transition hover:bg-[#F2F4F7] disabled:cursor-not-allowed disabled:opacity-40";

  const pageHeader = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-bold text-[#191C1E]">Listing Approvals</h1>
        <p className="text-sm text-[#43474E]">
          Review pending boarding property submissions, photos, and pricing before publishing
        </p>
      </div>
      <Link
        to={isTesting ? "/test-admin-dashboard" : "/admin-dashboard"}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-[10px] border border-[#C4C6CF] px-4 py-2 text-sm font-bold text-[#191C1E] transition hover:bg-[#F2F4F7]"
      >
        <FiArrowLeft aria-hidden="true" />
        Back to Overview
      </Link>
    </div>
  );

  return (
    <DashboardLayout role="admin" header={pageHeader}>
      <div className="w-full max-w-6xl text-[#191C1E]">
        {isTesting && (
          <p className="mb-4 inline-block rounded bg-[#ECEEF1] px-3 py-1.5 text-xs font-semibold text-[#43474E]">
            Frontend demonstration: sample listing approvals saved only in this browser.
          </p>
        )}

        {/* STATUS FILTERS + SEARCH */}
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Listing approval status">
            {[
              { value: "pending", label: "Pending", count: pendingCount },
              { value: "approved", label: "Approved", count: approvedCount },
              { value: "rejected", label: "Rejected", count: rejectedCount },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={filter === item.value}
                onClick={() => {
                  setFilter(item.value);
                  setMessage("");
                }}
                className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                  filter === item.value
                    ? "bg-[#00152F] text-white"
                    : "border border-[#C4C6CF] bg-white text-[#43474E] hover:bg-[#F2F4F7]"
                }`}
              >
                {item.label} ({item.count})
              </button>
            ))}
          </div>

          <label className="relative w-full sm:w-72">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base text-[#43474E]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search listing, owner, or area..."
              aria-label="Search listing approvals"
              className="w-full rounded-[10px] border border-[#C4C6CF] bg-white py-2 pl-9 pr-3 text-sm text-[#191C1E] outline-none placeholder:text-[#43474E]/70 focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]"
            />
          </label>
        </div>

        <h2 className="mb-4 text-xl font-bold text-[#191C1E]">{heading}</h2>

        {message && (
          <p
            role="status"
            className="mb-4 rounded-[10px] border border-[#C4C6CF]/60 bg-[#F2F4F7] px-4 py-2.5 text-sm font-semibold text-[#191C1E]"
          >
            {message}
          </p>
        )}

        {/* LISTING CARDS */}
        <div className="space-y-5">
          {loading && (
            <div className="rounded-xl border border-[#C4C6CF]/60 bg-white p-6 text-center text-sm text-[#43474E]">
              Loading listing approval requests...
            </div>
          )}

          {!loading &&
            visibleListings.map((listing) => {
              const record = records[listing.id] || {
                checks: listing.checks || {},
                remarks: listing.rejectionReason || "",
              };

              const completed = listingVerificationCriteria.filter(
                (criterion) => record.checks?.[criterion.id] === true
              ).length;

              const allChecked = completed === listingVerificationCriteria.length;
              const pending = listing.status === "pending";
              const busy = savingId === listing.id;
              const facilitiesList = Array.isArray(listing.facilities)
                ? listing.facilities
                : [];
              const gallery =
                Array.isArray(listing.images) && listing.images.length > 0
                  ? listing.images
                  : listing.image
                  ? [listing.image]
                  : [];
              const badge = statusBadge[listing.status] || statusBadge.pending;

              return (
                <article
                  key={listing.id}
                  className="rounded-xl border border-[#C4C6CF]/60 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <ListingImage src={listing.image} title={listing.title} />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2.5">
                        <div>
                          <h3 className="text-lg font-bold text-[#191C1E]">
                            {listing.title}
                          </h3>
                          <p className="text-xs font-semibold tabular-nums text-[#00152F]/80">
                            Listing ID: #{listing.id} • {listing.propertyType || "Room"}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="mt-3 grid gap-x-6 gap-y-1.5 text-sm text-[#43474E] md:grid-cols-2">
                        <p className="flex items-center gap-1.5">
                          <FiUser className="shrink-0 text-[#00152F]" />
                          <span>Owner: <strong className="text-[#191C1E]">{listing.owner}</strong></span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <FiMapPin className="shrink-0 text-[#00152F]" />
                          <span>Location: {listing.address}</span>
                        </p>
                        <p>
                          Rent:{" "}
                          <span className="font-bold tabular-nums text-[#00152F]">
                            Rs. {Number(listing.rent).toLocaleString()} / {listing.rentPeriod || "Monthly"}
                          </span>
                        </p>
                        <p>
                          Gender Preference:{" "}
                          {formatGenderPreference(listing.genderPreference)}
                        </p>
                        {listing.submittedAt && (
                          <p className="flex items-center gap-1.5">
                            <FiCalendar className="shrink-0 text-[#00152F]" />
                            <span>Submitted: {listing.submittedAt}</span>
                          </p>
                        )}
                        <p>
                          Facilities:{" "}
                          {facilitiesList.length > 0
                            ? facilitiesList.join(", ")
                            : "None listed"}
                        </p>
                      </div>

                      {listing.description && (
                        <p className="mt-2.5 text-sm leading-relaxed text-[#43474E]">
                          Description: {listing.description}
                        </p>
                      )}

                      {gallery.length > 1 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {gallery.map((imgUrl, index) => (
                            <img
                              key={`${listing.id}-img-${index}`}
                              src={imgUrl}
                              alt={`${listing.title} preview ${index + 1}`}
                              className="h-12 w-16 rounded-lg border border-[#C4C6CF]/60 object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* VERIFICATION CHECKLIST */}
                  <div className="mt-4 border-t border-[#C4C6CF]/40 pt-4">
                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#43474E]">
                      Verification Criteria
                    </h4>

                    <div className="grid gap-2.5 lg:grid-cols-2">
                      {listingVerificationCriteria.map((criterion) => {
                        const checked = !!record.checks?.[criterion.id];
                        return (
                          <label
                            key={criterion.id}
                            className={`flex cursor-pointer items-center gap-3 rounded-[10px] border px-3.5 py-2.5 text-sm text-[#191C1E] transition-colors hover:bg-[#F2F4F7] ${
                              checked
                                ? "border-[#00152F]/30 bg-[#F2F4F7]"
                                : "border-[#C4C6CF]/60 bg-white"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!pending || busy}
                              onChange={(e) =>
                                updateCheckbox(
                                  listing.id,
                                  criterion.id,
                                  e.target.checked
                                )
                              }
                              className="h-4 w-4 rounded accent-[#00152F]"
                            />
                            <span>{criterion.label}</span>
                          </label>
                        );
                      })}
                    </div>

                    {/* PROGRESS BAR */}
                    <p className="mb-1.5 mt-4 text-xs font-bold tabular-nums text-[#00152F]">
                      {completed} of {listingVerificationCriteria.length} criteria completed
                    </p>

                    <div className="h-1.5 overflow-hidden rounded-full bg-[#ECEEF1]">
                      <div
                        className="h-full rounded-full bg-[#00152F] transition-all"
                        style={{
                          width: `${(completed / listingVerificationCriteria.length) * 100}%`,
                        }}
                      />
                    </div>

                    {/* ADMIN REMARKS */}
                    <label className="mt-4 block text-sm font-semibold text-[#191C1E]">
                      Admin Remarks {pending ? "(required for rejection)" : ""}
                      <textarea
                        value={record.remarks || ""}
                        disabled={!pending || busy}
                        onChange={(e) =>
                          updateRecord(listing.id, { remarks: e.target.value })
                        }
                        placeholder="Enter verification remarks or rejection reason..."
                        rows={2}
                        className="mt-1.5 w-full rounded-[10px] border border-[#C4C6CF] bg-white p-2.5 text-sm font-normal text-[#191C1E] outline-none placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F] disabled:bg-[#F2F4F7]"
                      />
                    </label>

                    {/* ACTION BUTTONS */}
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      {pending ? (
                        <>
                          <button
                            type="button"
                            disabled={!allChecked || busy}
                            onClick={() => handleStatusChange(listing, "approved")}
                            className="flex items-center gap-1.5 rounded-[10px] bg-[#15803D] px-4 py-2 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <FiCheckCircle />
                            {busy ? "Saving..." : "Approve Listing"}
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusChange(listing, "rejected")}
                            className="flex items-center gap-1.5 rounded-[10px] border border-[#BA1A1A] px-4 py-2 text-sm font-bold text-[#BA1A1A] transition hover:bg-[#FFDAD6]/40 disabled:opacity-40"
                          >
                            <FiXCircle />
                            Reject Listing
                          </button>

                          <button
                            type="button"
                            onClick={() => setInspected(listing)}
                            className={outlineBtn}
                          >
                            Inspect Photos
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusChange(listing, "pending")}
                            className={outlineBtn}
                          >
                            {busy ? "Saving..." : "Reopen Verification"}
                          </button>

                          <button
                            type="button"
                            onClick={() => setInspected(listing)}
                            className={`${outlineBtn} text-[#43474E]`}
                          >
                            View Photos
                          </button>
                        </>
                      )}
                    </div>

                    {pending && !allChecked && (
                      <p className="mt-2.5 text-xs text-[#43474E]">
                        Complete all verification criteria before approving this listing.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}

          {!loading && visibleListings.length === 0 && (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-[#C4C6CF]/60 bg-white px-6 py-10 text-center">
              <FiHome className="text-3xl text-[#43474E]" />
              <p className="text-base font-bold text-[#191C1E]">
                {q
                  ? "No listings match your search"
                  : filter === "pending"
                  ? "No pending listings."
                  : filter === "approved"
                  ? "No approved listings yet."
                  : "No rejected listings yet."}
              </p>
              <p className="text-sm text-[#43474E]">
                Switch tabs or clear your search to see other submissions.
              </p>
            </div>
          )}
        </div>
      </div>

      {inspected &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#00152F]/60 p-4"
            onClick={() => setInspected(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${inspected.title} photos`}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5 shadow-lg"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#C4C6CF]/40 pb-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-[#191C1E]">{inspected.title}</h2>
                  <p className="text-xs text-[#43474E]">
                    {inspected.owner} • {inspected.address}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspected(null)}
                  aria-label="Close photos"
                  className="shrink-0 rounded-full p-1.5 text-xl text-[#43474E] transition hover:bg-[#F2F4F7]"
                >
                  <FiX />
                </button>
              </div>

              {galleryOf(inspected).length === 0 ? (
                <p className="py-8 text-center text-sm text-[#43474E]">
                  No photos were uploaded for this listing.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {galleryOf(inspected).map((imgUrl, index) => (
                    <img
                      key={`${inspected.id}-photo-${index}`}
                      src={imgUrl}
                      alt={`${inspected.title} photo ${index + 1}`}
                      className="h-52 w-full rounded-[10px] border border-[#C4C6CF]/60 object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </DashboardLayout>
  );
}