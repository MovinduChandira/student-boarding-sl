import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FiCheckSquare,
  FiUsers,
  FiChevronRight,
  FiShield,
  FiFileText,
} from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { adminDashboardApi } from "./api.js";

const DEMO_DASHBOARD = {
  stats: {
    totalUsers: 7,
    students: 3,
    owners: 4,
    suspendedUsers: 0,
    activeListings: 3,
    totalListings: 4,
    pendingListings: 1,
    pendingOwners: 2,
    pendingRequests: 3,
    monthlyRevenue: 5000,
    totalRevenue: 5000,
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
    {
      id: 101,
      title: "Modern Room near USJ",
      owner: "Ruwan Silva",
      address: "Nugegoda",
      rent: 15000,
      propertyType: "Single Room",
      submittedAt: "2026-12-01",
    },
  ],
  recentPendingOwners: [
    {
      id: 1,
      name: "Sunil Kumara",
      nic: "197945612389",
      location: "Maharagama",
      submittedAt: "2026-12-01",
    },
  ],
};

function niceCeiling(maxVal) {
  if (maxVal <= 5) return 5;
  const magnitude = 10 ** Math.floor(Math.log10(maxVal));
  const step = magnitude / 2;
  return Math.ceil(maxVal / step) * step;
}

function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const card = "rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm";
const th = "px-4 py-3 text-xs font-semibold text-[#43474E]";
const td = "px-4 py-3.5 text-sm text-[#43474E]";
const reviewBtn =
  "inline-block rounded-[10px] border border-[#C4C6CF] px-3 py-1 text-xs font-bold text-[#00152F] transition hover:bg-[#F2F4F7]";

