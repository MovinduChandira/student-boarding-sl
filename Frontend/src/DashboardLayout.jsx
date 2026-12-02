import { useState } from "react";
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
} from "react-icons/fi";
import { Footer } from "./App.jsx";
import { authApi } from "./api.js";

const menus = {
  student: [
    { label: "Home", to: "/student-home", icon: FiHome },
    { label: "Favourites", to: "/favourites", icon: FiHeart },
    { label: "Inbox", to: "/inbox", icon: FiInbox },
    { label: "Reviews", to: "/reviews", icon: FiStar },
    { label: "Profile", to: "/student-profile", icon: FiUser },
  ],

  owner: [
    { label: "Home", to: "/owner-home", icon: FiHome },
    {
      label: "Dashboard",
      to: "/owner-dashboard",
      icon: FiBarChart2,
    },
    { label: "My Listings", to: "/my-listings", icon: FiList },
    { label: "Inbox", to: "/inbox", icon: FiInbox },
    { label: "Reviews", to: "/reviews", icon: FiStar },
    { label: "Profile", to: "/owner-profile", icon: FiUser },
  ],

  admin: [
    {
      label: "Dashboard",
      to: "/admin-dashboard",
      icon: FiBarChart2,
    },
    {
      label: "Listing Approvals",
      to: "/listing-approvals",
      icon: FiCheckSquare,
    },
    {
      label: "Owner Verification",
      to: "/owner-verification",
      icon: FiCheckSquare,
    },
    { label: "User Management", to: "/users", icon: FiUsers },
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

export default function DashboardLayout({ role, children }) {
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
      if (path === "/owner-profile") return "/test-owner-profile";
    }

    if (role === "admin") {
      if (path === "/admin-dashboard") return "/test-admin-dashboard";
      if (path === "/listing-approvals") return "/test-listing-approvals";
      if (path === "/owner-verification") return "/test-owner-verification";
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
    "flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-semibold transition-all duration-200";

  return (
    <div className="app-bg relative min-h-screen overflow-x-hidden text-[#1E3A5F]">
      {/* Subtle solid pastel ambient shapes behind liquid glass */}
      <div className="pointer-events-none fixed -left-20 top-10 h-64 w-64 rounded-full bg-[#CFE2FC]/70 blur-3xl" />
      <div className="pointer-events-none fixed bottom-10 right-10 h-72 w-72 rounded-full bg-[#D9EAFF]/75 blur-3xl" />

      {/* Fixed Liquid Glass Sidebar */}
      <aside
        className={`liquid-sidebar fixed bottom-0 left-0 top-0 z-30 flex flex-col transition-[width] duration-300 ${
          collapsed ? "w-[60px]" : "w-48 lg:w-52"
        }`}
      >
        {/* LOGO */}
        <div
          className={`mb-3 flex h-[74px] items-center justify-center border-b border-white/30 bg-[#5B86C9] ${
            collapsed ? "px-1.5" : "px-3.5"
          }`}
        >
          <Link to="/" className="flex w-full items-center justify-center">
            <img
              src="/images/logo.png"
              alt="boarding.lk"
              className={
                collapsed
                  ? "h-5 w-auto object-contain"
                  : "-mt-1.5 h-12 w-full max-w-[172px] object-contain"
              }
            />
          </Link>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2">
          {(menus[role] ?? []).map(({ label, to, icon: Icon }) => {
            const navigationPath = getNavigationPath(to);
            const active = isMenuActive(to) && to !== "/";

            return (
              <NavLink
                key={label}
                to={navigationPath}
                end
                title={label}
                className={() =>
                  `${itemClass} rounded-xl ${
                    active
                      ? "bg-[#5B86C9] text-white shadow-sm"
                      : "text-[#294973] hover:bg-white/65 hover:text-[#1E3A5F]"
                  }`
                }
              >
                <Icon
                  className={`shrink-0 text-base ${
                    active ? "text-white" : "text-[#5B86C9]"
                  }`}
                />
                {!collapsed && <span className="truncate">{label}</span>}
              </NavLink>
            );
          })}

          {/* LOGOUT */}
          <button
            onClick={logout}
            title="Logout"
            className={`${itemClass} mt-1 rounded-xl text-[#294973] hover:bg-rose-100/80 hover:text-rose-700`}
          >
            <FiPower className="shrink-0 text-base text-[#5B86C9]" />
            {!collapsed && <span>Logout</span>}
          </button>
        </nav>

        <div className="mt-auto border-t border-white/60 px-3 py-3 text-right">
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-lg p-1.5 text-lg text-[#3D608C] transition hover:bg-white/60 hover:text-[#1E3A5F]"
          >
            <FiChevronsLeft
              className={`transition-transform ${
                collapsed ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </aside>

      {/* Main Content + Footer shifted right of fixed sidebar */}
      <div
        className={`relative z-10 flex min-h-screen flex-col transition-[padding] duration-300 ${
          collapsed ? "pl-[60px]" : "pl-48 lg:pl-52"
        }`}
      >
        <div className="flex-1">
          {showTopBar && (
            <div className="flex items-center justify-end gap-4 px-5 pt-4 md:px-8">
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  aria-expanded={menuOpen}
                  className="liquid-glass flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3 transition hover:bg-white/80"
                >
                  {showAvatar && (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#5B86C9] text-white">
                      <FiUser className="text-sm" />
                    </span>
                  )}

                  <span className="text-xs font-bold text-[#1E3A5F]">
                    {roleLabel}
                  </span>

                  <FiChevronDown className="text-xs text-[#5B86C9]" />
                </button>
                {menuOpen && (
                  <div className="glass-panel absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-2xl bg-white/95 text-[#1E3A5F] shadow-lg">
                    <p className="border-b border-[#DCEAFE] px-3.5 py-2.5 text-xs font-bold text-[#1E3A5F]">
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
                        className="block w-full px-3.5 py-2 text-left text-xs font-semibold text-[#2C4A70] transition hover:bg-[#EAF3FC]"
                      >
                        My Profile
                      </button>
                    )}

                    <button
                      onClick={logout}
                      className="block w-full px-3.5 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PAGE CONTENT */}
          <main className="px-5 pb-10 pt-5 md:px-8">
            {children}
          </main>
        </div>

        <Footer />
      </div>
    </div>
  );
}
