import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiCreditCard,
  FiCheckCircle,
  FiShield,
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
      <div className="mb-8">
        <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
          Identity &amp; Trust
        </p>
        <h1 className="mt-1 flex items-center gap-3 text-3xl font-extrabold text-slate-900 md:text-4xl">
          <FiShield className="text-blue-600" />
          Owner{" "}
          <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
            Verification
          </span>
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          Review boarding owners and complete the verification requirements.
        </p>
      </div>

      {isTesting && (
        <div className="glass-subtle mb-6 rounded-2xl p-4">
          <p className="font-bold text-blue-700">Frontend Demonstration</p>
          <p className="mt-1 text-sm text-slate-600">
            These are sample owner records. Verification changes are saved only in
            this browser and do not update the database.
          </p>
        </div>
      )}

      {/* STATUS SUMMARY */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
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
              className={`rounded-2xl p-5 text-left transition-all ${
                active
                  ? "glass-blue border-0 text-white shadow-lg"
                  : "glass-card text-slate-900 hover:border-blue-300"
              }`}
            >
              <p className={`text-sm font-bold ${active ? "text-sky-200" : "text-slate-600"}`}>
                {tab === "Rejected" ? "Not Verified" : tab} Owners
              </p>
              <p className={`mt-2 text-3xl font-extrabold ${active ? "text-white" : "text-blue-600"}`}>
                {count}
              </p>
            </button>
          );
        })}
      </div>

      {/* SEARCH BAR */}
      <label className="glass-panel mb-6 flex items-center gap-3 rounded-2xl px-4 py-3 text-slate-900">
        <FiSearch size={20} className="text-blue-600" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by owner name, NIC, or ID..."
          className="w-full bg-transparent text-slate-900 outline-none placeholder:text-slate-400"
        />
      </label>

      {message && (
        <div
          role="status"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm font-semibold text-blue-800"
        >
          {message}
        </div>
      )}

      <h2 className="mb-5 text-2xl font-bold text-slate-800">
        {activeTab === "Rejected" ? "Not Verified" : activeTab} Owners ({visibleOwners.length})
      </h2>

      {/* OWNER LIST */}
      <div className="space-y-6">
        {loading && (
          <div className="glass-panel rounded-3xl p-8 text-center text-slate-600">
            Loading owner verification requests...
          </div>
        )}

        {!loading && visibleOwners.length === 0 && (
          <div className="glass-panel rounded-3xl p-8 text-center text-slate-600">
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
                className="glass-panel rounded-3xl p-5 md:p-7"
              >
                {/* OWNER INFORMATION */}
                <div className="flex flex-wrap items-start gap-5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 shadow-md shadow-blue-500/20 ring-4 ring-blue-100">
                    <FiUser size={30} className="text-white" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-2xl font-bold text-slate-900">{owner.name}</h3>
                    <p className="mt-1 text-xs font-semibold text-blue-600">
                      Owner ID: #{owner.id}
                    </p>

                    <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                      <p className="flex items-center gap-2">
                        <FiMail className="text-blue-600" />
                        {owner.email}
                      </p>
                      <p className="flex items-center gap-2">
                        <FiPhone className="text-blue-600" />
                        {owner.phone}
                      </p>
                      {owner.nic && (
                        <p className="flex items-center gap-2">
                          <FiCreditCard className="text-blue-600" />
                          NIC: {owner.nic}
                        </p>
                      )}
                      <p className="flex items-center gap-2">
                        <FiMapPin className="text-blue-600" />
                        {owner.location}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-4 py-1.5 text-xs font-bold ${
                      record.status === "Verified"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : record.status === "Rejected"
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-blue-200 bg-blue-50 text-blue-700"
                    }`}
                  >
                    {record.status === "Rejected" ? "Not Verified" : record.status}
                  </span>
                </div>

                {/* VERIFICATION CHECKLIST */}
                <div className="mt-6 border-t border-blue-100 pt-6">
                  <h4 className="mb-4 text-xs font-extrabold uppercase tracking-wider text-blue-600">
                    Verification Criteria
                  </h4>

                  <div className="grid gap-3 lg:grid-cols-2">
                    {verificationCriteria.map((criterion) => (
                      <label
                        key={criterion.id}
                        className="glass-subtle flex cursor-pointer items-center gap-3 rounded-xl p-3.5 text-sm font-medium text-slate-800 transition hover:border-blue-300"
                      >
                        <input
                          type="checkbox"
                          checked={!!record.checks?.[criterion.id]}
                          disabled={!pending || busy}
                          onChange={(e) =>
                            updateCheckbox(owner.id, criterion.id, e.target.checked)
                          }
                          className="h-4 w-4 rounded accent-blue-600"
                        />
                        <span>{criterion.label}</span>
                      </label>
                    ))}
                  </div>

                  {/* PROGRESS BAR */}
                  <p className="mb-2 mt-5 text-xs font-bold text-blue-700">
                    {completed} of {verificationCriteria.length} criteria completed
                  </p>

                  <div className="h-2 overflow-hidden rounded-full bg-blue-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all"
                      style={{
                        width: `${(completed / verificationCriteria.length) * 100}%`,
                      }}
                    />
                  </div>

                  {/* ADMIN REMARKS */}
                  <label className="mt-6 block text-sm font-bold text-slate-700">
                    Admin Remarks
                    <textarea
                      value={record.remarks || ""}
                      disabled={!pending || busy}
                      onChange={(e) =>
                        updateRecord(owner.id, { remarks: e.target.value })
                      }
                      placeholder="Enter verification remarks..."
                      rows={3}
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
                          onClick={() => changeStatus(owner.id, "Verified")}
                          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <FiCheckCircle />
                          {busy ? "Saving..." : "Verify Owner"}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => changeStatus(owner.id, "Rejected")}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-6 py-3 text-sm font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-40"
                        >
                          Not Verified
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => changeStatus(owner.id, "Pending")}
                        className="glass-subtle rounded-xl px-6 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-40"
                      >
                        {busy ? "Saving..." : "Reopen Verification"}
                      </button>
                    )}
                  </div>

                  {pending && !allChecked && (
                    <p className="mt-3 text-xs text-slate-500">
                      Complete all verification criteria before approving this owner.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
      </div>

      {isTesting && (
        <p className="mt-8 text-xs text-slate-400">
          Frontend demonstration using sample owner records.
        </p>
      )}
    </DashboardLayout>
  );
}
