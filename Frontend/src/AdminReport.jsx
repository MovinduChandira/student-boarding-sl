import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiArrowLeft, FiPrinter, FiDownload } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { adminDashboardApi } from "./api.js";

/* ------------------------------------------------------------------
   Generate Platform Report. Read-only.
   - Uses the SAME adminDashboardApi.get() call the dashboard already uses
     (no new endpoint, nothing is written to the server).
   - Every number comes from that data. Nothing is invented.
   - "Save as PDF" uses the browser print dialog; "Download CSV" builds a
     file in the browser.
   Routes: /admin-report (guarded admin) and /test-admin-report.
------------------------------------------------------------------- */

const DEMO_DASHBOARD = {
  stats: {
    totalUsers: 7, students: 3, owners: 4, suspendedUsers: 0,
    activeListings: 3, totalListings: 4, pendingListings: 1, pendingOwners: 2,
  },
  userGrowth: [
    { month: "Jan", newUsers: 0, totalUsers: 1, students: 0, owners: 0 },
    { month: "Feb", newUsers: 1, totalUsers: 2, students: 1, owners: 0 },
    { month: "Mar", newUsers: 0, totalUsers: 2, students: 0, owners: 0 },
    { month: "Apr", newUsers: 1, totalUsers: 3, students: 0, owners: 1 },
    { month: "May", newUsers: 0, totalUsers: 3, students: 0, owners: 0 },
    { month: "Jun", newUsers: 1, totalUsers: 4, students: 1, owners: 0 },
    { month: "Jul", newUsers: 0, totalUsers: 4, students: 0, owners: 0 },
    { month: "Aug", newUsers: 0, totalUsers: 4, students: 0, owners: 0 },
    { month: "Sep", newUsers: 1, totalUsers: 5, students: 0, owners: 1 },
    { month: "Oct", newUsers: 1, totalUsers: 6, students: 1, owners: 0 },
    { month: "Nov", newUsers: 0, totalUsers: 6, students: 0, owners: 0 },
    { month: "Dec", newUsers: 1, totalUsers: 7, students: 0, owners: 1 },
  ],
  recentPendingListings: [
    { id: 101, title: "Modern Room near USJ", owner: "Ruwan Silva", address: "Nugegoda", rent: 15000, submittedAt: "2026-12-01" },
  ],
  recentPendingOwners: [
    { id: 1, name: "Sunil Kumara", nic: "197945612389", location: "Maharagama", submittedAt: "2026-12-01" },
  ],
};

const REPORT_TYPES = [
  "Platform Overview & User Growth",
  "Listing Approvals Summary",
  "Owner Verification Audit",
  "User Management & Accounts",
];
const PERIODS = [
  { id: 6, label: "Last 6 months" },
  { id: 12, label: "Last 12 months" },
];

const n = (v) => Number(v || 0);
const fmt = (v) => n(v).toLocaleString();
const pct = (a, b) => (n(b) > 0 ? `${Math.round((n(a) / n(b)) * 100)}%` : "0%");

