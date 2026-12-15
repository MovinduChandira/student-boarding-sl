import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import {
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiCreditCard,
  FiCheckCircle,
  FiXCircle,
  FiSearch,
  FiArrowLeft,
  FiShield,
} from "react-icons/fi";

import DashboardLayout from "./DashboardLayout.jsx";
import { ownerVerificationApi } from "./api.js";

import {
  owners as demoOwners,
  verificationCriteria,
} from "./ownersData.js";

import {
  getOwnerVerification,
  saveOwnerVerification,
} from "./ownerVerificationStorage.js";

const statusBadge = {
  Verified: { label: "Verified", cls: "bg-[#DCFCE7] text-[#14532D]" },
  Rejected: { label: "Not Verified", cls: "bg-[#FFDAD6] text-[#93000A]" },
  Pending: { label: "Pending", cls: "bg-[#FEF3C7] text-[#78350F]" },
};

export default function OwnerVerification() {
  const location = useLocation();

  const isTesting =
    location.pathname === "/test-owner-verification";

  const [ownerList, setOwnerList] = useState(() =>
    isTesting ? demoOwners : []
  );

  const [records, setRecords] = useState(() =>
    isTesting
      ? Object.fromEntries(
        demoOwners.map((owner) => [
          owner.id,
          getOwnerVerification(owner.id),
        ])
      )
      : {}
  );

  const [loading, setLoading] = useState(!isTesting);
  const [savingId, setSavingId] = useState(null);
  const [activeTab, setActiveTab] = useState("Pending");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");

  const tabs = ["Pending", "Verified", "Rejected"];

  useEffect(() => {
    if (isTesting) return;

    let mounted = true;
    setLoading(true);

    ownerVerificationApi
      .getAll()
      .then((data) => {
        if (!mounted || !Array.isArray(data)) return;
        setOwnerList(data);
        setRecords(
          Object.fromEntries(
            data.map((owner) => [
              owner.id,
              {
                status: owner.status || "Pending",
                checks: owner.checks || {},
                remarks: owner.remarks || "",
              },
            ])
          )
        );
      })
      .catch((err) => {
        if (mounted) {
          setMessage(err.message || "Failed to load owner verification requests.");
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [isTesting]);

  function updateRecord(ownerId, changes) {
    setRecords((previous) => ({
      ...previous,
      [ownerId]: {
        ...previous[ownerId],
        ...changes,
      },
    }));
  }

  function updateCheckbox(ownerId, criterionId, checked) {
    setRecords((previous) => ({
      ...previous,
      [ownerId]: {
        ...previous[ownerId],
        checks: {
          ...(previous[ownerId]?.checks || {}),
          [criterionId]: checked,
        },
      },
    }));
  }

  async function changeStatus(ownerId, status) {
    const record = records[ownerId] || { status: "Pending", checks: {}, remarks: "" };

    const allChecked = verificationCriteria.every(
      (criterion) => record.checks?.[criterion.id] === true
    );

    if (status === "Verified" && !allChecked) {
      setMessage("Complete all verification criteria first.");
      return;
    }

    const updated = {
      ...record,
      status,
      ...(status === "Pending" ? { checks: {}, remarks: "" } : {}),
    };

    if (isTesting) {
      const saved = saveOwnerVerification(ownerId, updated);
      if (!saved) {
        setMessage("Unable to save the demo verification record.");
        return;
      }

      setRecords((previous) => ({
        ...previous,
        [ownerId]: updated,
      }));

      const owner = ownerList.find((item) => item.id === ownerId);
      setMessage(
        status === "Verified"
          ? `${owner.name} has been verified in demo mode.`
          : status === "Rejected"
            ? `${owner.name}'s demo verification has been rejected.`
            : `${owner.name}'s demo verification has been reopened.`
      );
      return;
    }

    setSavingId(ownerId);
    setMessage("");
    try {
      const res = await ownerVerificationApi.update(ownerId, {
        status,
        checks: updated.checks,
        remarks: updated.remarks,
      });

      const serverVerification = res.verification;
      setRecords((previous) => ({
        ...previous,
        [ownerId]: {
          status: serverVerification.status,
          checks: serverVerification.checks || {},
          remarks: serverVerification.remarks || "",
        },
      }));

      setMessage(res.message || "Verification status updated.");
    } catch (err) {
      setMessage(err.message || "Failed to update verification status.");
    } finally {
      setSavingId(null);
    }
  }

  const visibleOwners = ownerList.filter((owner) => {
    const recordStatus = records[owner.id]?.status || owner.status || "Pending";
    const matchesStatus = recordStatus === activeTab;

    const matchesSearch =
      `${owner.name || ""} ${owner.id || ""} ${owner.location || ""} ${owner.nic || ""}`
        .toLowerCase()
        .includes(query.trim().toLowerCase());

    return matchesStatus && matchesSearch;
  });

  const outlineBtn =
    "rounded-lg border border-[#C4C6CF] px-3 py-1.5 text-xs font-bold text-[#00152F] transition hover:bg-[#F2F4F7] disabled:cursor-not-allowed disabled:opacity-40";

  const pageHeader = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-lg font-bold text-[#191C1E]">Owner Verification</h1>
      </div>
      <Link
        to={isTesting ? "/test-admin-dashboard" : "/admin-dashboard"}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#C4C6CF] px-3 py-1.5 text-xs font-bold text-[#191C1E] transition hover:bg-[#F2F4F7]"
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
          <p className="mb-3 inline-block rounded bg-[#ECEEF1] px-2.5 py-1 text-xs font-semibold text-[#43474E]">
            Frontend demonstration: sample owner records. Changes are saved only in this browser and do not update the database.
          </p>
        )}

        {/* STATUS SUMMARY */}
        <div
          className="mb-3 grid gap-3 sm:grid-cols-3"
          role="tablist"
          aria-label="Owner verification status"
        >
          {tabs.map((tab) => {
            const count = ownerList.filter(
              (owner) => (records[owner.id]?.status || owner.status || "Pending") === tab
            ).length;
            const active = activeTab === tab;

            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab);
                  setMessage("");
                }}
                className={`flex flex-col gap-0.5 rounded-lg px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? "bg-[#00152F] text-white shadow-sm"
                    : "border border-[#C4C6CF]/60 bg-white text-[#191C1E] hover:bg-[#F2F4F7]"
                }`}
              >
                <span className={`text-[11px] font-semibold ${active ? "text-white/90" : "text-[#43474E]"}`}>
                  {tab === "Rejected" ? "Not Verified" : tab} Owners
                </span>
                <span
                  className={`text-lg font-bold tabular-nums ${active ? "text-white" : "text-[#00152F]"}`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* SEARCH BAR */}
        <label className="relative mb-3 block w-full">
          <FiSearch
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#43474E]"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by owner name, NIC, or ID..."
            aria-label="Search owners"
            className="w-full rounded-lg border border-[#C4C6CF]/60 bg-white py-2 pl-9 pr-3 text-xs text-[#191C1E] outline-none placeholder:text-[#43474E]/70 focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]"
          />
        </label>

        {message && (
          <p
            role="status"
            className="mb-3 rounded-lg border border-[#C4C6CF]/60 bg-[#F2F4F7] px-3.5 py-2 text-xs font-semibold text-[#191C1E]"
          >
            {message}
          </p>
        )}

        <h2 className="mb-3 text-base font-bold text-[#191C1E]">
          {activeTab === "Rejected" ? "Not Verified" : activeTab} Owners ({visibleOwners.length})
        </h2>

        {/* OWNER LIST */}
        <div className="space-y-3.5">
          {loading && (
            <div className="rounded-lg border border-[#C4C6CF]/60 bg-white p-4 text-center text-xs text-[#43474E]">
              Loading owner verification requests...
            </div>
          )}

          {!loading && visibleOwners.length === 0 && (
            <div className="flex flex-col items-center gap-1.5 rounded-lg border border-[#C4C6CF]/60 bg-white px-5 py-7 text-center">
              <FiShield className="text-2xl text-[#43474E]" />
              <p className="text-sm font-bold text-[#191C1E]">
                No {(activeTab === "Rejected" ? "not verified" : activeTab.toLowerCase())} owners found
              </p>
              <p className="text-xs text-[#43474E]">
                Switch status cards or clear your search to view other records.
              </p>
            </div>
          )}

          {!loading &&
            visibleOwners.map((owner) => {
              const record = records[owner.id] || {
                status: owner.status || "Pending",
                checks: owner.checks || {},
                remarks: owner.remarks || "",
              };

              const completed = verificationCriteria.filter(
                (criterion) => record.checks?.[criterion.id] === true
              ).length;

              const allChecked = completed === verificationCriteria.length;
              const pending = record.status === "Pending";
              const busy = savingId === owner.id;
              const badge = statusBadge[record.status] || statusBadge.Pending;

              return (
                <article
                  key={owner.id}
                  className="rounded-lg border border-[#C4C6CF]/60 bg-white p-3.5 shadow-sm"
                >
                  {/* OWNER INFORMATION */}
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C4C6CF]/60 bg-[#0F2A4A]">
                      <FiUser size={18} className="text-[#F7D878]" aria-hidden="true" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-[#191C1E]">{owner.name}</h3>
                      <p className="text-[11px] font-semibold tabular-nums text-[#00152F]/80">
                        Owner ID: #{owner.id}
                      </p>

                      <div className="mt-2 grid gap-x-4 gap-y-1 text-xs text-[#43474E] sm:grid-cols-2">
                        <p className="flex items-center gap-1.5">
                          <FiMail className="shrink-0 text-[#00152F]" />
                          {owner.email}
                        </p>
                        <p className="flex items-center gap-1.5 tabular-nums">
                          <FiPhone className="shrink-0 text-[#00152F]" />
                          {owner.phone}
                        </p>
                        {owner.nic && (
                          <p className="flex items-center gap-1.5 tabular-nums">
                            <FiCreditCard className="shrink-0 text-[#00152F]" />
                            NIC: {owner.nic}
                          </p>
                        )}
                        <p className="flex items-center gap-1.5">
                          <FiMapPin className="shrink-0 text-[#00152F]" />
                          {owner.location}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {/* VERIFICATION CHECKLIST */}
                  <div className="mt-3 border-t border-[#C4C6CF]/40 pt-3">
                    <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#43474E]">
                      Verification Criteria
                    </h4>

                    <div className="grid gap-2 lg:grid-cols-2">
                      {verificationCriteria.map((criterion) => {
                        const checked = !!record.checks?.[criterion.id];
                        return (
                          <label
                            key={criterion.id}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-xs text-[#191C1E] transition-colors hover:bg-[#F2F4F7] ${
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
                                updateCheckbox(owner.id, criterion.id, e.target.checked)
                              }
                              className="h-3.5 w-3.5 rounded accent-[#00152F]"
                            />
                            <span>{criterion.label}</span>
                          </label>
                        );
                      })}
                    </div>

                    {/* PROGRESS BAR */}
                    <p className="mb-1 mt-3 text-[11px] font-bold tabular-nums text-[#00152F]">
                      {completed} of {verificationCriteria.length} criteria completed
                    </p>

                    <div className="h-1.5 overflow-hidden rounded-full bg-[#ECEEF1]">
                      <div
                        className="h-full rounded-full bg-[#00152F] transition-all"
                        style={{
                          width: `${(completed / verificationCriteria.length) * 100}%`,
                        }}
                      />
                    </div>

                    {/* ADMIN REMARKS */}
                    <label className="mt-3 block text-xs font-semibold text-[#191C1E]">
                      Admin Remarks
                      <textarea
                        value={record.remarks || ""}
                        disabled={!pending || busy}
                        onChange={(e) =>
                          updateRecord(owner.id, { remarks: e.target.value })
                        }
                        placeholder="Enter verification remarks..."
                        rows={2}
                        className="mt-1 w-full rounded-lg border border-[#C4C6CF] bg-white p-2 text-xs font-normal text-[#191C1E] outline-none placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F] disabled:bg-[#F2F4F7]"
                      />
                    </label>

                    {/* ACTION BUTTONS */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {pending ? (
                        <>
                          <button
                            type="button"
                            disabled={!allChecked || busy}
                            onClick={() => changeStatus(owner.id, "Verified")}
                            className="flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <FiCheckCircle />
                            {busy ? "Saving..." : "Verify Owner"}
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => changeStatus(owner.id, "Rejected")}
                            className="flex items-center gap-1.5 rounded-lg border border-[#BA1A1A] px-3 py-1.5 text-xs font-bold text-[#BA1A1A] transition hover:bg-[#FFDAD6]/40 disabled:opacity-40"
                          >
                            <FiXCircle />
                            Mark Not Verified
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => changeStatus(owner.id, "Pending")}
                          className={outlineBtn}
                        >
                          {busy ? "Saving..." : "Reopen Verification"}
                        </button>
                      )}
                    </div>

                    {pending && !allChecked && (
                      <p className="mt-2 text-[11px] text-[#43474E]">
                        Complete all verification criteria before verifying this owner.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
        </div>

        {isTesting && (
          <p className="mt-6 text-xs text-[#74777F]">
            Frontend demonstration using sample owner records.
          </p>
        )}
      </div>
    </DashboardLayout>
  );
}