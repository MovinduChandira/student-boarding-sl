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
  const suspendedCount = users.filter(
    (u) => u.accountStatus === "suspended"
  ).length;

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
      <div className="mx-auto w-full max-w-6xl text-white">
        {/* PAGE HEADING */}
        <div className="mb-8">
          <h1 className="flex items-center gap-3 text-3xl font-bold text-[#E5B95C] md:text-4xl">
            <FiUsers />
            User Management
          </h1>
          <p className="mt-3 text-white/80">
            View and manage all boarding owner and student accounts.
          </p>
        </div>

        {/* DEMO NOTICE */}
        {isTesting && (
          <div className="mb-6 border border-[#E5B95C] bg-[#104D87] p-4">
            <p className="font-bold text-[#E5B95C]">Frontend Demonstration</p>
            <p className="mt-1 text-sm text-white/80">
              Showing sample owner and student accounts. Changes are saved only
              in this browser session.
            </p>
          </div>
        )}

        {/* SUMMARY TABS */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setMessage("");
                setError("");
              }}
              className={`border p-5 text-left transition-colors ${
                activeTab === tab.id
                  ? "border-[#F5C400] bg-[#1565B8]"
                  : "border-white/30 bg-[#3886C8] hover:bg-[#2F7FD0]"
              }`}
            >
              <p className="font-semibold text-white">{tab.label}</p>
              <p className="mt-2 text-3xl font-bold text-[#F5C400]">
                {tab.count}
              </p>
            </button>
          ))}
        </div>

        {/* SEARCH & STATUS FILTER */}
        <div className="mb-6 flex flex-wrap gap-4">
          <label className="flex min-w-[240px] flex-1 items-center gap-3 rounded-lg bg-white px-4 py-3 text-gray-800">
            <FiSearch size={22} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email, phone, NIC, university, or ID..."
              aria-label="Search users"
              className="w-full outline-none"
            />
          </label>

          {activeTab !== "suspended" && (
            <select
              aria-label="Filter by account status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg bg-white px-4 py-3 font-semibold text-gray-800 outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="suspended">Suspended Only</option>
            </select>
          )}
        </div>

        {/* FEEDBACK MESSAGES */}
        {message && (
          <div
            role="status"
            className="mb-6 rounded-md border border-white/30 bg-[#104D87] p-4 text-white"
          >
            {message}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-md border border-red-300 bg-red-900/60 p-4 text-white"
          >
            {error}
          </div>
        )}

        <h2 className="mb-5 text-2xl font-bold text-[#E5B95C]">
          {tabs.find((t) => t.id === activeTab)?.label} ({visibleUsers.length})
        </h2>

        {/* USERS LIST */}
        <div className="space-y-5">
          {loading && (
            <div className="border border-white/30 bg-[#3886C8] p-8 text-center">
              Loading user accounts...
            </div>
          )}

          {!loading && visibleUsers.length === 0 && (
            <div className="border border-white/30 bg-[#3886C8] p-8 text-center">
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
                  className="border border-white/30 bg-[#3886C8] p-5 md:p-6"
                >
                  <div className="flex flex-wrap items-start gap-5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#F5B800]">
                      <FiUser size={34} className="text-white" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-2xl font-bold">{user.name}</h3>
                        <span className="rounded-full bg-[#0A4682] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#F5D080]">
                          {isOwner ? "Boarding Owner" : "Student"}
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            isSuspended
                              ? "bg-red-600 text-white"
                              : "bg-green-600 text-white"
                          }`}
                        >
                          {isSuspended ? "Suspended" : "Active"}
                        </span>
                        {isOwner && user.verificationStatus && (
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              user.verificationStatus === "Verified"
                                ? "bg-emerald-700 text-white"
                                : user.verificationStatus === "Rejected"
                                ? "bg-rose-700 text-white"
                                : "bg-[#E5B95C] text-black"
                            }`}
                          >
                            {user.verificationStatus === "Rejected"
                              ? "Not Verified"
                              : user.verificationStatus}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm text-white/80">
                        User ID: #U{user.id} · Joined {formatDate(user.createdAt)} · Last login: {formatDate(user.lastLoginAt)}
                      </p>

                      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                        <p className="flex items-center gap-2">
                          <FiMail className="shrink-0 text-[#F5C400]" />
                          <span className="truncate">{user.email}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <FiPhone className="shrink-0 text-[#F5C400]" />
                          <span>{user.phone || "Not provided"}</span>
                        </p>

                        {isOwner ? (
                          <>
                            <p className="flex items-center gap-2">
                              <FiCreditCard className="shrink-0 text-[#F5C400]" />
                              <span>NIC: {user.nic || "Not provided"}</span>
                            </p>
                            <p className="flex items-center gap-2">
                              <FiMapPin className="shrink-0 text-[#F5C400]" />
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
                              <FiBookOpen className="shrink-0 text-[#F5C400]" />
                              <span>
                                {user.university || "University not set"}
                                {user.faculty ? ` (${user.faculty})` : ""}
                              </span>
                            </p>
                            <p className="flex items-center gap-2">
                              <FiShield className="shrink-0 text-[#F5C400]" />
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
                        className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                          user.strikeCount >= 3
                            ? "bg-red-700 text-white"
                            : user.strikeCount > 0
                            ? "bg-[#E5B95C] text-black"
                            : "bg-[#0A4682]/60 text-white"
                        }`}
                      >
                        Strikes: {user.strikeCount}/3
                      </span>
                    </div>
                  </div>

                  {/* ACCOUNT MANAGEMENT ACTIONS */}
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-white/25 pt-4">
                    {isSuspended ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction(user, "activate")}
                        className="flex items-center gap-2 rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:opacity-40"
                      >
                        <FiCheckCircle />
                        {busy ? "Saving..." : "Activate Account"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction(user, "suspend")}
                        className="flex items-center gap-2 rounded-md bg-[#F5B800] px-4 py-2 text-sm font-bold text-[#0A4682] hover:bg-[#FFD34D] disabled:opacity-40"
                      >
                        <FiSlash />
                        {busy ? "Saving..." : "Suspend Account"}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy || user.strikeCount >= 3}
                      onClick={() => handleAction(user, "add_strike")}
                      className="flex items-center gap-2 rounded-md bg-[#0A4682] px-4 py-2 text-sm font-semibold text-white hover:bg-[#083868] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FiAlertTriangle />
                      Add Strike (+1)
                    </button>

                    {user.strikeCount > 0 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAction(user, "reset_strikes")}
                        className="rounded-md bg-[#8CBBEB] px-4 py-2 text-sm font-semibold text-[#0A4682] hover:bg-[#B5D8F5] disabled:opacity-40"
                      >
                        Reset Strikes
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAction(user, "delete")}
                      className="ml-auto flex items-center gap-2 rounded-md bg-[#D9D9D9] px-4 py-2 text-sm font-semibold text-red-700 hover:bg-white disabled:opacity-40"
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
