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
    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#DCE8F8] bg-[#EAF3FC] sm:h-24 sm:w-24">
      {src && !imageError ? (
        <img
          src={src}
          alt={title}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <FiImage
          className="text-2xl text-[#9ABBE8]"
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
      <div className="mx-auto w-full max-w-5xl text-[#1E3A5F]">
        <h1 className="mb-5 text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
          Listing Approvals
        </h1>

        {isTesting && (
          <div className="glass-subtle mb-4 rounded-xl p-3.5">
            <p className="text-xs font-bold text-[#4C75B5]">Frontend Demonstration</p>
            <p className="mt-0.5 text-xs text-[#5B7A9F]">
              These are sample listing approvals saved only in this browser.
            </p>
          </div>
        )}

        {/* STATUS FILTER BUTTONS */}
        <div className="mb-5 flex flex-wrap gap-2.5">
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
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                filter === item.value
                  ? "bg-[#5B86C9] text-white shadow-xs"
                  : "glass-card text-[#4B6B94] hover:border-[#8AB0E6] hover:text-[#1E3A5F]"
              }`}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        <h2 className="mb-4 text-lg font-bold text-[#1E3A5F]">{heading}</h2>

        {message && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-[#CFE0F5] bg-[#EAF3FC] px-4 py-2.5 text-xs font-semibold text-[#1E3A5F]"
          >
            {message}
          </p>
        )}

        {/* LISTING CARDS */}
        <div className="space-y-4">
          {loading && (
            <div className="glass-panel rounded-2xl p-6 text-center text-sm text-[#5B7A9F]">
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
                  className="glass-panel rounded-2xl p-4 md:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <ListingImage src={listing.image} title={listing.title} />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2.5">
                        <div>
                          <h3 className="text-lg font-bold text-[#1E3A5F]">
                            {listing.title}
                          </h3>
                          <p className="mt-0.5 text-[11px] font-semibold text-[#5B86C9]">
                            Listing ID: #{listing.id} · {listing.propertyType || "Room"}
                          </p>
                        </div>

                        <span
                          className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
                            listing.status === "approved"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : listing.status === "rejected"
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-[#CFE0F5] bg-[#EAF3FC] text-[#4C75B5]"
                          }`}
                        >
                          {listing.status === "approved"
                            ? "Approved"
                            : listing.status === "rejected"
                            ? "Rejected"
                            : "Pending"}
                        </span>
                      </div>

                      <div className="mt-3 grid gap-2 text-xs text-[#4B6B94] sm:grid-cols-2">
                        <p className="flex items-center gap-1.5">
                          <FiUser className="shrink-0 text-[#5B86C9]" />
                          <span>Owner: <strong className="text-[#1E3A5F]">{listing.owner}</strong></span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <FiMapPin className="shrink-0 text-[#5B86C9]" />
                          <span>Location: {listing.address}</span>
                        </p>
                        <p>
                          Rent:{" "}
                          <span className="font-extrabold text-[#4C75B5]">
                            Rs. {Number(listing.rent).toLocaleString()} / {listing.rentPeriod || "Monthly"}
                          </span>
                        </p>
                        <p>
                          Gender Preference:{" "}
                          {formatGenderPreference(listing.genderPreference)}
                        </p>
                        {listing.submittedAt && (
                          <p className="flex items-center gap-1.5">
                            <FiCalendar className="shrink-0 text-[#5B86C9]" />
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
                        <p className="mt-2.5 text-xs leading-relaxed text-[#5B7A9F]">
                          Description: {listing.description}
                        </p>
                      )}

                      {gallery.length > 1 && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {gallery.map((imgUrl, index) => (
                            <img
                              key={`${listing.id}-img-${index}`}
                              src={imgUrl}
                              alt={`${listing.title} preview ${index + 1}`}
                              className="h-12 w-16 rounded-lg border border-[#DCE8F8] object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* VERIFICATION CHECKLIST */}
                  <div className="mt-4 border-t border-[#DCE8F8] pt-4">
                    <h4 className="mb-3 text-[11px] font-extrabold uppercase tracking-wider text-[#5B86C9]">
                      Verification Criteria
                    </h4>

                    <div className="grid gap-2.5 lg:grid-cols-2">
                      {listingVerificationCriteria.map((criterion) => (
                        <label
                          key={criterion.id}
                          className="glass-subtle flex cursor-pointer items-center gap-2.5 rounded-xl p-2.5 text-xs font-medium text-[#1E3A5F] transition hover:border-[#8AB0E6]"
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
                            className="h-3.5 w-3.5 rounded accent-[#5B86C9]"
                          />
                          <span>{criterion.label}</span>
                        </label>
                      ))}
                    </div>

                    {/* PROGRESS BAR */}
                    <p className="mb-1.5 mt-4 text-[11px] font-bold text-[#4C75B5]">
                      {completed} of {listingVerificationCriteria.length} criteria completed
                    </p>

                    <div className="h-1.5 overflow-hidden rounded-full bg-[#DCE8F8]">
                      <div
                        className="h-full rounded-full bg-[#5B86C9] transition-all"
                        style={{
                          width: `${(completed / listingVerificationCriteria.length) * 100}%`,
                        }}
                      />
                    </div>

                    {/* ADMIN REMARKS */}
                    <label className="mt-4 block text-xs font-bold text-[#4B6B94]">
                      Admin Remarks {pending ? "(required for rejection)" : ""}
                      <textarea
                        value={record.remarks || ""}
                        disabled={!pending || busy}
                        onChange={(e) =>
                          updateRecord(listing.id, { remarks: e.target.value })
                        }
                        placeholder="Enter verification remarks or rejection reason..."
                        rows={2}
                        className="mt-1.5 w-full rounded-xl border border-[#CFE0F5] bg-white p-2.5 text-xs font-normal text-[#1E3A5F] shadow-xs outline-none placeholder:text-[#7E99B8] focus:ring-2 focus:ring-[#5B86C9]/20 disabled:bg-[#F2F7FD]"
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
                            className="flex items-center gap-1.5 rounded-xl bg-[#5B86C9] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#4C75B5] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <FiCheckCircle />
                            {busy ? "Saving..." : "Approve Listing"}
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusChange(listing, "rejected")}
                            className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-40"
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
                          className="glass-subtle rounded-xl px-4 py-2 text-xs font-bold text-[#4C75B5] transition hover:bg-[#EAF3FC] disabled:opacity-40"
                        >
                          {busy ? "Saving..." : "Reopen Verification"}
                        </button>
                      )}
                    </div>

                    {pending && !allChecked && (
                      <p className="mt-2.5 text-[11px] text-[#6E8AB0]">
                        Complete all verification criteria before approving this listing.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}

          {!loading && visibleListings.length === 0 && (
            <div className="glass-panel flex flex-col items-center gap-2.5 rounded-2xl px-6 py-9 text-center">
              <FiHome className="text-3xl text-[#5B86C9]" />
              <p className="text-sm font-semibold text-[#5B7A9F]">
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
