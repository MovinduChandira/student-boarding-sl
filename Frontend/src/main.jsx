import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

//updated

import "./index.css";
import SearchBoardings from "./SearchBoardings";
import AllListings from "./AllListings";
import PublicBoardingDetails from "./PublicBoardingDetails";
import AboutContact from "./AboutContact";
import InquiriesOccupancy from "./InquiriesOccupancy.jsx";
import OwnerReviews from "./OwnerReviews.jsx";
import OwnerListingPlans from "./OwnerListingPlans.jsx";
import OwnerBilling from "./OwnerBilling.jsx";
import StudentMessagesReviews from "./StudentMessagesReviews.jsx";
import StudentReports from "./StudentReports.jsx";
import ListingPlans from "./ListingPlans";
import OwnerPayment from "./OwnerPayment.jsx";
import ChoosePlan from "./ChoosePlan.jsx";
import AdminPayments from "./AdminPayments.jsx";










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
import MyListings from "./MyListings.jsx";

// ====================================
// FIRST PHASE MODULES
// ====================================

import StudentFilters from "./StudentFilters.jsx";
import UserProfile from "./UserProfile.jsx";
import ListingApprovals from "./ListingApprovals.jsx";
import AdminUsers from "./AdminUsers.jsx";

// ====================================
// SECOND PHASE MODULES
// ====================================

import StudentFavourites from "./StudentFavourites.jsx";
import BoardingDetails from "./BoardingDetails.jsx";
import OwnerVerification from "./OwnerVerification.jsx";
import OwnerMessages from "./OwnerMessages.jsx";
import StudentAllListings from "./StudentAllListings.jsx";
import AdminReport from "./AdminReport.jsx";





// ====================================
// APPLICATION ROUTES
// ====================================

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>

        {/* PUBLIC ROUTES */}

        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        <Route
          path="/register"
          element={<Register />}
        />
         
        <Route path="/find-boardings" element={<SearchBoardings />} />
        <Route path="/all-listings" element={<AllListings />} />
        <Route path="/boarding/:id" element={<PublicBoardingDetails />} />
        <Route path="/about" element={<AboutContact />} />

        

<Route path="/test-owner-listing-plans" element={<OwnerListingPlans />} />


        <Route path="/test-owner-messages" element={<OwnerMessages />} />
        <Route path="/test-owner-reviews" element={<OwnerReviews />} />
        <Route path="/test-student-listings" element={<StudentAllListings />} />
        <Route path="/test-inbox" element={<StudentMessagesReviews />} />
        <Route path="/test-student-reports" element={<StudentReports />} />
        <Route path="/owner-payment" element={<RequireRole role="owner"><OwnerPayment /></RequireRole>} />
<Route path="/test-owner-payment" element={<OwnerPayment />} />
<Route path="/test-admin-report" element={<AdminReport />} />

        {/* STUDENT ROUTES */}

        <Route
          path="/student-home"
          element={
            <RequireRole role="student">
              <StudentHome />
            </RequireRole>
          }
        />

        <Route
          path="/test-student"
          element={<StudentHome />}
        />

        <Route
          path="/student-filters"
          element={
            <RequireRole role="student">
              <StudentFilters role="student" />
            </RequireRole>
          }
        />

        <Route
          path="/owner-filters"
          element={
            <RequireRole role="owner">
              <StudentFilters role="owner" />
            </RequireRole>
          }
        />

        <Route
          path="/test-owner-filters"
          element={<StudentFilters role="owner" />}
        />

        <Route
  path="/owner-plans"
  element={
    <RequireRole role="owner">
      <ListingPlans freeListingAvailable />
    </RequireRole>
  }
/>

<Route path="/admin-report" element={<RequireRole role="admin"><AdminReport /></RequireRole>} />

{/* real route: owners only */}
<Route
  path="/choose-plan"
  element={
    <RequireRole role="owner">
      <ChoosePlan />
    </RequireRole>
  }
/>

{/* test route: no login needed, remove before final submission */}
<Route path="/test-choose-plan" element={<ChoosePlan />} />
{/* Unguarded: for looking at the design only */}
<Route path="/test-owner-plans" element={<ListingPlans freeListingAvailable />} />

       <Route
  path="/owner-inquiries"
  element={
    <RequireRole role="owner">
      <InquiriesOccupancy />
    </RequireRole>
  }
/>

<Route
  path="/owner-messages"
  element={
    <RequireRole role="owner">
      <OwnerMessages />
    </RequireRole>
  }
/>

<Route
  path="/owner-reviews"
  element={
    <RequireRole role="owner">
      <OwnerReviews />
    </RequireRole>
  }
/>

<Route
  path="/owner-listing-plans"
  element={
    <RequireRole role="owner">
      <OwnerListingPlans />
    </RequireRole>
  }
/>
<Route
  path="/owner-billing"
  element={
    <RequireRole role="owner">
      <OwnerBilling />
    </RequireRole>
  }
/>
<Route path="/test-owner-billing" element={<OwnerBilling />} />
<Route
  path="/student-listings"
  element={
    <RequireRole role="student">
      <StudentAllListings />
    </RequireRole>
  }
