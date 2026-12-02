import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  FiUsers,
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiCreditCard,
  FiSearch,
  FiShield,
  FiSlash,
  FiCheckCircle,
  FiAlertTriangle,
  FiTrash2,
  FiBookOpen,
} from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { adminUsersApi } from "./api.js";

const demoUsers = [
  {
    id: 1,
    name: "Kavindu Perera",
    email: "kavindu.perera@example.com",
    phone: "+94710000001",
    role: "student",
    accountStatus: "active",
    strikeCount: 0,
    university: "University of Sri Jayewardenepura",
    faculty: "Faculty of Computing",
    year: "2nd Year",
    studentRegNo: "USJ/CS/2024/015",
    createdAt: "2026-10-30T08:02:09.151Z",
    lastLoginAt: null,
  },
  {
    id: 2,
    name: "Ruwan Silva",
    email: "ruwan.silva@example.com",
    phone: "+94710000002",
    role: "owner",
    accountStatus: "active",
    strikeCount: 0,
    nic: "198512345678",
    location: "Nugegoda",
    verificationStatus: "Verified",
    listingCount: 2,
    createdAt: "2026-10-30T08:02:09.151Z",
    lastLoginAt: null,
  },
  {
    id: 5,
    name: "Sunil Kumara",
    email: "sunilk@gmail.com",
    phone: "+94777234562",
    role: "owner",
    accountStatus: "active",
    strikeCount: 1,
    nic: "197945612389",
    location: "Maharagama",
    verificationStatus: "Pending",
    listingCount: 2,
    createdAt: "2026-11-08T13:20:58.850Z",
    lastLoginAt: "2026-12-01T20:51:14.990Z",
  },
];

