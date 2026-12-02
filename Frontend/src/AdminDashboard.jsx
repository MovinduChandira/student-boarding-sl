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
  ["#F4803F", "#EE5A2B"],
  ["#F08A45", "#E86A33"],
  ["#F2A040", "#E8872E"],
  ["#FAC215", "#EAA10C"],
  ["#FFD21A", "#E89A06"],
  ["#EBC85A", "#D7A93B"],
  ["#F7D98A", "#D9B060"],
  ["#6FD1C0", "#18A89A"],
  ["#1DD3C4", "#0AA9B8"],
  ["#12E0EF", "#08B8D4"],
  ["#0FC0EE", "#0A9DE0"],
  ["#10B4FF", "#0A86EA"],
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
    <section className="mt-10 max-w-[1000px] rounded-xl border border-white/20 bg-[#042F5C] p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl font-bold text-[#F5B800]">User Growth</h2>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("totalUsers")}
            className={`rounded px-3 py-1.5 text-sm font-semibold ${
              mode === "totalUsers"
                ? "bg-[#F5B800] text-[#042F5C]"
                : "bg-[#0A4682] text-white hover:bg-[#1565B8]"
            }`}
          >
            Total Users
          </button>
          <button
            type="button"
            onClick={() => setMode("newUsers")}
            className={`rounded px-3 py-1.5 text-sm font-semibold ${
              mode === "newUsers"
                ? "bg-[#F5B800] text-[#042F5C]"
                : "bg-[#0A4682] text-white hover:bg-[#1565B8]"
            }`}
          >
            Monthly Signups
          </button>
        </div>
      </div>

      <div
        className="mt-6 flex"
        role="img"
        aria-label="Bar chart of user growth over the last 12 months"
      >
        <p className="mr-2 hidden -rotate-180 text-sm text-white/80 [writing-mode:vertical-rl] sm:block">
          {mode === "totalUsers" ? "Cumulative Users" : "New Registrations"}
        </p>

        <div className="flex-1">
          <div className="flex h-64">
            <div className="relative w-12 shrink-0">
              {yTicks.map((t, i) => (
                <span
                  key={`${t}-${i}`}
                  className="absolute right-3 -translate-y-1/2 text-sm text-white/80"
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
                  className="absolute inset-x-0 border-t border-white/25"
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
                        className="w-full max-w-[34px] rounded-t-md transition-all"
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
          <div className="ml-12 mt-2 flex gap-1.5 px-1 text-center text-sm sm:gap-3">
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
      <div className="max-w-[1000px]">
        <h1 className="text-4xl font-bold text-[#E5B95C] md:text-5xl">
          Platform Overview
        </h1>

        {isTesting && (
          <div className="mt-6 border border-[#E5B95C] bg-[#104D87] p-4">
            <p className="font-bold text-[#E5B95C]">Frontend Demonstration</p>
            <p className="mt-1 text-sm text-white/80">
              Showing sample dashboard metrics for frontend testing.
            </p>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-md border border-red-300 bg-red-900/60 p-4 text-white"
          >
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-8 text-lg text-white/80">Loading dashboard overview...</p>
        ) : (
          <>
            {/* KEY METRICS */}
            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              {statCards.map((s) => (
                <StatCard key={s.label} {...s} />
              ))}
            </div>

            {/* QUICK MANAGEMENT LINKS */}
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <Link
                to={approvalsPath}
                className="flex items-center justify-between rounded-xl border border-white/25 bg-[#1565B8]/60 p-5 transition hover:border-[#F5B800] hover:bg-[#1565B8]"
              >
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-[#F5D080]">
                    <FiCheckSquare />
                    Listing Approvals
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {statsData.pendingListings} pending
                  </p>
                  <p className="text-xs text-white/75">
                    {statsData.totalListings} total listings
                  </p>
                </div>
                <FiArrowRight className="text-2xl text-[#F5B800]" />
              </Link>

              <Link
                to={verificationPath}
                className="flex items-center justify-between rounded-xl border border-white/25 bg-[#1565B8]/60 p-5 transition hover:border-[#F5B800] hover:bg-[#1565B8]"
              >
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-[#F5D080]">
                    <FiShield />
                    Owner Verification
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {statsData.pendingOwners} pending
                  </p>
                  <p className="text-xs text-white/75">
                    {statsData.owners} registered owners
                  </p>
                </div>
                <FiArrowRight className="text-2xl text-[#F5B800]" />
              </Link>

              <Link
                to={usersPath}
                className="flex items-center justify-between rounded-xl border border-white/25 bg-[#1565B8]/60 p-5 transition hover:border-[#F5B800] hover:bg-[#1565B8]"
              >
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-[#F5D080]">
                    <FiUsers />
                    User Management
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {statsData.owners} owners · {statsData.students} students
                  </p>
                  <p className="text-xs text-white/75">
                    {statsData.suspendedUsers} suspended · All-time revenue Rs.{" "}
                    {Number(statsData.totalRevenue || 0).toLocaleString()}
                  </p>
                </div>
                <FiArrowRight className="text-2xl text-[#F5B800]" />
              </Link>
            </div>

            {/* USER GROWTH CHART */}
            <UserGrowthChart data={dashboard?.userGrowth} />

            {/* PENDING QUEUES PREVIEW */}
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <section className="rounded-xl border border-white/20 bg-[#042F5C] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#F5B800]">
                    Pending Listing Approvals
                  </h2>
                  <Link
                    to={approvalsPath}
                    className="text-sm font-semibold text-[#8CBBEB] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {recentListings.length === 0 ? (
                  <p className="text-sm text-white/75">No pending listing approvals.</p>
                ) : (
                  <ul className="space-y-3">
                    {recentListings.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-lg bg-[#0A4682]/60 p-3 text-sm"
                      >
                        <p className="font-bold text-white">{item.title}</p>
                        <p className="mt-0.5 text-white/80">
                          {item.owner} · {item.address} · Rs.{" "}
                          {Number(item.rent || 0).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border border-white/20 bg-[#042F5C] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#F5B800]">
                    Pending Owner Verifications
                  </h2>
                  <Link
                    to={verificationPath}
                    className="text-sm font-semibold text-[#8CBBEB] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {recentOwners.length === 0 ? (
                  <p className="text-sm text-white/75">No pending owner verifications.</p>
                ) : (
                  <ul className="space-y-3">
                    {recentOwners.map((owner) => (
                      <li
                        key={owner.id}
                        className="rounded-lg bg-[#0A4682]/60 p-3 text-sm"
                      >
                        <p className="font-bold text-white">{owner.name}</p>
                        <p className="mt-0.5 text-white/80">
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
