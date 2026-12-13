import { useEffect, useState } from "react";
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
  FiInbox,
  FiUser,
  FiPower,
  FiList,
  FiStar,
  FiChevronsLeft,
  FiChevronDown,
  FiCheckSquare,
  FiUsers,
  FiPlusSquare,
  FiCalendar,
  FiMessageSquare,
  FiAward,
  FiShield,
  FiFlag,
  FiSliders,
} from "react-icons/fi";
import { FaTwitter, FaFacebookF, FaInstagram, FaLinkedinIn } from "react-icons/fa";
import logoLight from "./assets/logo-header.png";
import { authApi, adminDashboardApi } from "./api.js";

/*
  soon: true -> shown in the menu but not clickable yet (no page exists).
  badge: name of a pending count shown as a gold number badge (admin only).
*/
const menus = {
  student: [
    { label: "Home", to: "/student-home", icon: FiHome },
    { label: "Favourites", to: "/favourites", icon: FiHeart },
    { label: "Inbox", to: "/inbox", icon: FiInbox },
    { label: "Reviews", to: "/reviews", icon: FiStar },
    { label: "Profile", to: "/student-profile", icon: FiUser },
  ],

  owner: [
    { label: "Overview", to: "/owner-home", icon: FiHome },
    { label: "My Listings", to: "/my-listings", icon: FiList },
    { label: "Add New Listing", to: "/create-listing", icon: FiPlusSquare },
    {
      label: "Inquiries & Occupancy",
      to: "/owner-dashboard",
      icon: FiCalendar,
    },
    { label: "Messages", to: "/inbox", icon: FiMessageSquare },
    { label: "Reviews", to: "/reviews", icon: FiStar },
    { label: "Listing Plans", to: "/owner-listing-plans", icon: FiAward },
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
    { label: "Safety Reports", icon: FiFlag, soon: true },
    { label: "User Accounts", to: "/users", icon: FiUsers },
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

const socials = [
  { label: "Twitter", href: "#twitter", Icon: FaTwitter },
  { label: "Instagram", href: "#instagram", Icon: FaInstagram },
  { label: "Facebook", href: "#facebook", Icon: FaFacebookF },
  { label: "LinkedIn", href: "#linkedin", Icon: FaLinkedinIn },
];

// Navy footer from the new design (same as the public pages).
function SiteFooter() {
  return (
    <footer className="border-t border-[#0F2A4A] bg-[#00152F] text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-5 py-10 md:grid-cols-4 md:px-8">
        <div className="flex flex-col gap-2 md:col-span-2">
          <img src={logoLight} alt="Boarding.lk" className="h-12 w-auto self-start object-contain" />
          <p className="max-w-prose text-sm text-[#D4E3FF]">
            Sri Lanka's dedicated student boarding marketplace, connecting university students with safe, verified accommodation near campus.
          </p>
          <div className="flex items-center gap-2 pt-2" aria-label="Social media">
            {socials.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0F2A4A] text-[#D4E3FF] transition-colors hover:text-[#F7D878]"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-bold text-[#F7D878]">Platform</h3>
          <Link to="/find-boardings" className="text-sm text-[#D4E3FF] hover:text-white">Search Boardings</Link>
          <Link to="/login" className="text-sm text-[#D4E3FF] hover:text-white">Student Portal</Link>
          <Link to="/login" className="text-sm text-[#D4E3FF] hover:text-white">Owner &amp; Admin Sign In</Link>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-bold text-[#F7D878]">Support</h3>
          <p className="text-sm text-[#D4E3FF]">support@boarding.lk</p>
          <p className="text-sm tabular-nums text-[#D4E3FF]">+94 11 280 4500</p>
          <p className="text-xs text-[#D4E3FF]">Wijerama, Nugegoda, Sri Lanka</p>
        </div>
      </div>
      <div className="border-t border-white/15 py-4 text-center text-xs text-[#D4E3FF]">
        © 2026 Boarding.lk — University Student Boarding Rental Platform.
      </div>
    </footer>
  );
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

  const showAvatar = role === "student" || role === "owner";
  const showTopBar = role !== "admin";

  const isTesting = location.pathname.startsWith("/test-");

  // Pending counts shown as badges in the admin sidebar
  const [adminCounts, setAdminCounts] = useState(() =>
    isTesting ? { pendingListings: 1, pendingOwners: 2 } : {}
  );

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
      if (path === "/student-profile") return "/test-student-profile";
      if (path === "/favourites") return "/test-favourites";
    }

    if (role === "owner") {
      if (path === "/owner-home") return "/test-owner";
      if (path === "/my-listings") return "/test-my-listings";
      if (path === "/create-listing") return "/test-create-listing";
      if (path === "/owner-listing-plans") return "/test-owner-listing-plans";
      if (path === "/owner-profile") return "/test-owner-profile";
    }

    if (role === "admin") {
      if (path === "/admin-dashboard") return "/test-admin-dashboard";
      if (path === "/listing-approvals") return "/test-listing-approvals";
      if (path === "/owner-verification") return "/test-owner-verification";
      if (path === "/users") return "/test-users";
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
        location.pathname.startsWith("/boarding-details/") ||
        location.pathname.startsWith("/test-boarding-details/")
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
          collapsed ? "w-[60px]" : "w-56 lg:w-64"
        }`}
      >
        {/* LOGO */}
        <div
          className={`mb-3 flex h-16 items-center border-b border-[#0F2A4A] ${
            collapsed ? "justify-center px-1.5" : "justify-between px-4"
          }`}
        >
          <Link to="/" className="flex min-w-0 items-center">
            <img
              src={logoLight}
              alt="boarding.lk"
              className={
                collapsed
                  ? "h-5 w-auto object-contain"
                  : "h-10 w-auto max-w-[140px] object-contain"
              }
            />
          </Link>
          {!collapsed && (
            <span
              className={`shrink-0 rounded px-2 py-0.5 text-xs font-bold ${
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
                {!collapsed && badge && adminCounts[badge] > 0 && (
                  <span className="ml-auto shrink-0 rounded-full bg-[#FDBF35] px-2 py-0.5 text-xs font-bold tabular-nums text-[#412D00]">
                    {adminCounts[badge]}
                  </span>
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
          collapsed ? "pl-[60px]" : "pl-56 lg:pl-64"
        }`}
      >
        <div className="flex-1">
          {header ? (
            <div className="border-b border-[#C4C6CF]/60 bg-white px-5 py-3.5 md:px-8">
              {header}
            </div>
          ) : (
            showTopBar && (
            <div className="flex items-center justify-end gap-4 border-b border-[#C4C6CF]/60 bg-white px-5 py-3 md:px-8">
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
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

        <SiteFooter />
      </div>
    </div>
  );
}