function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function buildReport(type, dash, months) {
  const s = dash?.stats || {};
  const growth = (Array.isArray(dash?.userGrowth) ? dash.userGrowth : []).slice(-months);
  const first = growth[0];
  const last = growth[growth.length - 1];
  const growthPct =
    first && last && n(first.totalUsers) > 0
      ? `${Math.round(((n(last.totalUsers) - n(first.totalUsers)) / n(first.totalUsers)) * 100)}%`
      : "n/a";
  const signups = growth.reduce((sum, g) => sum + n(g.newUsers), 0);

  const growthTable = {
    head: ["Month", "New Users", "Total Users", "Students", "Owners"],
    rows: growth.map((g) => [g.month, fmt(g.newUsers), fmt(g.totalUsers), fmt(g.students), fmt(g.owners)]),
  };

  if (type === "Listing Approvals Summary") {
    return {
      cards: [
        { label: "Total Listings", value: fmt(s.totalListings), sub: "All listings on the platform" },
        { label: "Verified (Active)", value: fmt(s.activeListings), sub: `${pct(s.activeListings, s.totalListings)} of all listings`, tone: "good" },
        { label: "Pending Review", value: fmt(s.pendingListings), sub: "Waiting for admin approval", tone: "warn" },
        { label: "Not Active", value: fmt(n(s.totalListings) - n(s.activeListings)), sub: "Pending, rejected or inactive" },
      ],
      table: {
        title: "Pending listings awaiting approval",
        head: ["Listing", "Owner", "Location", "Rent (Rs.)", "Submitted"],
        rows: (dash?.recentPendingListings || []).map((l) => [l.title, l.owner, l.address, fmt(l.rent), formatDate(l.submittedAt)]),
        empty: "No pending listing approvals.",
      },
    };
  }
  if (type === "Owner Verification Audit") {
    return {
      cards: [
        { label: "Total Owners", value: fmt(s.owners), sub: "Registered boarding owners" },
        { label: "Pending Verification", value: fmt(s.pendingOwners), sub: "NIC and document checks", tone: "warn" },
        { label: "Not Pending", value: fmt(n(s.owners) - n(s.pendingOwners)), sub: "Already reviewed", tone: "good" },
        { label: "Pending Share", value: pct(s.pendingOwners, s.owners), sub: "Of all owners" },
      ],
      table: {
        title: "Owners awaiting verification",
        head: ["Owner", "NIC", "Area", "Submitted"],
        rows: (dash?.recentPendingOwners || []).map((o) => [o.name, o.nic, o.location, formatDate(o.submittedAt)]),
        empty: "No pending owner verifications.",
      },
    };
  }
  if (type === "User Management & Accounts") {
    return {
      cards: [
        { label: "All Accounts", value: fmt(s.totalUsers), sub: `${fmt(s.students)} students • ${fmt(s.owners)} owners` },
        { label: "Active Accounts", value: fmt(n(s.totalUsers) - n(s.suspendedUsers)), sub: `${pct(n(s.totalUsers) - n(s.suspendedUsers), s.totalUsers)} of accounts`, tone: "good" },
        { label: "Suspended", value: fmt(s.suspendedUsers), sub: "Policy or strike threshold", tone: n(s.suspendedUsers) > 0 ? "bad" : undefined },
        { label: "New Signups", value: fmt(signups), sub: `In the selected period` },
      ],
      table: { title: "Account growth by month", ...growthTable, empty: "No growth data." },
    };
  }
  return {
    cards: [
      { label: "Total Users", value: fmt(s.totalUsers), sub: `${fmt(s.students)} students • ${fmt(s.owners)} owners`, tone: "good" },
      { label: "Verified Listings", value: `${fmt(s.activeListings)} / ${fmt(s.totalListings)}`, sub: `${fmt(s.pendingListings)} pending` },
      { label: "Pending Owner Checks", value: fmt(s.pendingOwners), sub: "NIC and document reviews", tone: "warn" },
      { label: "User Growth", value: growthPct, sub: `${fmt(signups)} signups in period`, tone: "good" },
    ],
    table: { title: "User growth by month", ...growthTable, empty: "No growth data." },
  };
}

const tones = { good: "text-[#15803D]", warn: "text-[#B45309]", bad: "text-[#BA1A1A]" };
const selectCls =
  "rounded-lg border border-[#C4C6CF] bg-white px-3 py-2 text-sm text-[#191C1E] outline-none focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]";

