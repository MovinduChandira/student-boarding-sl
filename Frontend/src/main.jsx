
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import "./index.css";

// ====================================
// SALHA'S EXISTING PROJECT PAGES
// ====================================

import { Home } from "./App.jsx";
import Login from "./Login.jsx";
import ResetPassword from "./ResetPassword.jsx";
import Register from "./Register.jsx";

import StudentHome from "./StudentHome.jsx";
import OwnerHome from "./OwnerHome.jsx";

import AdminDashboard from "./AdminDashboard.jsx";
import RequireRole from "./RequireRole.jsx";
import CreateListing from "./CreateListing.jsx";

// ====================================
// FIRST PHASE MODULES
// ====================================

import StudentFilters from "./StudentFilters.jsx";
import UserProfile from "./UserProfile.jsx";
import ListingApprovals from "./ListingApprovals.jsx";

// ====================================
// SECOND PHASE MODULES
// ====================================

import StudentFavourites from "./StudentFavourites.jsx";
import BoardingDetails from "./BoardingDetails.jsx";
import OwnerVerification from "./OwnerVerification.jsx";

// ====================================
// APPLICATION ROUTES
// ====================================

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>

        {/* PUBLIC PAGES */}

        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* STUDENT HOME */}

        <Route
          path="/student-home"
          element={
            <RequireRole role="student">
              <StudentHome />
            </RequireRole>
          }
        />

        {/* STUDENT FILTERS */}

        <Route
          path="/student-filters"
          element={
            <RequireRole role="student">
              <StudentFilters />
            </RequireRole>
          }
        />

        {/* STUDENT PROFILE */}

        <Route
          path="/student-profile"
          element={
            <RequireRole role="student">
              <UserProfile role="student" />
            </RequireRole>
          }
        />

        <Route
          path="/student-profile/edit"
          element={
            <RequireRole role="student">
              <UserProfile role="student" editMode />
            </RequireRole>
          }
        />

        {/* STUDENT FAVOURITES */}

        <Route
          path="/favourites"
          element={
            <RequireRole role="student">
              <StudentFavourites />
            </RequireRole>
          }
        />

        {/* BOARDING DETAILS */}

        <Route
          path="/boarding-details/:id"
          element={
            <RequireRole role="student">
              <BoardingDetails />
            </RequireRole>
          }
        />

        {/* OWNER HOME */}

        <Route
          path="/owner-home"
          element={
            <RequireRole role="owner">
              <OwnerHome />
            </RequireRole>
          }
        />

        {/* OWNER PROFILE */}

        <Route
          path="/owner-profile"
          element={
            <RequireRole role="owner">
              <UserProfile role="owner" />
            </RequireRole>
          }
        />

        <Route
          path="/owner-profile/edit"
          element={
            <RequireRole role="owner">
              <UserProfile role="owner" editMode />
            </RequireRole>
          }
        />

        {/* ADMIN DASHBOARD */}

        <Route
          path="/admin-dashboard"
          element={
            <RequireRole role="admin">
              <AdminDashboard />
            </RequireRole>
          }
        />

        {/* ADMIN LISTING APPROVALS */}

        <Route
          path="/listing-approvals"
          element={
            <RequireRole role="admin">
              <ListingApprovals />
            </RequireRole>
          }
        />

        {/* ADMIN OWNER VERIFICATION */}

        <Route
          path="/owner-verification"
          element={
            <RequireRole role="admin">
              <OwnerVerification />
            </RequireRole>
          }
        />

        {/* CREATE LISTING */}

        <Route
          path="/create-listing"
          element={
            <RequireRole role="owner">
              <CreateListing />
            </RequireRole>
          }
        />

        {/* DEVELOPMENT TESTING ROUTES */}

        {import.meta.env.DEV && (
          <>
            <Route
              path="/test-student"
              element={<StudentHome />}
            />

            <Route
              path="/test-student-filters"
              element={<StudentFilters />}
            />

            <Route
              path="/test-student-profile"
              element={<UserProfile role="student" />}
            />

            <Route
              path="/test-student-profile/edit"
              element={
                <UserProfile role="student" editMode />
              }
            />

            <Route
              path="/test-favourites"
              element={<StudentFavourites />}
            />

            <Route
              path="/test-boarding-details/:id"
              element={<BoardingDetails />}
            />

            <Route
              path="/test-owner"
              element={<OwnerHome />}
            />

            <Route
              path="/test-owner-profile"
              element={<UserProfile role="owner" />}
            />

            <Route
              path="/test-owner-profile/edit"
              element={
                <UserProfile role="owner" editMode />
              }
            />

            <Route
              path="/test-admin-dashboard"
              element={<AdminDashboard />}
            />

            <Route
              path="/test-listing-approvals"
              element={<ListingApprovals />}
            />

            <Route
              path="/test-owner-verification"
              element={<OwnerVerification />}
            />
          </>
        )}

        {/* PAGE NOT FOUND */}

        <Route
          path="*"
          element={
            <div className="min-h-screen bg-[#0A4682] p-10 text-white">
              <h1 className="text-3xl font-bold">
                Page not found
              </h1>

              <a
                href="/"
                className="mt-6 inline-block text-[#F5C400]"
              >
                Back to Home
              </a>
            </div>
          }
        />

      </Routes>
    </BrowserRouter>
  </StrictMode>
);
