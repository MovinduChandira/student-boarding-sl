import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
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
  FiArrowLeft,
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

  const adminHome = isTesting ? "/test-admin-dashboard" : "/admin-dashboard";
  const iconCls = "shrink-0 text-[#00152F]/70";
  const pill = "rounded-full px-2.5 py-0.5 text-xs font-semibold";
  const actionBtn =
    "inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <DashboardLayout role="admin">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 text-[#191C1E]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C4C6CF]/60 pb-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#191C1E]">User Management</h1>
            <p className="text-sm text-[#43474E]">
              Manage student and boarding owner accounts, strikes, and account status
            </p>
          </div>
          <Link
            to={adminHome}
            className="inline-flex shrink-0 items-center gap-2 rounded-[10px] border border-[#C4C6CF] bg-white px-4 py-2 text-sm font-semibold text-[#191C1E] hover:bg-[#F2F4F7]"
          >
            <FiArrowLeft aria-hidden="true" />
            Back to Overview
          </Link>
        </div>

        {isTesting && (
          <div className="rounded-xl border border-[#C4C6CF]/60 bg-[#F2F4F7] p-3.5">
            <p className="text-xs font-bold text-[#00152F]">Frontend Demonstration</p>
            <p className="mt-0.5 text-xs text-[#43474E]">
              Showing sample owner and student accounts. Changes are saved only
              in this browser session.
            </p>
          </div>
        )}

        {/* SUMMARY TABS */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" role="tablist" aria-label="User account categories">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setMessage("");
                  setError("");
                }}
                className={`flex flex-col gap-2 rounded-lg p-5 text-left transition-colors ${
                  active
                    ? "bg-[#00152F] text-white shadow-sm"
                    : "border border-[#C4C6CF]/60 bg-white text-[#191C1E] hover:bg-[#F2F4F7]"
                }`}
              >
                <span className={`text-sm font-semibold ${active ? "text-white/90" : "text-[#43474E]"}`}>
                  {tab.label}
                </span>
                <span className={`text-3xl font-bold tabular-nums ${active ? "text-white" : "text-[#00152F]"}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* SEARCH & STATUS FILTER */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <label className="relative flex-1">
            <FiSearch size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#43474E]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email, phone, NIC, university, or ID..."
              aria-label="Search users"
              className="w-full rounded-lg border border-[#C4C6CF]/60 bg-white py-2.5 pl-10 pr-4 text-sm text-[#191C1E] outline-none placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]"
            />
          </label>

          {activeTab !== "suspended" && (
            <select
              aria-label="Filter by account status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#C4C6CF]/60 bg-white px-3.5 py-2.5 text-sm text-[#191C1E] outline-none focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F] sm:w-48"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="suspended">Suspended Only</option>
            </select>
          )}
        </div>

        {message && (
          <div role="status" className="rounded-[10px] border border-[#86EFAC] bg-[#DCFCE7] p-3 text-sm font-semibold text-[#14532D]">
            {message}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-[10px] border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-700">
            {error}
          </div>
        )}

        <h2 className="text-lg font-bold text-[#191C1E]">
          {tabs.find((t) => t.id === activeTab)?.label} ({visibleUsers.length})
        </h2>

        {/* USERS LIST */}
        <div className="flex flex-col gap-4">
          {loading && (
            <div className="rounded-lg border border-[#C4C6CF]/60 bg-white p-6 text-center text-sm text-[#43474E]">
              Loading user accounts...
            </div>
          )}

          {!loading && visibleUsers.length === 0 && (
            <div className="rounded-lg border border-[#C4C6CF]/60 bg-white p-8 text-center">
              <p className="text-base font-bold text-[#191C1E]">No matching accounts</p>
              <p className="text-sm text-[#43474E]">
                Try clearing your search query or switching status filters.
              </p>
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
                  className="flex flex-col gap-4 rounded-lg border border-[#C4C6CF]/60 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#00152F] text-white">
                        <FiUser size={24} aria-hidden="true" />
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold text-[#191C1E]">{user.name}</h3>
                          <span className={`${pill} bg-[#FDBF35]/40 text-[11px] uppercase tracking-wider text-[#412D00]`}>
                            {isOwner ? "Boarding Owner" : "Student"}
                          </span>
                          <span
                            className={`${pill} ${
                              isSuspended ? "bg-[#FEE2E2] text-[#991B1B]" : "bg-[#DCFCE7] text-[#14532D]"
                            }`}
                          >
                            {isSuspended ? "Suspended" : "Active"}
                          </span>
                          {isOwner && user.verificationStatus && (
                            <span
                              className={`${pill} ${
                                user.verificationStatus === "Verified"
                                  ? "bg-[#DCFCE7] text-[#14532D]"
                                  : user.verificationStatus === "Rejected"
                                  ? "bg-[#FEE2E2] text-[#991B1B]"
                                  : "bg-[#FEF3C7] text-[#78350F]"
                              }`}
                            >
                              {user.verificationStatus === "Rejected"
                                ? "Not Verified"
                                : user.verificationStatus}
                            </span>
                          )}
                        </div>

                        <p className="text-xs tabular-nums text-[#43474E]">
                          User ID: #U{user.id} • Joined {formatDate(user.createdAt)} • Last login: {formatDate(user.lastLoginAt)}
                        </p>

                        <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 pt-1 text-sm text-[#43474E] md:grid-cols-2">
                          <p className="flex min-w-0 items-center gap-2">
                            <FiMail className={iconCls} />
                            <span className="truncate">{user.email}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <FiPhone className={iconCls} />
                            <span className="tabular-nums">{user.phone || "Not provided"}</span>
                          </p>

                          {isOwner ? (
                            <>
                              <p className="flex items-center gap-2">
                                <FiCreditCard className={iconCls} />
                                <span>NIC: {user.nic || "Not provided"}</span>
                              </p>
                              <p className="flex items-center gap-2">
                                <FiMapPin className={iconCls} />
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
                                <FiBookOpen className={iconCls} />
                                <span>
                                  {user.university || "University not set"}
                                  {user.faculty ? ` (${user.faculty})` : ""}
                                </span>
                              </p>
                              <p className="flex items-center gap-2">
                                <FiShield className={iconCls} />
                                <span>
                                  Reg No: {user.studentRegNo || "Not provided"}
                                  {user.year ? ` · ${user.year}` : ""}
                                </span>
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold tabular-nums ${
                        user.strikeCount >= 3
                          ? "border-rose-200 bg-[#FEE2E2] text-[#991B1B]"
                          : user.strikeCount > 0
                          ? "border-[#FDE68A] bg-[#FEF3C7] text-[#78350F]"
                          : "border-[#C4C6CF]/60 bg-[#F2F4F7] text-[#43474E]"
                      }`}
                    >
                      Strikes: {user.strikeCount}/3
                    </span>
                  </div>

                  <div className="border-t border-[#C4C6CF]/40" />

                  {/* ACCOUNT MANAGEMENT ACTIONS */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    {isSuspended ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction(user, "activate")}
                        className={`${actionBtn} border-[#15803D] text-[#15803D] hover:bg-[#DCFCE7]`}
                      >
                        <FiCheckCircle />
                        {busy ? "Saving..." : "Activate Account"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction(user, "suspend")}
                        className={`${actionBtn} border-[#C4C6CF] text-[#00152F] hover:bg-[#F2F4F7]`}
                      >
                        <FiSlash />
                        {busy ? "Saving..." : "Suspend Account"}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy || user.strikeCount >= 3}
                      onClick={() => handleAction(user, "add_strike")}
                      className={`${actionBtn} border-[#C4C6CF] text-[#00152F] hover:bg-[#F2F4F7]`}
                    >
                      <FiAlertTriangle />
                      Add Strike (+1)
                    </button>

                    {user.strikeCount > 0 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction(user, "reset_strikes")}
                        className="rounded-md bg-[#00152F] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#0F2A4A] disabled:opacity-40"
                      >
                        Reset Strikes
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAction(user, "delete")}
                      className={`${actionBtn} ml-auto border-[#BA1A1A]/40 text-[#BA1A1A] hover:bg-[#FEE2E2]`}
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