export default function AdminReport() {
  const location = useLocation();
  const isTesting = import.meta.env.DEV && location.pathname.startsWith("/test-");
  const backPath = isTesting ? "/test-admin-dashboard" : "/admin-dashboard";

  const [dashboard, setDashboard] = useState(() => (isTesting ? DEMO_DASHBOARD : null));
  const [loading, setLoading] = useState(!isTesting);
  const [error, setError] = useState("");
  const [type, setType] = useState(REPORT_TYPES[0]);
  const [months, setMonths] = useState(6);

  useEffect(() => {
    if (isTesting) return;
    let mounted = true;
    setLoading(true);
    setError("");
    adminDashboardApi
      .get()
      .then((data) => mounted && setDashboard(data))
      .catch((err) => mounted && setError(err.message || "Unable to load report data."))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [isTesting]);

  const report = useMemo(() => buildReport(type, dashboard, months), [type, dashboard, months]);
  const periodLabel = PERIODS.find((p) => p.id === months)?.label;
  const generated = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  function downloadCsv() {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      [type],
      [`Period: ${periodLabel}`, `Generated: ${generated}`],
      [],
      ["Metric", "Value", "Note"],
      ...report.cards.map((c) => [c.label, c.value, c.sub]),
      [],
      [report.table.title],
      report.table.head,
      ...report.table.rows,
    ];
    const csv = lines.map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `boarding-lk-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardLayout role="admin">
      {/* Print only the report itself, whatever the page layout is */}
      <style>{`@media print {
        body * { visibility: hidden !important; }
        #report-print, #report-print * { visibility: visible !important; }
        #report-print { position: absolute; left: 0; top: 0; width: 100%; border: 0 !important; box-shadow: none !important; }
        .no-print { display: none !important; }
      }`}</style>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 text-[#191C1E]">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#C4C6CF]/60 pb-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold">Generate Platform Report</h1>
            <p className="text-sm text-[#43474E]">
              Choose what to include, then save it as a PDF or download it as a spreadsheet
            </p>
          </div>
          <Link
            to={backPath}
            className="inline-flex shrink-0 items-center gap-2 rounded-[10px] border border-[#C4C6CF] bg-white px-4 py-2 text-sm font-semibold hover:bg-[#F2F4F7]"
          >
            <FiArrowLeft aria-hidden="true" />
            Back to Overview
          </Link>
        </div>

        {isTesting && (
          <p className="no-print inline-block self-start rounded bg-[#ECEEF1] px-3 py-1.5 text-xs font-semibold text-[#43474E]">
            Showing sample metrics for frontend testing.
          </p>
        )}
        {error && (
          <p role="alert" className="no-print rounded border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
            {error}
          </p>
        )}

        {/* Configuration */}
        <section className="no-print flex flex-col gap-4 rounded-lg border border-[#C4C6CF]/60 bg-white p-5 shadow-sm">
          <h2 className="border-b border-[#C4C6CF]/40 pb-3 text-lg font-bold text-[#00152F]">Report Configuration</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold">Report Type</span>
              <select value={type} onChange={(e) => setType(e.target.value)} className={selectCls}>
                {REPORT_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold">Reporting Period (monthly tables)</span>
              <select value={months} onChange={(e) => setMonths(Number(e.target.value))} className={selectCls}>
                {PERIODS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
          </div>
          <p className="text-xs text-[#43474E]">
            Totals are the platform's current figures. The period only changes the monthly growth table and growth percentage.
          </p>
        </section>

        {/* Preview */}
        <section id="report-print" className="overflow-hidden rounded-lg border border-[#C4C6CF]/60 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-[#C4C6CF]/60 bg-[#F2F4F7] px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold text-[#43474E]">Report Preview</p>
              <h2 className="text-xl font-bold text-[#00152F]">{type}</h2>
              <p className="text-sm text-[#43474E]">
                Period: {periodLabel} • Generated {generated} • Prepared by Admin
              </p>
            </div>
            <div className="no-print flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                disabled={loading || !dashboard}
                className="inline-flex items-center gap-2 rounded-[10px] bg-[#00152F] px-4 py-2 text-sm font-bold text-white hover:bg-[#0F2A4A] disabled:opacity-50"
              >
                <FiPrinter aria-hidden="true" />
                Save as PDF
              </button>
              <button
                type="button"
                onClick={downloadCsv}
                disabled={loading || !dashboard}
                className="inline-flex items-center gap-2 rounded-[10px] bg-[#FDBF35] px-4 py-2 text-sm font-bold text-[#412D00] hover:bg-[#F7D878] disabled:opacity-50"
              >
                <FiDownload aria-hidden="true" />
                Download CSV
              </button>
            </div>
          </div>

          {loading ? (
            <p className="p-5 text-sm text-[#43474E]">Loading report data...</p>
          ) : !dashboard ? (
            <p className="p-5 text-sm text-[#43474E]">No data available for this report.</p>
          ) : (
            <div className="flex flex-col gap-5 p-5">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {report.cards.map((c) => (
                  <div key={c.label} className="rounded border border-[#C4C6CF]/60 bg-[#F7F9FC] p-4">
                    <p className="text-xs font-semibold text-[#43474E]">{c.label}</p>
                    <p className={`text-2xl font-bold tabular-nums ${tones[c.tone] || "text-[#00152F]"}`}>{c.value}</p>
                    <p className="text-xs tabular-nums text-[#43474E]">{c.sub}</p>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="mb-2 text-sm font-bold">{report.table.title}</h3>
                {report.table.rows.length === 0 ? (
                  <p className="rounded border border-[#C4C6CF]/60 p-4 text-sm text-[#43474E]">{report.table.empty}</p>
                ) : (
                  <div className="overflow-x-auto rounded border border-[#C4C6CF]/60">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-[#C4C6CF]/60 bg-[#F2F4F7] text-xs font-semibold text-[#43474E]">
                          {report.table.head.map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#C4C6CF]/40 text-sm text-[#43474E]">
                        {report.table.rows.map((row, i) => (
                          <tr key={i}>
                            {row.map((cell, j) => (
                              <td key={j} className={`px-4 py-3 tabular-nums ${j === 0 ? "font-semibold text-[#191C1E]" : ""}`}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}