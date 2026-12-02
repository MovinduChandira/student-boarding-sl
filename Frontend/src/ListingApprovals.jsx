import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  FiHome,
  FiCheckCircle,
  FiXCircle,
  FiImage,
  FiMapPin,
  FiUser,
  FiCalendar,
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
    <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-blue-100 bg-blue-50 sm:h-32 sm:w-32">
      {src && !imageError ? (
        <img
          src={src}
          alt={title}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <FiImage
          className="text-4xl text-blue-300"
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
  const visibleListings = listings.filter((listing) => listing.status === filter);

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

  const heading =
    filter === "pending"
      ? `Pending Approval (${pendingCount})`
      : filter === "approved"
      ? `Approved Listings (${approvedCount})`
      : `Rejected Listings (${rejectedCount})`;

  return (
    <DashboardLayout role="admin">
      <div className="mx-auto w-full max-w-6xl text-slate-900">
        <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
          Quality Moderation
        </p>
        <h1 className="mb-2 mt-1 text-3xl font-extrabold text-slate-900 md:text-4xl">
          Listing{" "}
          <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
            Approvals
          </span>
        </h1>
        <p className="mb-7 text-sm text-slate-600">
          Verify the boarding details provided by owners before approving listings.
        </p>

        {isTesting && (
          <div className="glass-subtle mb-6 rounded-2xl p-4">
            <p className="font-bold text-blue-700">Frontend Demonstration</p>
            <p className="mt-1 text-sm text-slate-600">
              These are sample listing approvals saved only in this browser.
            </p>
          </div>
        )}

        {/* STATUS FILTER BUTTONS */}
        <div className="mb-6 flex flex-wrap gap-3">
          {[
            { value: "pending", label: "Pending", count: pendingCount },
            { value: "approved", label: "Approved", count: approvedCount },
            { value: "rejected", label: "Rejected", count: rejectedCount },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                setFilter(item.value);
                setMessage("");
              }}
              className={`rounded-xl px-5 py-2.5 text-sm font-bold transition ${
                filter === item.value
                  ? "bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-md shadow-blue-500/20"
                  : "glass-card text-slate-700 hover:border-blue-300 hover:text-blue-700"
              }`}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        <h2 className="mb-5 text-2xl font-bold text-slate-800">{heading}</h2>

        {message && (
          <p
            role="status"
            className="mb-5 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-semibold text-blue-800"
          >
            {message}
          </p>
        )}

        {/* LISTING CARDS */}
        <div className="space-y-6">
          {loading && (
            <div className="glass-panel rounded-3xl p-8 text-center text-slate-600">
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

              return (
                <article
                  key={listing.id}
                  className="glass-panel rounded-3xl p-5 md:p-7"
                >
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                    <ListingImage src={listing.image} title={listing.title} />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-2xl font-bold text-slate-900">
                            {listing.title}
                          </h3>
                          <p className="mt-1 text-xs font-semibold text-blue-600">
                            Listing ID: #{listing.id} · {listing.propertyType || "Room"}
                          </p>
                        </div>

                        <span
                          className={`rounded-full border px-4 py-1.5 text-xs font-bold ${
                            listing.status === "approved"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : listing.status === "rejected"
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-blue-200 bg-blue-50 text-blue-700"
                          }`}
                        >
                          {listing.status === "approved"
                            ? "Approved"
                            : listing.status === "rejected"
                            ? "Rejected"
                            : "Pending"}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-2.5 text-sm text-slate-600 sm:grid-cols-2">
                        <p className="flex items-center gap-2">
                          <FiUser className="shrink-0 text-blue-600" />
                          <span>Owner: <strong className="text-slate-900">{listing.owner}</strong></span>
                        </p>
                        <p className="flex items-center gap-2">
                          <FiMapPin className="shrink-0 text-blue-600" />
                          <span>Location: {listing.address}</span>
                        </p>
                        <p>
                          Rent:{" "}
                          <span className="font-extrabold text-blue-600">
                            Rs. {Number(listing.rent).toLocaleString()} / {listing.rentPeriod || "Monthly"}
                          </span>
                        </p>
                        <p>
                          Gender Preference:{" "}
                          {formatGenderPreference(listing.genderPreference)}
                        </p>
                        {listing.submittedAt && (
                          <p className="flex items-center gap-2">
                            <FiCalendar className="shrink-0 text-blue-600" />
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
                        <p className="mt-3 text-sm leading-relaxed text-slate-600">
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
                              className="h-14 w-20 rounded-xl border border-blue-100 object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* VERIFICATION CHECKLIST */}
                  <div className="mt-6 border-t border-blue-100 pt-6">
                    <h4 className="mb-4 text-xs font-extrabold uppercase tracking-wider text-blue-600">
                      Verification Criteria
                    </h4>

                    <div className="grid gap-3 lg:grid-cols-2">
                      {listingVerificationCriteria.map((criterion) => (
                        <label
                          key={criterion.id}
                          className="glass-subtle flex cursor-pointer items-center gap-3 rounded-xl p-3.5 text-sm font-medium text-slate-800 transition hover:border-blue-300"
                        >
                          <input
                            type="checkbox"
                            checked={!!record.checks?.[criterion.id]}
                            disabled={!pending || busy}
                            onChange={(e) =>
                              updateCheckbox(
                                listing.id,
                                criterion.id,
                                e.target.checked
                              )
                            }
                            className="h-4 w-4 rounded accent-blue-600"
                          />
                          <span>{criterion.label}</span>
                        </label>
                      ))}
                    </div>

                    {/* PROGRESS BAR */}
                    <p className="mb-2 mt-5 text-xs font-bold text-blue-700">
                      {completed} of {listingVerificationCriteria.length} criteria completed
                    </p>

                    <div className="h-2 overflow-hidden rounded-full bg-blue-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all"
                        style={{
                          width: `${(completed / listingVerificationCriteria.length) * 100}%`,
                        }}
                      />
                    </div>

                    {/* ADMIN REMARKS */}
                    <label className="mt-6 block text-sm font-bold text-slate-700">
                      Admin Remarks {pending ? "(required for rejection)" : ""}
                      <textarea
                        value={record.remarks || ""}
                        disabled={!pending || busy}
                        onChange={(e) =>
                          updateRecord(listing.id, { remarks: e.target.value })
                        }
                        placeholder="Enter verification remarks or rejection reason..."
                        rows={2}
                        className="mt-2 w-full rounded-xl border border-blue-200/80 bg-white p-3 font-normal text-slate-900 shadow-xs outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/25 disabled:bg-slate-50"
                      />
                    </label>

                    {/* ACTION BUTTONS */}
                    <div className="mt-6 flex flex-wrap gap-3">
                      {pending ? (
                        <>
                          <button
                            type="button"
                            disabled={!allChecked || busy}
                            onClick={() => handleStatusChange(listing, "approved")}
                            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <FiCheckCircle />
                            {busy ? "Saving..." : "Approve Listing"}
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusChange(listing, "rejected")}
                            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-6 py-3 text-sm font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-40"
                          >
                            <FiXCircle />
                            Reject Listing
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(listing, "pending")}
                          className="glass-subtle rounded-xl px-6 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-40"
                        >
                          {busy ? "Saving..." : "Reopen Verification"}
                        </button>
                      )}
                    </div>

                    {pending && !allChecked && (
                      <p className="mt-3 text-xs text-slate-500">
                        Complete all verification criteria before approving this listing.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}

          {!loading && visibleListings.length === 0 && (
            <div className="glass-panel flex flex-col items-center gap-3 rounded-3xl px-6 py-12 text-center">
              <FiHome className="text-4xl text-blue-600" />
              <p className="text-lg font-semibold text-slate-600">
                {filter === "pending"
                  ? "No pending listings."
                  : filter === "approved"
                  ? "No approved listings yet."
                  : "No rejected listings yet."}
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
