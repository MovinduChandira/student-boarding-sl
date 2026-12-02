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
    { label: "Users", to: "/users", icon: FiUsers },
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
    "flex w-full items-center gap-3.5 px-5 py-3.5 text-left text-sm font-semibold transition-all duration-200";

  return (
    <div className="app-bg flex min-h-screen flex-col text-slate-900">
      <div className="flex flex-1">
        {/* Deep Blue Sidebar */}
        <aside
          className={`glass-blue flex shrink-0 flex-col border-y-0 border-l-0 text-white transition-[width] duration-300 ${
            collapsed ? "w-[74px]" : "w-60 lg:w-68"
          }`}
        >
          {/* LOGO */}
          <Link
            to="/"
            className={`block px-5 pb-6 pt-7 ${
              collapsed ? "invisible h-24" : ""
            }`}
          >
            <img
              src="/images/logo.png"
              alt="boarding.lk"
              className="h-auto w-[180px] object-contain"
            />
          </Link>

          <nav className="flex flex-col gap-1.5 px-3">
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
                        ? "bg-white text-blue-900 shadow-md"
                        : "text-blue-100 hover:bg-white/12 hover:text-white"
                    }`
                  }
                >
                  <Icon
                    className={`shrink-0 text-xl ${
                      active ? "text-blue-600" : "text-sky-300"
                    }`}
                  />
                  {!collapsed && <span>{label}</span>}
                </NavLink>
              );
            })}

            {/* LOGOUT */}
            <button
              onClick={logout}
              title="Logout"
              className={`${itemClass} mt-2 rounded-xl text-blue-100 hover:bg-rose-500/20 hover:text-white`}
            >
              <FiPower className="shrink-0 text-xl text-sky-300" />
              {!collapsed && <span>Logout</span>}
            </button>
          </nav>

          <div className="mt-auto border-t border-white/15 px-5 py-5 text-right">
            <button
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="rounded-lg p-1.5 text-2xl text-blue-200 transition hover:bg-white/10 hover:text-white"
            >
              <FiChevronsLeft
                className={`transition-transform ${
                  collapsed ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
        </aside>

        {/* Main White/Glass Content Column */}
        <div className="min-w-0 flex-1">
          {showTopBar && (
            <div className="flex items-center justify-end gap-6 px-6 pt-6 md:px-10">
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  aria-expanded={menuOpen}
                  className="glass-panel flex items-center gap-3 rounded-full py-1.5 pl-1.5 pr-4 transition hover:border-blue-300"
                >
                  {showAvatar && (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 shadow-sm ring-2 ring-blue-100">
                      <FiUser className="text-xl text-white" />
                    </span>
                  )}

                  <span className="text-sm font-bold text-slate-800">
                    {roleLabel}
                  </span>

                  <FiChevronDown className="text-blue-600" />
                </button>
                {menuOpen && (
                  <div className="glass-panel absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-2xl bg-white/95 text-slate-800 shadow-xl">
                    <p className="border-b border-blue-100 px-4 py-3 text-sm font-bold text-blue-900">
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
                        className="block w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        My Profile
                      </button>
                    )}

                    <button
                      onClick={logout}
                      className="block w-full px-4 py-2.5 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PAGE CONTENT */}
          <main className="px-6 pb-12 pt-6 md:px-10">
            {children}
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
}