function formatDate(value) {
  if (!value) return "Never";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Never";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminUsers() {
  const location = useLocation();
  const isTesting =
    import.meta.env.DEV && location.pathname.startsWith("/test-");

  const [users, setUsers] = useState(() => (isTesting ? demoUsers : []));
  const [loading, setLoading] = useState(!isTesting);
  const [busyId, setBusyId] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isTesting) return;

    let mounted = true;
    setLoading(true);
    setError("");

    adminUsersApi
      .getAll()
      .then((data) => {
        if (!mounted || !Array.isArray(data)) return;
        setUsers(data);
      })
      .catch((err) => {
        if (mounted) {
          setError(err.message || "Failed to load user accounts.");
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [isTesting]);

  async function handleAction(user, action) {
    setMessage("");
    setError("");

    if (action === "delete") {
      const confirmed = window.confirm(
        `Delete ${user.name}'s account? This cannot be undone.`
      );
      if (!confirmed) return;
    }

    if (isTesting) {
      if (action === "delete") {
        setUsers((prev) => prev.filter((item) => item.id !== user.id));
        setMessage(`${user.name}'s account removed in demo mode.`);
        return;
      }

      setUsers((prev) =>
        prev.map((item) => {
          if (item.id !== user.id) return item;
          if (action === "suspend") return { ...item, accountStatus: "suspended" };
          if (action === "activate") return { ...item, accountStatus: "active" };
          if (action === "add_strike") {
            const nextStrikes = Math.min(3, (item.strikeCount || 0) + 1);
            return {
              ...item,
              strikeCount: nextStrikes,
              accountStatus: nextStrikes >= 3 ? "suspended" : item.accountStatus,
            };
          }
          if (action === "reset_strikes") {
            return { ...item, strikeCount: 0, accountStatus: "active" };
          }
          return item;
        })
      );
      setMessage(`Updated ${user.name} in demo mode.`);
      return;
    }

    setBusyId(user.id);
    try {
      if (action === "delete") {
        const res = await adminUsersApi.delete(user.id);
        setUsers((prev) => prev.filter((item) => item.id !== user.id));
        setMessage(res.message || `${user.name}'s account deleted.`);
      } else {
        const res = await adminUsersApi.update(user.id, { action });
        if (res.user) {
          setUsers((prev) =>
            prev.map((item) => (item.id === user.id ? res.user : item))
          );
        }
        setMessage(res.message || "Account updated.");
      }
    } catch (err) {
      setError(err.message || "Could not update user account.");
    } finally {
      setBusyId(null);
    }
  }

  const totalCount = users.length;
  const ownerCount = users.filter((u) => u.role === "owner").length;
  const studentCount = users.filter((u) => u.role === "student").length;
  const suspendedCount = users.filter((u) => u.accountStatus === "suspended").length;

  const q = query.trim().toLowerCase();
  const visibleUsers = users.filter((u) => {
    if (activeTab === "owner" && u.role !== "owner") return false;
    if (activeTab === "student" && u.role !== "student") return false;
    if (activeTab === "suspended" && u.accountStatus !== "suspended") return false;

    if (
      activeTab !== "suspended" &&
      statusFilter !== "all" &&
      u.accountStatus !== statusFilter
    ) {
      return false;
    }

    if (!q) return true;

    return `${u.id} ${u.name || ""} ${u.email || ""} ${u.phone || ""} ${u.nic || ""} ${u.university || ""} ${u.studentRegNo || ""} ${u.role || ""}`
      .toLowerCase()
      .includes(q);
  });

  const tabs = [
    { id: "all", label: "All Accounts", count: totalCount },
    { id: "owner", label: "Boarding Owners", count: ownerCount },
    { id: "student", label: "Students", count: studentCount },
    { id: "suspended", label: "Suspended", count: suspendedCount },
  ];

  return (
    <DashboardLayout role="admin">
      <div className="mx-auto w-full max-w-6xl text-slate-900">
        <div className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Account Governance
          </p>
          <h1 className="mt-1 flex items-center gap-3 text-3xl font-extrabold text-slate-900 md:text-4xl">
            <FiUsers className="text-blue-600" />
            User{" "}
            <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
              Management
            </span>
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            View and manage all boarding owner and student accounts.
          </p>
        </div>

        {isTesting && (
          <div className="glass-subtle mb-6 rounded-2xl p-4">
            <p className="font-bold text-blue-700">Frontend Demonstration</p>
            <p className="mt-1 text-sm text-slate-600">
              Showing sample owner and student accounts. Changes are saved only
              in this browser session.
            </p>
          </div>
        )}

        {/* SUMMARY TABS */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setMessage("");
                  setError("");
                }}
                className={`rounded-2xl p-5 text-left transition-all ${
                  active
                    ? "glass-blue border-0 text-white shadow-lg"
                    : "glass-card text-slate-900 hover:border-blue-300"
                }`}
              >
                <p className={`text-sm font-bold ${active ? "text-sky-200" : "text-slate-600"}`}>
                  {tab.label}
                </p>
                <p className={`mt-2 text-3xl font-extrabold ${active ? "text-white" : "text-blue-600"}`}>
                  {tab.count}
                </p>
              </button>
            );
          })}
        </div>

        {/* SEARCH & STATUS FILTER */}
        <div className="mb-6 flex flex-wrap gap-4">
          <label className="glass-panel flex min-w-[240px] flex-1 items-center gap-3 rounded-2xl px-4 py-3 text-slate-900">
            <FiSearch size={20} className="text-blue-600" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email, phone, NIC, university, or ID..."
              aria-label="Search users"
              className="w-full bg-transparent text-slate-900 outline-none placeholder:text-slate-400"
            />
          </label>

          {activeTab !== "suspended" && (
            <select
              aria-label="Filter by account status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-2xl border border-blue-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 shadow-xs outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="suspended">Suspended Only</option>
            </select>
          )}
        </div>

        {message && (
          <div
            role="status"
            className="mb-6 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm font-semibold text-blue-800"
          >
            {message}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700"
          >
            {error}
          </div>
        )}

        <h2 className="mb-5 text-2xl font-bold text-slate-800">
          {tabs.find((t) => t.id === activeTab)?.label} ({visibleUsers.length})
        </h2>

        {/* USERS LIST */}
        <div className="space-y-5">
          {loading && (
            <div className="glass-panel rounded-3xl p-8 text-center text-slate-600">
              Loading user accounts...
            </div>
          )}

          {!loading && visibleUsers.length === 0 && (
            <div className="glass-panel rounded-3xl p-8 text-center text-slate-600">
              No matching user accounts found.
            </div>
          )}

          {!loading &&
            visibleUsers.map((user) => {
              const isOwner = user.role === "owner";
              const isSuspended = user.accountStatus === "suspended";
              const busy = busyId === user.id;

              return (
                <article
                  key={user.id}
                  className="glass-panel rounded-3xl p-5 md:p-6"
                >
                  <div className="flex flex-wrap items-start gap-5">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 shadow-md shadow-blue-500/20 ring-4 ring-blue-100">
                      <FiUser size={26} className="text-white" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-xl font-bold text-slate-900 md:text-2xl">{user.name}</h3>
                        <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-blue-700">
                          {isOwner ? "Boarding Owner" : "Student"}
                        </span>
                        <span
                          className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                            isSuspended
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {isSuspended ? "Suspended" : "Active"}
                        </span>
                        {isOwner && user.verificationStatus && (
                          <span
                            className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                              user.verificationStatus === "Verified"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : user.verificationStatus === "Rejected"
                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                : "border-sky-200 bg-sky-50 text-sky-700"
                            }`}
                          >
                            {user.verificationStatus === "Rejected"
                              ? "Not Verified"
                              : user.verificationStatus}
                          </span>
                        )}
                      </div>

                      <p className="mt-1.5 text-xs font-medium text-slate-500">
                        User ID: #U{user.id} · Joined {formatDate(user.createdAt)} · Last login: {formatDate(user.lastLoginAt)}
                      </p>

                      <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                        <p className="flex items-center gap-2">
                          <FiMail className="shrink-0 text-blue-600" />
                          <span className="truncate">{user.email}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <FiPhone className="shrink-0 text-blue-600" />
                          <span>{user.phone || "Not provided"}</span>
                        </p>

                        {isOwner ? (
                          <>
                            <p className="flex items-center gap-2">
                              <FiCreditCard className="shrink-0 text-blue-600" />
                              <span>NIC: {user.nic || "Not provided"}</span>
                            </p>
                            <p className="flex items-center gap-2">
                              <FiMapPin className="shrink-0 text-blue-600" />
                              <span>
                                {user.location || "Not provided"} ·{" "}
                                {user.listingCount ?? 0}{" "}
                                {user.listingCount === 1 ? "listing" : "listings"}
                              </span>
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="flex items-center gap-2">
                              <FiBookOpen className="shrink-0 text-blue-600" />
                              <span>
                                {user.university || "University not set"}
                                {user.faculty ? ` (${user.faculty})` : ""}
                              </span>
                            </p>
                            <p className="flex items-center gap-2">
                              <FiShield className="shrink-0 text-blue-600" />
                              <span>
                                Reg No: {user.studentRegNo || "Not provided"}
                                {user.year ? ` · ${user.year}` : ""}
                              </span>
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span
                        className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold ${
                          user.strikeCount >= 3
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : user.strikeCount > 0
                            ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}
                      >
                        Strikes: {user.strikeCount}/3
                      </span>
                    </div>
                  </div>

                  {/* ACCOUNT MANAGEMENT ACTIONS */}
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-blue-100 pt-4">
                    {isSuspended ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction(user, "activate")}
                        className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-40"
                      >
                        <FiCheckCircle />
                        {busy ? "Saving..." : "Activate Account"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction(user, "suspend")}
                        className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-40"
                      >
                        <FiSlash />
                        {busy ? "Saving..." : "Suspend Account"}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy || user.strikeCount >= 3}
                      onClick={() => handleAction(user, "add_strike")}
                      className="glass-subtle flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FiAlertTriangle className="text-blue-600" />
                      Add Strike (+1)
                    </button>

                    {user.strikeCount > 0 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction(user, "reset_strikes")}
                        className="rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:from-blue-500 hover:to-sky-400 disabled:opacity-40"
                      >
                        Reset Strikes
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAction(user, "delete")}
                      className="ml-auto flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-40"
                    >
                      <FiTrash2 />
                      Delete Account
                    </button>
                  </div>
                </article>
              );
            })}
        </div>
      </div>
    </DashboardLayout>
  );
}
