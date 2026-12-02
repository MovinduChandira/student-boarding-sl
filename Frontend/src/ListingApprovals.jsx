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

// ====================================
// ROOM IMAGE COMPONENT
// ====================================

function ListingImage({ src, title }) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden bg-[#0A4682] sm:h-32 sm:w-32">
      {src && !imageError ? (
        <img
          src={src}
          alt={title}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <FiImage
          className="text-4xl text-white/60"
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

// ====================================
// ADMIN LISTING APPROVALS PAGE
// ====================================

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

  // ====================================
  // LISTING COUNTS
  // ====================================

  const pendingCount = listings.filter(
    (listing) => listing.status === "pending"
  ).length;

  const approvedCount = listings.filter(
    (listing) => listing.status === "approved"
  ).length;

  const rejectedCount = listings.filter(
    (listing) => listing.status === "rejected"
  ).length;

  const visibleListings = listings.filter(
    (listing) => listing.status === filter
  );

  // ====================================
  // APPROVE, REJECT OR REOPEN
  // ====================================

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

  // ====================================
  // PAGE HEADING
  // ====================================

  const heading =
    filter === "pending"
      ? `Pending Approval (${pendingCount})`
      : filter === "approved"
      ? `Approved Listings (${approvedCount})`
      : `Rejected Listings (${rejectedCount})`;

  return (
    <DashboardLayout role="admin">
      <div className="mx-auto w-full max-w-6xl text-white">
        {/* PAGE HEADING */}
        <h1 className="mb-3 text-3xl font-bold text-[#E5B95C]">
          Listing Approvals
        </h1>
        <p className="mb-7 text-white/80">
          Verify the boarding details provided by owners before approving listings.
        </p>

        {/* DEMO NOTICE */}
        {isTesting && (
          <div className="mb-6 border border-[#E5B95C] bg-[#104D87] p-4">
            <p className="font-bold text-[#E5B95C]">Frontend Demonstration</p>
            <p className="mt-1 text-sm text-white/80">
              These are sample listing approvals saved only in this browser.
            </p>
          </div>
        )}

        {/* ====================================
            STATUS FILTER BUTTONS
        ==================================== */}
        <div className="mb-6 flex flex-wrap gap-3">
          {[
            {
              value: "pending",
              label: "Pending",
              count: pendingCount,
            },
            {
              value: "approved",
              label: "Approved",
              count: approvedCount,
            },
            {
              value: "rejected",
              label: "Rejected",
              count: rejectedCount,
            },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                setFilter(item.value);
                setMessage("");
              }}
              className={`rounded px-5 py-2 text-sm font-semibold transition ${
                filter === item.value
                  ? "bg-[#F5B800] text-black"
                  : "bg-[#1B73C4] text-white hover:bg-[#3C85C5]"
              }`}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        <h2 className="mb-5 text-2xl font-bold text-[#E5B95C]">{heading}</h2>

        {/* ====================================
            STATUS MESSAGE
        ==================================== */}
        {message && (
          <p
            role="status"
            className="mb-5 rounded border border-white/30 bg-[#104D87] px-5 py-3 text-sm font-semibold"
          >
            {message}
          </p>
        )}

        {/* ====================================
            LISTING CARDS
        ==================================== */}
        <div className="space-y-6">
          {loading && (
            <div className="border border-white/30 bg-[#3C85C5] p-8 text-center">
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
                  className="border border-white/30 bg-[#3C85C5] p-5 shadow-md md:p-7"
                >
                  {/* LISTING INFORMATION */}
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                    <ListingImage src={listing.image} title={listing.title} />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-2xl font-bold text-[#F5D080]">
                            {listing.title}
                          </h3>
                          <p className="mt-1 text-sm text-white/80">
                            Listing ID: {listing.id} · {listing.propertyType || "Room"}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
                            listing.status === "approved"
                              ? "bg-green-600 text-white"
                              : listing.status === "rejected"
                              ? "bg-red-600 text-white"
                              : "bg-[#E5B95C] text-black"
                          }`}
                        >
                          {listing.status === "approved"
                            ? "Approved"
                            : listing.status === "rejected"
                            ? "Rejected"
                            : "Pending"}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                        <p className="flex items-center gap-2">
                          <FiUser className="shrink-0 text-[#F5C400]" />
                          <span>Owner: {listing.owner}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <FiMapPin className="shrink-0 text-[#F5C400]" />
                          <span>Location: {listing.address}</span>
                        </p>
                        <p>
                          Rent: Rs. {Number(listing.rent).toLocaleString()} /{" "}
                          {listing.rentPeriod || "Monthly"}
                        </p>
                        <p>
                          Gender Preference:{" "}
                          {formatGenderPreference(listing.genderPreference)}
                        </p>
                        {listing.submittedAt && (
                          <p className="flex items-center gap-2">
                            <FiCalendar className="shrink-0 text-[#F5C400]" />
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
                        <p className="mt-3 text-sm text-white/90">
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
                              className="h-14 w-20 border border-white/30 object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* VERIFICATION CHECKLIST */}
                  <div className="mt-6 border-t border-white/30 pt-6">
                    <h4 className="mb-5 text-xl font-bold text-[#F5D080]">
                      Verification Criteria
                    </h4>

                    <div className="grid gap-4 lg:grid-cols-2">
                      {listingVerificationCriteria.map((criterion) => (
                        <label
                          key={criterion.id}
                          className="flex items-center gap-3 bg-[#0A4682]/40 p-3"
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
                            className="h-5 w-5 accent-[#F5C400]"
                          />
                          <span>{criterion.label}</span>
                        </label>
                      ))}
                    </div>

                    {/* PROGRESS BAR */}
                    <p className="mb-2 mt-5 text-sm">
                      {completed} of {listingVerificationCriteria.length} criteria completed
                    </p>

                    <div className="h-2 overflow-hidden rounded-full bg-[#0A4682]">
                      <div
                        className="h-full bg-[#F5C400] transition-all"
                        style={{
                          width: `${(completed / listingVerificationCriteria.length) * 100}%`,
                        }}
                      />
                    </div>

                    {/* ADMIN REMARKS */}
                    <label className="mt-6 block font-semibold">
                      Admin Remarks {pending ? "(required for rejection)" : ""}
                      <textarea
                        value={record.remarks || ""}
                        disabled={!pending || busy}
                        onChange={(e) =>
                          updateRecord(listing.id, { remarks: e.target.value })
                        }
                        placeholder="Enter verification remarks or rejection reason..."
                        rows={2}
                        className="mt-2 w-full rounded-md bg-white p-3 font-normal text-gray-800 outline-none"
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
                            className="flex items-center gap-2 rounded-md bg-[#F5B800] px-6 py-3 font-bold text-[#0A4682] hover:bg-[#FFD34D] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <FiCheckCircle />
                            {busy ? "Saving..." : "Approve Listing"}
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusChange(listing, "rejected")}
                            className="flex items-center gap-2 rounded-md bg-[#D9D9D9] px-6 py-3 font-semibold text-red-700 hover:bg-white disabled:opacity-40"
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
                          className="rounded-md bg-[#8CBBEB] px-6 py-3 font-semibold text-[#0A4682] hover:bg-[#B5D8F5] disabled:opacity-40"
                        >
                          {busy ? "Saving..." : "Reopen Verification"}
                        </button>
                      )}
                    </div>

                    {pending && !allChecked && (
                      <p className="mt-3 text-sm text-white/80">
                        Complete all verification criteria before approving this listing.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}

          {/* ====================================
              EMPTY STATE
          ==================================== */}
          {!loading && visibleListings.length === 0 && (
            <div className="flex flex-col items-center gap-3 bg-[#3C85C5] px-6 py-12 text-center">
              <FiHome className="text-4xl text-[#E5B95C]" />
              <p className="text-lg font-semibold">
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