/>
<Route
  path="/inbox"
  element={
    <RequireRole role="student">
      <StudentMessagesReviews />
    </RequireRole>
  }
/>

<Route
  path="/student-reports"
  element={
    <RequireRole role="student">
      <StudentReports role="student" />
    </RequireRole>
  }
/>

<Route
  path="/owner-reports"
  element={
    <RequireRole role="owner">
      <StudentReports role="owner" />
    </RequireRole>
  }
/>

<Route
  path="/test-owner-reports"
  element={<StudentReports role="owner" />}
/>







        <Route
          path="/student-profile"
          element={
            <RequireRole role="student">
              <UserProfile role="student" />
            </RequireRole>
          }
        />

        <Route
          path="/test-student-profile"
          element={<UserProfile role="student" />}
        />

        <Route
          path="/student-profile/edit"
          element={
            <RequireRole role="student">
              <UserProfile
                role="student"
                editMode
              />
            </RequireRole>
          }
        />

        <Route
          path="/test-student-profile/edit"
          element={
            <UserProfile
              role="student"
              editMode
            />
          }
        />

        <Route
          path="/favourites"
          element={
            <RequireRole role="student">
              <StudentFavourites />
            </RequireRole>
          }
        />

        {/* STUDENT BOARDING DETAILS */}

        <Route
          path="/boarding-details/:id"
          element={
            <RequireRole role="student">
              <BoardingDetails />
            </RequireRole>
          }
        />

        {/* OWNER ROUTES */}

        <Route
          path="/owner-home"
          element={
            <RequireRole role="owner">
              <OwnerHome />
            </RequireRole>
          }
        />

        <Route
          path="/test-owner"
          element={<OwnerHome />}
        />
 
        <Route path="/test-owner-inquiries" element={<InquiriesOccupancy />} />
        <Route
          path="/owner-profile"
          element={
            <RequireRole role="owner">
              <UserProfile role="owner" />
            </RequireRole>
          }
        />

        <Route
          path="/test-owner-profile"
          element={<UserProfile role="owner" />}
        />

        <Route
          path="/owner-profile/edit"
          element={
            <RequireRole role="owner">
              <UserProfile
                role="owner"
                editMode
              />
            </RequireRole>
          }
        />

        <Route
          path="/test-owner-profile/edit"
          element={
            <UserProfile
              role="owner"
              editMode
            />
          }
        />

        {/* NEW OWNER BOARDING DETAILS */}

        <Route
          path="/owner-boarding-details/:id"
          element={
            <RequireRole role="owner">
              <BoardingDetails />
            </RequireRole>
          }
        />

        {/* ADMIN ROUTES */}

        <Route
          path="/admin-dashboard"
          element={
            <RequireRole role="admin">
              <AdminDashboard />
            </RequireRole>
          }
        />

        <Route
          path="/test-admin-dashboard"
          element={<AdminDashboard />}
        />

        <Route
          path="/listing-approvals"
          element={
            <RequireRole role="admin">
              <ListingApprovals />
            </RequireRole>
          }
        />

        <Route
          path="/test-listing-approvals"
          element={<ListingApprovals />}
        />

        <Route
          path="/owner-verification"
          element={
            <RequireRole role="admin">
              <OwnerVerification />
            </RequireRole>
          }
        />

        <Route
          path="/test-owner-verification"
          element={<OwnerVerification />}
        />

        <Route
          path="/users"
          element={
            <RequireRole role="admin">
              <AdminUsers />
            </RequireRole>
          }
        />

        <Route
          path="/test-users"
          element={<AdminUsers />}
        />

        <Route
          path="/admin-payments"
          element={
            <RequireRole role="admin">
              <AdminPayments />
            </RequireRole>
          }
        />

        <Route
          path="/test-admin-payments"
          element={<AdminPayments />}
        />

        {/* SALHA'S CREATE LISTING */}

        <Route
          path="/create-listing"
          element={
            <RequireRole role="owner">
              <CreateListing />
            </RequireRole>
          }
        />

        <Route
          path="/test-create-listing"
          element={<CreateListing />}
        />

        {/* SALHA'S MY LISTINGS */}

        <Route
          path="/my-listings"
          element={
            <RequireRole role="owner">
              <MyListings />
            </RequireRole>
          }
        />

        <Route
          path="/test-my-listings"
          element={<MyListings />}
        />

        {/* SALHA'S EDIT LISTING */}

        <Route
          path="/edit-listing/:id"
          element={
            <RequireRole role="owner">
              <CreateListing />
            </RequireRole>
          }
        />

        <Route
          path="/test-edit-listing/:id"
          element={<CreateListing />}
        />

        {/* DEVELOPMENT TESTING ROUTES */}

        {import.meta.env.DEV && (
          <>
            <Route
              path="/test-student-filters"
              element={<StudentFilters />}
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
              path="/test-owner-boarding-details/:id"
              element={<BoardingDetails />}
            />
          </>
        )}

      </Routes>
    </BrowserRouter>
  </StrictMode>
);