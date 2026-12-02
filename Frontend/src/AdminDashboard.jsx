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
  "#5B86C9",
  "#739BD6",
  "#8BB0E3",
  "#668FCF",
  "#7DA3DB",
  "#96B9EA",
  "#5B86C9",
  "#739BD6",
  "#8BB0E3",
  "#668FCF",
  "#7DA3DB",
  "#96B9EA",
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
    <section className="glass-panel flex h-full flex-col justify-between rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-extrabold text-[#1E3A5F]">
          User Growth
        </h2>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setMode("totalUsers")}
            className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
              mode === "totalUsers"
                ? "bg-[#5B86C9] text-white shadow-xs"
                : "glass-subtle text-[#4B6B94] hover:bg-[#EAF3FC]"
            }`}
          >
            Total Users
          </button>
          <button
            type="button"
            onClick={() => setMode("newUsers")}
            className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
              mode === "newUsers"
                ? "bg-[#5B86C9] text-white shadow-xs"
                : "glass-subtle text-[#4B6B94] hover:bg-[#EAF3FC]"
            }`}
          >
            Monthly Signups
          </button>
        </div>
      </div>

      <div
        className="mt-5 flex"
        role="img"
        aria-label="Bar chart of user growth over the last 12 months"
      >
        <p className="mr-2 hidden -rotate-180 text-[10px] font-bold uppercase tracking-wider text-[#6E8AB0] [writing-mode:vertical-rl] sm:block">
          {mode === "totalUsers" ? "Cumulative Users" : "New Registrations"}
        </p>

        <div className="flex-1">
          <div className="flex h-44">
            <div className="relative w-9 shrink-0">
              {yTicks.map((t, i) => (
                <span
                  key={`${t}-${i}`}
                  className="absolute right-2 -translate-y-1/2 text-[10px] font-semibold text-[#5B7A9F]"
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
                  className="absolute inset-x-0 border-t border-[#DCE8F8]"
                  style={{ top: `${i * 20}%` }}
                />
              ))}
              <div className="absolute inset-0 flex items-end gap-1 px-1 sm:gap-1.5">
                {series.map((g, idx) => {
                  const val = Number(g[mode] || 0);
                  const heightPct = maxTick > 0 ? Math.max(val > 0 ? 4 : 0, (val / maxTick) * 100) : 0;
                  const barColor = BAR_COLORS[idx % BAR_COLORS.length];
                  return (
                    <div
                      key={g.monthKey || g.month}
                      className="flex h-full flex-1 items-end justify-center"
                    >
                      <div
                        className="w-full max-w-[18px] rounded-t-md shadow-xs transition-all"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: barColor,
                        }}
                        title={`${g.month}: ${val} (${g.students} students, ${g.owners} owners)`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="ml-9 mt-2 flex gap-1 px-1 text-center text-[10px] font-semibold text-[#5B7A9F] sm:gap-1.5">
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
      <div className="mx-auto max-w-[1160px]">
        <h1 className="text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
          Platform Overview
        </h1>

        {isTesting && (
          <div className="glass-subtle mt-4 rounded-xl p-3.5">
            <p className="text-xs font-bold text-[#4C75B5]">Frontend Demonstration</p>
            <p className="mt-0.5 text-xs text-[#5B7A9F]">
              Showing sample dashboard metrics for frontend testing.
            </p>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700"
          >
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-5 text-sm text-[#5B7A9F]">Loading dashboard overview...</p>
        ) : (
          <div className="mt-5 space-y-5">
            {/* TOP KPI ROW (4 COLUMNS) */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {statCards.map((s) => (
                <StatCard key={s.label} {...s} />
              ))}
            </div>

            {/* ANALYTICS + MANAGEMENT ACTIONS ROW */}
            <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
              <UserGrowthChart data={dashboard?.userGrowth} />

              <section className="glass-panel flex flex-col justify-between rounded-2xl p-5">
                <h2 className="mb-3 text-base font-extrabold text-[#1E3A5F]">
                  Quick Actions
                </h2>

                <div className="flex flex-1 flex-col justify-between gap-3">
                  <Link
                    to={approvalsPath}
                    className="glass-card flex items-center justify-between rounded-xl px-4 py-3 transition hover:-translate-y-0.5 hover:border-[#8AB0E6]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FC] text-[#5B86C9]">
                        <FiCheckSquare size={16} />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-[#1E3A5F]">
                          Listing Approvals
                        </p>
                        <p className="text-[11px] text-[#5B7A9F]">
                          {statsData.pendingListings} pending · {statsData.totalListings} total
                        </p>
                      </div>
                    </div>
                    <FiArrowRight className="shrink-0 text-base text-[#5B86C9]" />
                  </Link>

                  <Link
                    to={verificationPath}
                    className="glass-card flex items-center justify-between rounded-xl px-4 py-3 transition hover:-translate-y-0.5 hover:border-[#8AB0E6]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FC] text-[#5B86C9]">
                        <FiShield size={16} />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-[#1E3A5F]">
                          Owner Verification
                        </p>
                        <p className="text-[11px] text-[#5B7A9F]">
                          {statsData.pendingOwners} pending · {statsData.owners} registered owners
                        </p>
                      </div>
                    </div>
                    <FiArrowRight className="shrink-0 text-base text-[#5B86C9]" />
                  </Link>

                  <Link
                    to={usersPath}
                    className="glass-card flex items-center justify-between rounded-xl px-4 py-3 transition hover:-translate-y-0.5 hover:border-[#8AB0E6]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FC] text-[#5B86C9]">
                        <FiUsers size={16} />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-[#1E3A5F]">
                          User Management
                        </p>
                        <p className="text-[11px] text-[#5B7A9F]">
                          {statsData.suspendedUsers} suspended · {statsData.totalUsers} total accounts
                        </p>
                      </div>
                    </div>
                    <FiArrowRight className="shrink-0 text-base text-[#5B86C9]" />
                  </Link>
                </div>
              </section>
            </div>

            {/* PENDING QUEUES PREVIEW */}
            <div className="grid gap-5 md:grid-cols-2">
              <section className="glass-panel rounded-2xl p-5">
                <div className="mb-3.5 flex items-center justify-between border-b border-[#DCE8F8] pb-2.5">
                  <h2 className="text-sm font-extrabold text-[#1E3A5F]">
                    Pending Listing Approvals
                  </h2>
                  <Link
                    to={approvalsPath}
                    className="text-[11px] font-bold uppercase tracking-wider text-[#5B86C9] hover:text-[#4C75B5] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {recentListings.length === 0 ? (
                  <p className="py-3 text-xs text-[#6E8AB0]">No pending listing approvals.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {recentListings.map((item) => (
                      <li
                        key={item.id}
                        className="glass-subtle flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#1E3A5F]">{item.title}</p>
                          <p className="mt-0.5 truncate text-[11px] text-[#5B7A9F]">
                            {item.owner} · {item.address}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#4C75B5]">
                          Rs. {Number(item.rent || 0).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="glass-panel rounded-2xl p-5">
                <div className="mb-3.5 flex items-center justify-between border-b border-[#DCE8F8] pb-2.5">
                  <h2 className="text-sm font-extrabold text-[#1E3A5F]">
                    Pending Owner Verifications
                  </h2>
                  <Link
                    to={verificationPath}
                    className="text-[11px] font-bold uppercase tracking-wider text-[#5B86C9] hover:text-[#4C75B5] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {recentOwners.length === 0 ? (
                  <p className="py-3 text-xs text-[#6E8AB0]">No pending owner verifications.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {recentOwners.map((owner) => (
                      <li
                        key={owner.id}
                        className="glass-subtle flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#1E3A5F]">{owner.name}</p>
                          <p className="mt-0.5 truncate text-[11px] text-[#5B7A9F]">
                            NIC: {owner.nic} · {owner.location}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[#EAF3FC] px-2.5 py-1 text-[10px] font-bold text-[#4C75B5]">
                          Pending
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
