import { useCallback, useEffect, useState } from "react";
import {
  Link,
  NavLink,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  FiHome,
  FiBarChart2,
  FiHeart,
  FiUser,
  FiPower,
  FiList,
  FiFileText,
  FiChevronsLeft,
  FiChevronDown,
  FiCheckSquare,
  FiUsers,
  FiPlusSquare,
  FiMessageSquare,
  FiAward,
  FiShield,
  FiSliders,
  FiCreditCard,
  FiBell,
} from "react-icons/fi";
import logoLight from "./assets/logo-header.png";
import { PublicFooter } from "./PublicLayout.jsx";
import { authApi, adminDashboardApi, notificationsApi } from "./api.js";

/*
  soon: true -> shown in the menu but not clickable yet (no page exists).
  badge: name of a pending count shown as a gold number badge (admin only).
*/
const menus = {
  student: [
    { label: "Home", to: "/student-home", icon: FiHome },
    { label: "Favourites", to: "/favourites", icon: FiHeart },
    { label: "Messages & Reviews", to: "/inbox", icon: FiMessageSquare, badge: "unreadMessages" },
    { label: "Reports", to: "/student-reports", icon: FiFileText },
    { label: "Profile", to: "/student-profile", icon: FiUser },
  ],

  owner: [
    { label: "Overview", to: "/owner-home", icon: FiHome },
    { label: "My Listings", to: "/my-listings", icon: FiList },
    { label: "Add New Listing", to: "/create-listing", icon: FiPlusSquare },
    { label: "Messages & Reviews", to: "/owner-messages", icon: FiMessageSquare, badge: "unreadMessages" },
    { label: "Listing Plans", to: "/owner-listing-plans", icon: FiAward },
    { label: "Reports", to: "/owner-reports", icon: FiFileText },
    { label: "Owner Profile", to: "/owner-profile", icon: FiUser },
  ],

  admin: [
    {
      label: "Platform Overview",
      to: "/admin-dashboard",
      icon: FiBarChart2,
    },
    {
      label: "Listing Approvals",
      to: "/listing-approvals",
      icon: FiCheckSquare,
      badge: "pendingListings",
    },
    {
      label: "Owner Verification",
      to: "/owner-verification",
      icon: FiShield,
      badge: "pendingOwners",
    },
    {
      label: "Reports",
      to: "/admin-report",
      icon: FiFileText,
      badge: "pendingReports",
    },
    { label: "User Accounts", to: "/users", icon: FiUsers },
    { label: "Payments", to: "/admin-payments", icon: FiCreditCard },
    { label: "Categories & Config", icon: FiSliders, soon: true },
  ],
};

const roleLabels = {
  student: "Student",
  owner: "Owner",
  admin: "Admin",
};

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
}