function UserGrowthChart({ data }) {
  const [mode, setMode] = useState("totalUsers");
  const series = Array.isArray(data) && data.length > 0 ? data : [];
  const rawMax = Math.max(1, ...series.map((d) => Number(d[mode] || 0)));
  const maxTick = niceCeiling(rawMax);
  const yTicks = [5, 4, 3, 2, 1, 0].map((step) => Math.round((maxTick * step) / 5));

  // Subtitle numbers worked out from the same data
  const last = series[series.length - 1];
  const base = series[series.length - 7];
  const growthPct =
    last && base && Number(base.totalUsers) > 0
      ? Math.round(((Number(last.totalUsers) - Number(base.totalUsers)) / Number(base.totalUsers)) * 100)
      : null;
  const recentSignups = series.slice(-6).reduce((sum, g) => sum + Number(g.newUsers || 0), 0);
  const subtitle =
    mode === "totalUsers"
      ? `${Number(last?.totalUsers || 0).toLocaleString()} total users (Students & Owners)${
          growthPct !== null ? ` • ${growthPct >= 0 ? "+" : ""}${growthPct}% over 6 months` : ""
        }`
      : `${recentSignups.toLocaleString()} new signups over the last 6 months`;

  const toggleBtn = (value, label) => (
    <button
      type="button"
      onClick={() => setMode(value)}
      aria-pressed={mode === value}
      className={`rounded px-3 py-1.5 text-xs font-bold transition-colors ${
        mode === value
          ? "bg-[#00152F] text-white"
          : "text-[#43474E] hover:text-[#191C1E]"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className={`${card} flex h-full flex-col justify-between p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#191C1E]">User Growth</h2>
          <p className="text-sm tabular-nums text-[#43474E]">{subtitle}</p>
        </div>

        <div
          className="inline-flex items-center gap-1.5 rounded bg-[#F2F4F7] p-1"
          role="group"
          aria-label="User growth view"
        >
          {toggleBtn("totalUsers", "Total Users")}
          {toggleBtn("newUsers", "Monthly Signups")}
        </div>
      </div>

      <div
        className="mt-5 flex"
        role="img"
        aria-label="Bar chart of user growth over the last 12 months"
      >
        <p className="mr-2 hidden -rotate-180 text-[10px] font-bold uppercase tracking-wider text-[#74777F] [writing-mode:vertical-rl] sm:block">
          {mode === "totalUsers" ? "Cumulative Users" : "New Registrations"}
        </p>

        <div className="flex-1">
          <div className="flex h-44">
            <div className="relative w-9 shrink-0">
              {yTicks.map((t, i) => (
                <span
                  key={`${t}-${i}`}
                  className="absolute right-2 -translate-y-1/2 text-[10px] font-semibold tabular-nums text-[#43474E]"
                  style={{ top: `${i * 20}%` }}
                >
                  {t}
                </span>
              ))}
            </div>
            <div className="relative flex-1">
              {yTicks.map((t, i) => (
                <div
                  key={`line-${t}-${i}`}
                  className="absolute inset-x-0 border-t border-[#C4C6CF]/40"
                  style={{ top: `${i * 20}%` }}
                />
              ))}
              <div className="absolute inset-0 flex items-end gap-1 px-1 sm:gap-1.5">
                {series.map((g, idx) => {
                  const val = Number(g[mode] || 0);
                  const heightPct = maxTick > 0 ? Math.max(val > 0 ? 4 : 0, (val / maxTick) * 100) : 0;
                  const isLast = idx === series.length - 1;
                  return (
                    <div
                      key={g.monthKey || g.month}
                      className="flex h-full flex-1 items-end justify-center"
                    >
                      <div
                        className={`w-full max-w-[18px] rounded-t transition-all ${
                          isLast ? "bg-[#FDBF35]" : "bg-[#00152F]"
                        }`}
                        style={{ height: `${heightPct}%` }}
                        title={`${g.month}: ${val} (${g.students} students, ${g.owners} owners)`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="ml-9 mt-2 flex gap-1 px-1 text-center text-[10px] font-semibold text-[#43474E] sm:gap-1.5">
            {series.map((g) => (
              <span key={`lbl-${g.monthKey || g.month}`} className="flex-1">
                {g.month}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AdminDashboard() {
  const location = useLocation();
  const isTesting =
    import.meta.env.DEV && location.pathname.startsWith("/test-");

  const [dashboard, setDashboard] = useState(() =>
    isTesting ? DEMO_DASHBOARD : null
  );
  const [loading, setLoading] = useState(!isTesting);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isTesting) return;

    let mounted = true;
    setLoading(true);
    setError("");

    adminDashboardApi
      .get()
      .then((data) => {
        if (!mounted) return;
        setDashboard(data);
      })
      .catch((err) => {
        if (mounted) {
          setError(err.message || "Unable to load dashboard metrics.");
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [isTesting]);

  const statsData = dashboard?.stats || {
    totalUsers: 0,
    students: 0,
    owners: 0,
    suspendedUsers: 0,
    activeListings: 0,
    totalListings: 0,
    pendingListings: 0,
    pendingOwners: 0,
    pendingRequests: 0,
    monthlyRevenue: 0,
    totalRevenue: 0,
  };

  const statCards = [
    { label: "Students", value: Number(statsData.students || 0).toLocaleString(), color: "text-[#00152F]" },
    { label: "Owners", value: Number(statsData.owners || 0).toLocaleString(), color: "text-[#00152F]" },
    { label: "Total Listings", value: Number(statsData.totalListings || 0).toLocaleString(), color: "text-[#00152F]" },
    { label: "Pending", value: Number(statsData.pendingListings || 0).toLocaleString(), color: "text-[#B45309]" },
    { label: "Verified", value: Number(statsData.activeListings || 0).toLocaleString(), color: "text-[#15803D]" },
  ];

  const approvalsPath = isTesting ? "/test-listing-approvals" : "/listing-approvals";
  const verificationPath = isTesting ? "/test-owner-verification" : "/owner-verification";
  const usersPath = isTesting ? "/test-users" : "/users";
  const reportPath = isTesting ? "/test-admin-report" : "/admin-report";

  const recentListings = dashboard?.recentPendingListings || [];
  const recentOwners = dashboard?.recentPendingOwners || [];

  const quickActions = [
    {
      to: approvalsPath,
      Icon: FiCheckSquare,
      tint: "bg-[#00152F]/10 text-[#00152F]",
      title: "Listing Approvals",
      text: `${statsData.pendingListings} pending · ${statsData.totalListings} total`,
    },
    {
      to: verificationPath,
      Icon: FiShield,
      tint: "bg-[#FDBF35]/40 text-[#412D00]",
      title: "Owner Verification",
      text: `${statsData.pendingOwners} pending · ${statsData.owners} registered owners`,
    },
    {
      to: usersPath,
      Icon: FiUsers,
      tint: "bg-[#00152F]/10 text-[#00152F]",
      title: "User Management",
      text: `${statsData.suspendedUsers} suspended · ${statsData.totalUsers} total accounts`,
    },
  ];

  return (
    <DashboardLayout role="admin">
      <div className="max-w-6xl">
        {/* Page header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C4C6CF]/60 pb-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#191C1E]">
              Admin Moderation &amp; Analytics
            </h1>
            <p className="text-sm text-[#43474E]">
              University of Sri Jayewardenepura District
            </p>
          </div>
          <Link
            to={reportPath}
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#00152F] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#0F2A4A]"
          >
            <FiFileText aria-hidden="true" />
            Generate Report
          </Link>
        </div>

        {isTesting && (
          <p className="mt-4 inline-block rounded bg-[#ECEEF1] px-3 py-1.5 text-xs font-semibold text-[#43474E]">
            Showing sample dashboard metrics for frontend testing.
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
          >
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-5 text-sm text-[#43474E]">Loading dashboard overview...</p>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Stats */}
            <section className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
              {statCards.map((s) => (
                <div
                  key={s.label}
                  className="flex flex-col gap-1 rounded-xl border border-[#C4C6CF]/60 bg-white p-4"
                >
                  <span className="text-xs font-semibold text-[#43474E]">{s.label}</span>
                  <span className={`text-2xl font-bold tabular-nums ${s.color}`}>{s.value}</span>
                </div>
              ))}
            </section>

            {/* Chart + quick actions */}
            <div className="grid items-stretch gap-5 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <UserGrowthChart data={dashboard?.userGrowth} />
              </div>

              <section className={`${card} flex flex-col gap-4 p-5 shadow-none lg:col-span-4`}>
                <h2 className="text-lg font-bold text-[#191C1E]">Quick Actions</h2>
                <div className="flex flex-col gap-3">
                  {quickActions.map(({ to, Icon, tint, title, text }) => (
                    <Link
                      key={title}
                      to={to}
                      className="flex items-center justify-between gap-3 rounded-[10px] border border-[#C4C6CF]/60 p-3 transition-colors hover:bg-[#F2F4F7]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded ${tint}`}>
                          <Icon size={16} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#191C1E]">{title}</p>
                          <p className="text-xs text-[#43474E]">{text}</p>
                        </div>
                      </div>
                      <FiChevronRight className="shrink-0 text-lg text-[#43474E]" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </section>
            </div>

            {/* Pending boarding approvals */}
            <section id="approvals" className={`${card} overflow-hidden`}>
              <div className="flex items-center justify-between gap-3 border-b border-[#C4C6CF]/40 p-5">
                <h2 className="text-lg font-bold text-[#191C1E]">Pending Boarding Approvals</h2>
                <Link to={approvalsPath} className="shrink-0 text-xs font-bold text-[#00152F] hover:underline">
                  View All
                </Link>
              </div>
              {recentListings.length === 0 ? (
                <p className="p-5 text-sm text-[#43474E]">No pending listing approvals.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#C4C6CF]/60 bg-[#F2F4F7]">
                        <th className={th}>Listing</th>
                        <th className={th}>Owner</th>
                        <th className={th}>Location</th>
                        <th className={th}>Rent</th>
                        <th className={`${th} text-right`}>Moderation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C4C6CF]/40">
                      {recentListings.map((item) => (
                        <tr key={item.id}>
                          <td className={`${td} font-bold text-[#191C1E]`}>{item.title}</td>
                          <td className={td}>{item.owner}</td>
                          <td className={td}>{item.address}</td>
                          <td className={`${td} font-bold tabular-nums text-[#00152F]`}>
                            Rs. {Number(item.rent || 0).toLocaleString()}
                          </td>
                          <td className={`${td} text-right`}>
                            <Link to={approvalsPath} className={reviewBtn}>Review</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Pending owner verification */}
            <section id="owner-verifications" className={`${card} overflow-hidden`}>
              <div className="flex items-center justify-between gap-3 border-b border-[#C4C6CF]/40 p-5">
                <h2 className="text-lg font-bold text-[#191C1E]">Pending Owner Verification</h2>
                <Link to={verificationPath} className="shrink-0 text-xs font-bold text-[#00152F] hover:underline">
                  View All
                </Link>
              </div>
              {recentOwners.length === 0 ? (
                <p className="p-5 text-sm text-[#43474E]">No pending owner verifications.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#C4C6CF]/60 bg-[#F2F4F7]">
                        <th className={th}>Owner</th>
                        <th className={th}>NIC</th>
                        <th className={th}>Area</th>
                        <th className={th}>Submitted</th>
                        <th className={`${th} text-right`}>Verification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C4C6CF]/40">
                      {recentOwners.map((owner) => (
                        <tr key={owner.id}>
                          <td className={`${td} font-bold text-[#191C1E]`}>{owner.name}</td>
                          <td className={`${td} tabular-nums`}>{owner.nic}</td>
                          <td className={td}>{owner.location}</td>
                          <td className={td}>{formatDate(owner.submittedAt)}</td>
                          <td className={`${td} text-right`}>
                            <Link to={verificationPath} className={reviewBtn}>Review</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}