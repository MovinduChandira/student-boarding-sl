import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiCreditCard,
  FiCheckCircle,
  FiSearch,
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

  return (
    <DashboardLayout role="admin">
      <div className="mb-5">
        <h1 className="text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
          Owner Verification
        </h1>
      </div>

      {isTesting && (
        <div className="glass-subtle mb-4 rounded-xl p-3.5">
          <p className="text-xs font-bold text-[#4C75B5]">Frontend Demonstration</p>
          <p className="mt-0.5 text-xs text-[#5B7A9F]">
            These are sample owner records. Verification changes are saved only in
            this browser and do not update the database.
          </p>
        </div>
      )}

      {/* STATUS SUMMARY */}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {tabs.map((tab) => {
          const count = ownerList.filter(
            (owner) => (records[owner.id]?.status || owner.status || "Pending") === tab
          ).length;
          const active = activeTab === tab;

          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setActiveTab(tab);
                setMessage("");
              }}
              className={`rounded-2xl p-4 text-left transition-all ${active
                  ? "pastel-blue-surface border-0 text-white shadow-sm"
                  : "glass-card text-[#1E3A5F] hover:border-[#8AB0E6]"
                }`}
            >
              <p className={`text-xs font-bold ${active ? "text-white/90" : "text-[#5B7A9F]"}`}>
                {tab === "Rejected" ? "Not Verified" : tab} Owners
              </p>
              <p className={`mt-1 text-2xl font-extrabold ${active ? "text-white" : "text-[#5B86C9]"}`}>
                {count}
              </p>
            </button>
          );
        })}
      </div>

      {/* SEARCH BAR */}
      <label className="glass-panel mb-5 flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-[#1E3A5F]">
        <FiSearch size={16} className="text-[#5B86C9]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by owner name, NIC, or ID..."
          className="w-full bg-transparent text-sm text-[#1E3A5F] outline-none placeholder:text-[#7E99B8]"
        />
      </label>

      {message && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#CFE0F5] bg-[#EAF3FC] p-3 text-xs font-semibold text-[#1E3A5F]"
        >
          {message}
        </div>
      )}

      <h2 className="mb-4 text-lg font-bold text-[#1E3A5F]">
        {activeTab === "Rejected" ? "Not Verified" : activeTab} Owners ({visibleOwners.length})
      </h2>

      {/* OWNER LIST */}
      <div className="space-y-4">
        {loading && (
          <div className="glass-panel rounded-2xl p-6 text-center text-sm text-[#5B7A9F]">
            Loading owner verification requests...
          </div>
        )}

        {!loading && visibleOwners.length === 0 && (
          <div className="glass-panel rounded-2xl p-6 text-center text-sm text-[#5B7A9F]">
            No {activeTab.toLowerCase()} owners found.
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

            return (
              <article
                key={owner.id}
                className="glass-panel rounded-2xl p-4 md:p-5"
              >
                {/* OWNER INFORMATION */}
                <div className="flex flex-wrap items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#5B86C9] shadow-xs ring-4 ring-[#DCE8F8]">
                    <FiUser size={20} className="text-white" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-[#1E3A5F]">{owner.name}</h3>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#5B86C9]">
                      Owner ID: #{owner.id}
                    </p>

                    <div className="mt-3 grid gap-1.5 text-xs text-[#4B6B94] sm:grid-cols-2">
                      <p className="flex items-center gap-1.5">
                        <FiMail className="text-[#5B86C9]" />
                        {owner.email}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <FiPhone className="text-[#5B86C9]" />
                        {owner.phone}
                      </p>
                      {owner.nic && (
                        <p className="flex items-center gap-1.5">
                          <FiCreditCard className="text-[#5B86C9]" />
                          NIC: {owner.nic}
                        </p>
                      )}
                      <p className="flex items-center gap-1.5">
                        <FiMapPin className="text-[#5B86C9]" />
                        {owner.location}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold ${record.status === "Verified"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : record.status === "Rejected"
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : "border-[#CFE0F5] bg-[#EAF3FC] text-[#4C75B5]"
                      }`}
                  >
                    {record.status === "Rejected" ? "Not Verified" : record.status}
                  </span>
                </div>

                {/* VERIFICATION CHECKLIST */}
                <div className="mt-4 border-t border-[#DCE8F8] pt-4">
                  <h4 className="mb-3 text-[11px] font-extrabold uppercase tracking-wider text-[#5B86C9]">
                    Verification Criteria
                  </h4>

                  <div className="grid gap-2.5 lg:grid-cols-2">
                    {verificationCriteria.map((criterion) => (
                      <label
                        key={criterion.id}
                        className="glass-subtle flex cursor-pointer items-center gap-2.5 rounded-xl p-2.5 text-xs font-medium text-[#1E3A5F] transition hover:border-[#8AB0E6]"
                      >
                        <input
                          type="checkbox"
                          checked={!!record.checks?.[criterion.id]}
                          disabled={!pending || busy}
                          onChange={(e) =>
                            updateCheckbox(owner.id, criterion.id, e.target.checked)
                          }
                          className="h-3.5 w-3.5 rounded accent-[#5B86C9]"
                        />
                        <span>{criterion.label}</span>
                      </label>
                    ))}
                  </div>

                  {/* PROGRESS BAR */}
                  <p className="mb-1.5 mt-4 text-[11px] font-bold text-[#4C75B5]">
                    {completed} of {verificationCriteria.length} criteria completed
                  </p>

                  <div className="h-1.5 overflow-hidden rounded-full bg-[#DCE8F8]">
                    <div
                      className="h-full rounded-full bg-[#5B86C9] transition-all"
                      style={{
                        width: `${(completed / verificationCriteria.length) * 100}%`,
                      }}
                    />
                  </div>

                  {/* ADMIN REMARKS */}
                  <label className="mt-4 block text-xs font-bold text-[#4B6B94]">
                    Admin Remarks
                    <textarea
                      value={record.remarks || ""}
                      disabled={!pending || busy}
                      onChange={(e) =>
                        updateRecord(owner.id, { remarks: e.target.value })
                      }
                      placeholder="Enter verification remarks..."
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
                          onClick={() => changeStatus(owner.id, "Verified")}
                          className="flex items-center gap-1.5 rounded-xl bg-[#5B86C9] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#4C75B5] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <FiCheckCircle />
                          {busy ? "Saving..." : "Verify Owner"}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => changeStatus(owner.id, "Rejected")}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-40"
                        >
                          Not Verified
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => changeStatus(owner.id, "Pending")}
                        className="glass-subtle rounded-xl px-4 py-2 text-xs font-bold text-[#4C75B5] transition hover:bg-[#EAF3FC] disabled:opacity-40"
                      >
                        {busy ? "Saving..." : "Reopen Verification"}
                      </button>
                    )}
                  </div>

                  {pending && !allChecked && (
                    <p className="mt-2.5 text-[11px] text-[#6E8AB0]">
                      Complete all verification criteria before approving this owner.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
      </div>

      {isTesting && (
        <p className="mt-6 text-[11px] text-[#7E99B8]">
          Frontend demonstration using sample owner records.
        </p>
      )}
    </DashboardLayout>
  );
}
