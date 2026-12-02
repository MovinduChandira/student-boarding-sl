import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FiCheckSquare,
  FiUsers,
  FiArrowRight,
  FiShield,
} from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import StatCard from "./StatCard.jsx";
import { adminDashboardApi } from "./api.js";

const BAR_COLORS = [
  ["#6366F1", "#4338CA"],
  ["#818CF8", "#4F46E5"],
  ["#60A5FA", "#2563EB"],
  ["#3B82F6", "#1D4ED8"],
  ["#38BDF8", "#0284C7"],
  ["#0EA5E9", "#0369A1"],
  ["#22D3EE", "#0891B2"],
  ["#06B6D4", "#0E7490"],
  ["#2DD4BF", "#0D9488"],
  ["#38BDF8", "#2563EB"],
  ["#60A5FA", "#0284C7"],
  ["#22D3EE", "#2563EB"],
];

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

function UserGrowthChart({ data }) {
  const [mode, setMode] = useState("totalUsers");
  const series = Array.isArray(data) && data.length > 0 ? data : [];
  const rawMax = Math.max(1, ...series.map((d) => Number(d[mode] || 0)));
  const maxTick = niceCeiling(rawMax);
  const yTicks = [5, 4, 3, 2, 1, 0].map((step) => Math.round((maxTick * step) / 5));

  return (
    <section className="glass-panel mt-10 max-w-[1040px] rounded-3xl p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Analytics
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900 md:text-3xl">
            User Growth
          </h2>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("totalUsers")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              mode === "totalUsers"
                ? "bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-md shadow-blue-500/20"
                : "glass-subtle text-slate-700 hover:bg-blue-100"
            }`}
          >
            Total Users
          </button>
          <button
            type="button"
            onClick={() => setMode("newUsers")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              mode === "newUsers"
                ? "bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-md shadow-blue-500/20"
                : "glass-subtle text-slate-700 hover:bg-blue-100"
            }`}
          >
            Monthly Signups
          </button>
        </div>
      </div>

      <div
        className="mt-7 flex"
        role="img"
        aria-label="Bar chart of user growth over the last 12 months"
      >
        <p className="mr-2 hidden -rotate-180 text-xs font-bold uppercase tracking-wider text-slate-400 [writing-mode:vertical-rl] sm:block">
          {mode === "totalUsers" ? "Cumulative Users" : "New Registrations"}
        </p>

        <div className="flex-1">
          <div className="flex h-64">
            <div className="relative w-12 shrink-0">
              {yTicks.map((t, i) => (
                <span
                  key={`${t}-${i}`}
                  className="absolute right-3 -translate-y-1/2 text-xs font-semibold text-slate-500"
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
                  className="absolute inset-x-0 border-t border-blue-100"
                  style={{ top: `${i * 20}%` }}
                />
              ))}
              <div className="absolute inset-0 flex items-end gap-1.5 px-1 sm:gap-3">
                {series.map((g, idx) => {
                  const val = Number(g[mode] || 0);
                  const heightPct = maxTick > 0 ? Math.max(val > 0 ? 4 : 0, (val / maxTick) * 100) : 0;
                  const colors = BAR_COLORS[idx % BAR_COLORS.length];
                  return (
                    <div
                      key={g.monthKey || g.month}
                      className="flex h-full flex-1 items-end justify-center"
                    >
                      <div
                        className="w-full max-w-[34px] rounded-t-lg shadow-sm transition-all"
                        style={{
                          height: `${heightPct}%`,
                          background: `linear-gradient(${colors[0]}, ${colors[1]})`,
                        }}
                        title={`${g.month}: ${val} (${g.students} students, ${g.owners} owners)`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="ml-12 mt-2.5 flex gap-1.5 px-1 text-center text-xs font-semibold text-slate-500 sm:gap-3">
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
    { label: "Total Users", value: statsData.totalUsers.toLocaleString() },
    { label: "Active Listings", value: statsData.activeListings.toLocaleString() },
    { label: "Pending Requests", value: statsData.pendingRequests.toLocaleString() },
    {
      label: "Revenue (This Month)",
      value: `Rs. ${Number(statsData.monthlyRevenue || 0).toLocaleString()}`,
    },
  ];

  const approvalsPath = isTesting ? "/test-listing-approvals" : "/listing-approvals";
  const verificationPath = isTesting ? "/test-owner-verification" : "/owner-verification";
  const usersPath = isTesting ? "/test-users" : "/users";

  const recentListings = dashboard?.recentPendingListings || [];
  const recentOwners = dashboard?.recentPendingOwners || [];

  return (
    <DashboardLayout role="admin">
      <div className="max-w-[1040px]">
        <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
          Administrator Console
        </p>
        <h1 className="mt-1 text-4xl font-extrabold text-slate-900 md:text-5xl">
          Platform{" "}
          <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
            Overview
          </span>
        </h1>

        {isTesting && (
          <div className="glass-subtle mt-6 rounded-2xl p-4">
            <p className="font-bold text-blue-700">Frontend Demonstration</p>
            <p className="mt-1 text-sm text-slate-600">
              Showing sample dashboard metrics for frontend testing.
            </p>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700"
          >
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-8 text-lg text-slate-600">Loading dashboard overview...</p>
        ) : (
          <>
            {/* KEY METRICS */}
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {statCards.map((s) => (
                <StatCard key={s.label} {...s} />
              ))}
            </div>

            {/* QUICK MANAGEMENT LINKS */}
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <Link
                to={approvalsPath}
                className="glass-card flex items-center justify-between rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-blue-300"
              >
                <div>
                  <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-600">
                    <FiCheckSquare />
                    Listing Approvals
                  </p>
                  <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                    {statsData.pendingListings} pending
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {statsData.totalListings} total listings
                  </p>
                </div>
                <FiArrowRight className="text-2xl text-blue-600" />
              </Link>

              <Link
                to={verificationPath}
                className="glass-card flex items-center justify-between rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-blue-300"
              >
                <div>
                  <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-600">
                    <FiShield />
                    Owner Verification
                  </p>
                  <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                    {statsData.pendingOwners} pending
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {statsData.owners} registered owners
                  </p>
                </div>
                <FiArrowRight className="text-2xl text-blue-600" />
              </Link>

              <Link
                to={usersPath}
                className="glass-card flex items-center justify-between rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-blue-300"
              >
                <div>
                  <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-600">
                    <FiUsers />
                    User Management
                  </p>
                  <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                    {statsData.owners} owners · {statsData.students} students
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {statsData.suspendedUsers} suspended · All-time Rs.{" "}
                    {Number(statsData.totalRevenue || 0).toLocaleString()}
                  </p>
                </div>
                <FiArrowRight className="text-2xl text-blue-600" />
              </Link>
            </div>

            {/* USER GROWTH CHART */}
            <UserGrowthChart data={dashboard?.userGrowth} />

            {/* PENDING QUEUES PREVIEW */}
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <section className="glass-panel rounded-3xl p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Pending Listing Approvals
                  </h2>
                  <Link
                    to={approvalsPath}
                    className="text-xs font-bold uppercase tracking-wider text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {recentListings.length === 0 ? (
                  <p className="text-sm text-slate-500">No pending listing approvals.</p>
                ) : (
                  <ul className="space-y-3">
                    {recentListings.map((item) => (
                      <li
                        key={item.id}
                        className="glass-subtle rounded-2xl p-3.5 text-sm"
                      >
                        <p className="font-bold text-slate-900">{item.title}</p>
                        <p className="mt-1 text-xs text-slate-600">
                          {item.owner} · {item.address} · Rs.{" "}
                          {Number(item.rent || 0).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="glass-panel rounded-3xl p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Pending Owner Verifications
                  </h2>
                  <Link
                    to={verificationPath}
                    className="text-xs font-bold uppercase tracking-wider text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {recentOwners.length === 0 ? (
                  <p className="text-sm text-slate-500">No pending owner verifications.</p>
                ) : (
                  <ul className="space-y-3">
                    {recentOwners.map((owner) => (
                      <li
                        key={owner.id}
                        className="glass-subtle rounded-2xl p-3.5 text-sm"
                      >
                        <p className="font-bold text-slate-900">{owner.name}</p>
                        <p className="mt-1 text-xs text-slate-600">
                          NIC: {owner.nic} · {owner.location}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