export default function DashboardLayout({ role, children, header }) {
  const navigate = useNavigate();
  const location = useLocation();

  const user = getUser();
  const roleLabel = roleLabels[role] || "User";

  const [collapsed, setCollapsed] = useState(
    () => window.innerWidth < 768
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const showAvatar = role === "student" || role === "owner";
  const showTopBar = role !== "admin";

  const isTesting = location.pathname.startsWith("/test-");

  const [notifications, setNotifications] = useState([]);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  // Pending counts shown as badges in the admin sidebar
  const [adminCounts, setAdminCounts] = useState(() =>
    isTesting ? { pendingListings: 1, pendingOwners: 2, pendingReports: 1 } : {}
  );

  const loadNotifications = useCallback(async () => {
    if (isTesting) return;
    try {
      const data = await notificationsApi.getAll();
      setNotifications(Array.isArray(data?.notifications) ? data.notifications : []);
      setUnreadNotifs(Number(data?.unreadCount || 0));
      setUnreadMessages(Number(data?.unreadMessages || 0));
    } catch {
      /* ignore notification fetch errors in layout */
    }
  }, [isTesting]);

  useEffect(() => {
    if (isTesting) return undefined;
    loadNotifications();
    const timer = setInterval(loadNotifications, 20000);
    window.addEventListener("boarding:notifications-updated", loadNotifications);
    return () => {
      clearInterval(timer);
      window.removeEventListener("boarding:notifications-updated", loadNotifications);
    };
  }, [isTesting, loadNotifications]);

  useEffect(() => {
    if (role !== "admin" || isTesting) return;
    let mounted = true;
    adminDashboardApi
      .get()
      .then((data) => {
        if (!mounted) return;
        setAdminCounts({
          pendingListings: Number(data?.stats?.pendingListings || 0),
          pendingOwners: Number(data?.stats?.pendingOwners || 0),
          pendingReports: Number(data?.stats?.pendingReports || 0),
        });
      })
      .catch(() => {
        /* badges simply stay hidden if the counts cannot be loaded */
      });
    return () => {
      mounted = false;
    };
  }, [role, isTesting]);

  function getNavigationPath(path) {
    if (!isTesting) return path;

    if (role === "student") {
      if (path === "/student-home") return "/test-student";
      if (path === "/student-filters") return "/test-student-filters";
      if (path === "/inbox") return "/test-inbox";
      if (path === "/student-reports") return "/test-student-reports";
      if (path === "/student-profile") return "/test-student-profile";
      if (path === "/favourites") return "/test-favourites";
    }

    if (role === "owner") {
      if (path === "/owner-home") return "/test-owner";
      if (path === "/owner-filters") return "/test-owner-filters";
      if (path === "/my-listings") return "/test-my-listings";
      if (path === "/create-listing") return "/test-create-listing";
      if (path === "/owner-messages") return "/test-owner-messages";
      if (path === "/owner-listing-plans") return "/test-owner-listing-plans";
      if (path === "/owner-billing") return "/test-owner-billing";
      if (path === "/owner-payment") return "/test-owner-payment";
      if (path === "/owner-reports") return "/test-owner-reports";
      if (path === "/owner-profile") return "/test-owner-profile";
    }

    if (role === "admin") {
      if (path === "/admin-dashboard") return "/test-admin-dashboard";
      if (path === "/listing-approvals") return "/test-listing-approvals";
      if (path === "/owner-verification") return "/test-owner-verification";
      if (path === "/admin-report") return "/test-admin-report";
      if (path === "/users") return "/test-users";
      if (path === "/admin-payments") return "/test-admin-payments";
    }

    return path;
  }

  function isMenuActive(path) {
    const actualPath = getNavigationPath(path);

    if (path.endsWith("-profile")) {
      return (
        location.pathname === actualPath ||
        location.pathname.startsWith(actualPath + "/")
      );
    }

    if (path === "/student-home") {
      return (
        location.pathname === actualPath ||
        location.pathname === "/student-filters" ||
        location.pathname === "/test-student-filters" ||
        location.pathname.startsWith("/boarding-details/") ||
        location.pathname.startsWith("/test-boarding-details/")
      );
    }

    if (path === "/owner-home") {
      return (
        location.pathname === actualPath ||
        location.pathname === "/owner-filters" ||
        location.pathname === "/test-owner-filters"
      );
    }

    if (path === "/inbox") {
      return (
        location.pathname === "/inbox" ||
        location.pathname === "/test-inbox"
      );
    }

    if (path === "/owner-messages") {
      return (
        location.pathname === "/owner-messages" ||
        location.pathname === "/test-owner-messages"
      );
    }

    if (path === "/student-reports") {
      return (
        location.pathname === "/student-reports" ||
        location.pathname === "/test-student-reports"
      );
    }

    if (path === "/owner-reports") {
      return (
        location.pathname === "/owner-reports" ||
        location.pathname === "/test-owner-reports"
      );
    }

    if (path === "/admin-report") {
      return (
        location.pathname === "/admin-report" ||
        location.pathname === "/test-admin-report"
      );
    }

    if (path === "/favourites") {
      return (
        location.pathname === "/favourites" ||
        location.pathname === "/test-favourites"
      );
    }

    if (path === "/listing-approvals") {
      return (
        location.pathname === "/listing-approvals" ||
        location.pathname === "/test-listing-approvals"
      );
    }

    if (path === "/admin-dashboard") {
      return (
        location.pathname === "/admin-dashboard" ||
        location.pathname === "/test-admin-dashboard"
      );
    }

    if (path === "/owner-verification") {
      return (
        location.pathname === "/owner-verification" ||
        location.pathname === "/test-owner-verification"
      );
    }

    if (path === "/admin-payments") {
      return (
        location.pathname === "/admin-payments" ||
        location.pathname === "/test-admin-payments"
      );
    }

    if (path === "/owner-listing-plans") {
      return (
        location.pathname === "/owner-listing-plans" ||
        location.pathname === "/test-owner-listing-plans" ||
        location.pathname === "/owner-billing" ||
        location.pathname === "/test-owner-billing" ||
        location.pathname === "/owner-payment" ||
        location.pathname === "/test-owner-payment"
      );
    }

    return location.pathname === actualPath;
  }

  async function logout() {
    try {
      await authApi.logout();
    } catch {
      // Sign out locally if server cannot be reached
    }
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }

  const itemClass =
    "flex w-full items-center gap-2.5 rounded px-3 py-2.5 text-left text-sm font-semibold transition-colors duration-200";

  const initial = (user?.name || roleLabel).charAt(0).toUpperCase();

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F7F9FC] text-[#191C1E]">
      {/* Fixed navy sidebar */}
      <aside
        className={`fixed bottom-0 left-0 top-0 z-30 flex flex-col border-r border-[#0F2A4A] bg-[#00152F] text-white transition-[width] duration-300 ${
          collapsed ? "w-[56px]" : "w-48 lg:w-52"
        }`}
      >
        {/* LOGO */}
        <div
          className={`mb-2.5 flex h-14 items-center border-b border-[#0F2A4A] ${
            collapsed ? "justify-center px-1.5" : "justify-between px-3"
          }`}
        >
          <Link to="/" className="flex min-w-0 items-center">
            <img
              src={logoLight}
              alt="boarding.lk"
              className={
                collapsed
                  ? "h-5 w-auto object-contain"
                  : "h-8 w-auto max-w-[110px] object-contain"
              }
            />
          </Link>
          {!collapsed && (
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold ${
                role === "admin"
                  ? "bg-[#0F2A4A] text-[#F7D878]"
                  : "bg-[#FDBF35] text-[#412D00]"
              }`}
            >
              {roleLabel}
            </span>
          )}
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2">
          {(menus[role] ?? []).map(({ label, to, icon: Icon, soon, badge }) => {
            if (soon) {
              return (
                <div
                  key={label}
                  title={`${label} (coming soon)`}
                  aria-disabled="true"
                  className={`${itemClass} cursor-not-allowed text-[#D4E3FF]/50`}
                >
                  <Icon className="shrink-0 text-lg" />
                  {!collapsed && (
                    <>
                      <span className="truncate">{label}</span>
                      <span className="ml-auto shrink-0 rounded-full bg-[#0F2A4A] px-2 py-0.5 text-[10px] font-bold text-[#F7D878]">
                        Soon
                      </span>
                    </>
                  )}
                </div>
              );
            }

            const navigationPath = getNavigationPath(to);
            const active = isMenuActive(to) && to !== "/";

            return (
              <NavLink
                key={label}
                to={navigationPath}
                end
                title={label}
                className={() =>
                  `${itemClass} ${
                    active
                      ? "bg-[#0F2A4A] text-[#F7D878]"
                      : "text-[#D4E3FF] hover:bg-[#0F2A4A] hover:text-white"
                  }`
                }
              >
                <Icon className="shrink-0 text-lg" />
                {!collapsed && <span className="truncate">{label}</span>}
                {!collapsed && badge && (
                  badge === "unreadMessages"
                    ? unreadMessages > 0 && (
                        <span className="ml-auto shrink-0 rounded-full bg-[#FDBF35] px-2 py-0.5 text-xs font-bold tabular-nums text-[#412D00]">
                          {unreadMessages}
                        </span>
                      )
                    : adminCounts[badge] > 0 && (
                        <span className="ml-auto shrink-0 rounded-full bg-[#FDBF35] px-2 py-0.5 text-xs font-bold tabular-nums text-[#412D00]">
                          {adminCounts[badge]}
                        </span>
                      )
                )}
              </NavLink>
            );
          })}

          {/* LOGOUT */}
          <button
            onClick={logout}
            title="Logout"
            className={`${itemClass} mt-1 text-[#D4E3FF] hover:bg-[#0F2A4A] hover:text-white`}
          >
            <FiPower className="shrink-0 text-lg" />
            {!collapsed && (
              <span>{role === "owner" || role === "admin" ? "Log Out" : "Logout"}</span>
            )}
          </button>
        </nav>

        {/* Signed-in user (not used by the admin design) */}
        {role !== "admin" && !collapsed && (
          <div className="mt-2 flex items-center gap-3 border-t border-[#0F2A4A] p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDBF35] text-base font-bold text-[#412D00]">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {user?.name || roleLabel}
              </p>
              <p className="text-xs text-[#D4E3FF]">{roleLabel}</p>
            </div>
          </div>
        )}

        {/* Collapse button (shown for every role) */}
        <div className="border-t border-[#0F2A4A] px-3 py-3 text-right">
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded p-1.5 text-lg text-[#D4E3FF] transition hover:bg-[#0F2A4A] hover:text-white"
          >
            <FiChevronsLeft
              className={`transition-transform ${
                collapsed ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </aside>

      {/* Main content + footer shifted right of the fixed sidebar */}
      <div
        className={`relative z-10 flex min-h-screen flex-col transition-[padding] duration-300 ${
          collapsed ? "pl-[56px]" : "pl-48 lg:pl-52"
        }`}
      >
        <div className="flex-1">
          {header ? (
            <div className="border-b border-[#C4C6CF]/60 bg-white px-5 py-3.5 md:px-8">
              {header}
            </div>
          ) : (
            showTopBar && (
            <div className="flex items-center justify-end gap-3 border-b border-[#C4C6CF]/60 bg-white px-5 py-3 md:px-8">
              {/* Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#C4C6CF]/60 bg-white text-[#191C1E] transition hover:bg-[#F2F4F7]"
                >
                  <FiBell className="text-base" />
                  {unreadNotifs > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FDBF35] px-1 text-[10px] font-bold tabular-nums text-[#412D00]">
                      {unreadNotifs > 9 ? "9+" : unreadNotifs}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 z-20 mt-2 w-80 overflow-hidden rounded-lg border border-[#C4C6CF]/60 bg-white text-[#191C1E] shadow-lg">
                    <div className="flex items-center justify-between border-b border-[#C4C6CF]/60 px-3.5 py-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#00152F]">
                        Notifications
                      </span>
                      {unreadNotifs > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await notificationsApi.markAllRead();
                              setNotifications((prev) =>
                                prev.map((n) => ({ ...n, isRead: true }))
                              );
                              setUnreadNotifs(0);
                            } catch {
                              // ignore
                            }
                          }}
                          className="text-[11px] font-semibold text-[#00152F] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-72 divide-y divide-[#C4C6CF]/40 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-[#43474E]">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={async () => {
                              setNotifOpen(false);
                              if (!n.isRead && !isTesting) {
                                notificationsApi.markRead(n.id).catch(() => {});
                                setNotifications((prev) =>
                                  prev.map((item) =>
                                    item.id === n.id ? { ...item, isRead: true } : item
                                  )
                                );
                                setUnreadNotifs((c) => Math.max(0, c - 1));
                              }
                              if (n.referenceType === "conversation" && n.referenceId) {
                                navigate(
                                  role === "owner"
                                    ? getNavigationPath(`/owner-messages`) +
                                        `?conversationId=${n.referenceId}`
                                    : getNavigationPath(`/inbox`) +
                                        `?conversationId=${n.referenceId}`
                                );
                              } else if (n.referenceType === "listing") {
                                navigate(
                                  role === "owner"
                                    ? getNavigationPath("/my-listings")
                                    : getNavigationPath(
                                        `/boarding-details/${n.referenceId}`
                                      )
                                );
                              } else if (n.referenceType === "verification") {
                                navigate(getNavigationPath("/owner-profile"));
                              } else if (n.referenceType === "report_request") {
                                navigate(
                                  getNavigationPath(
                                    role === "owner"
                                      ? "/owner-reports"
                                      : "/student-reports"
                                  )
                                );
                              } else if (
                                n.referenceType === "stay" ||
                                n.referenceType === "review"
                              ) {
                                navigate(
                                  getNavigationPath(
                                    role === "owner" ? "/owner-messages" : "/inbox"
                                  ) + "?tab=stays"
                                );
                              }
                            }}
                            className={`block w-full px-3.5 py-2.5 text-left transition hover:bg-[#F2F4F7] ${
                              n.isRead ? "bg-white" : "bg-[#F7F9FC]"
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              {!n.isRead && (
                                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#FDBF35]" />
                              )}
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-xs ${
                                    n.isRead
                                      ? "text-[#43474E]"
                                      : "font-semibold text-[#191C1E]"
                                  }`}
                                >
                                  {n.content}
                                </p>
                                <span className="mt-0.5 block text-[10px] text-[#74777F]">
                                  {n.createdAt
                                    ? new Date(n.createdAt).toLocaleString()
                                    : ""}
                                </span>
                              </div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  onClick={() => {
                    setMenuOpen(!menuOpen);
                    setNotifOpen(false);
                  }}
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2.5 rounded-full border border-[#C4C6CF]/60 bg-white py-1 pl-1 pr-3 transition hover:bg-[#F2F4F7]"
                >
                  {showAvatar && (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#00152F] text-white">
                      <FiUser className="text-sm" />
                    </span>
                  )}

                  <span className="text-sm font-semibold text-[#191C1E]">
                    {roleLabel}
                  </span>

                  <FiChevronDown className="text-sm text-[#43474E]" />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-lg border border-[#C4C6CF]/60 bg-white text-[#191C1E] shadow-lg">
                    <p className="border-b border-[#C4C6CF]/60 px-3.5 py-2.5 text-sm font-bold">
                      {user?.name || roleLabel}
                    </p>

                    {(role === "student" || role === "owner") && (
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          navigate(
                            getNavigationPath(
                              role === "student" ? "/student-profile" : "/owner-profile"
                            )
                          );
                        }}
                        className="block w-full px-3.5 py-2 text-left text-sm font-semibold text-[#191C1E] transition hover:bg-[#F2F4F7]"
                      >
                        My Profile
                      </button>
                    )}

                    <button
                      onClick={logout}
                      className="block w-full px-3.5 py-2 text-left text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
            )
          )}

          {/* PAGE CONTENT */}
          <main className="px-5 pb-10 pt-6 md:px-8">
            {children}
          </main>
        </div>

        <PublicFooter />
      </div>
    </div>
  );
}