import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiUser,
  FiEdit2,
  FiMail,
  FiPhone,
  FiMapPin,
  FiCheckCircle,
  FiCreditCard,
  FiFileText,
  FiSave,
  FiX,
} from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { profileApi } from "./api.js";

const inputClass =
  "w-full rounded-xl border border-blue-200/80 bg-white px-4 py-3 text-slate-900 shadow-xs outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25";

function getInitialProfile(role) {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user"));
  } catch {}

  if (role === "student") {
    return {
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone || "",
      age: "",
      university: "",
      year: "",
      faculty: "",
    };
  }

  return {
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    nic: "",
    location: "",
    verified: false,
    verificationStatus: "pending",
    plan: "Basic Plan",
  };
}

function ProfileAvatar({ size = "large" }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 shadow-lg shadow-blue-500/20 ring-4 ring-blue-100 ${
        size === "large" ? "h-24 w-24" : "h-20 w-20"
      }`}
    >
      <FiUser className="text-4xl text-white" />
    </div>
  );
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="glass-subtle flex items-start gap-3.5 rounded-2xl p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-xs">
        <Icon className="text-lg" />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700/80">
          {label}
        </p>

        <p className="mt-0.5 break-words text-base font-bold text-slate-900">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}

export default function UserProfile({
  role = "student",
  editMode = false,
}) {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(() =>
    getInitialProfile(role)
  );

  const isStudent = role === "student";

  const isTesting =
    window.location.pathname.startsWith("/test-");

  const profilePath = isTesting
    ? `/test-${role}-profile`
    : `/${role}-profile`;

  const editPath = isTesting
    ? `/test-${role}-profile/edit`
    : `/${role}-profile/edit`;

  useEffect(() => {
    let mounted = true;
    profileApi
      .get()
      .then((data) => {
        if (mounted && data) {
          setProfile((prev) => ({
            ...prev,
            ...data,
          }));
        }
      })
      .catch((err) => {
        console.warn("Could not fetch profile from backend:", err);
      });

    return () => {
      mounted = false;
    };
  }, [role]);

  function updateField(field, value) {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function saveProfile(e) {
    e.preventDefault();

    try {
      const updated = await profileApi.update(profile);
      if (updated) {
        setProfile((prev) => ({ ...prev, ...updated }));
        try {
          const user = JSON.parse(localStorage.getItem("user")) || {};
          user.name = updated.name;
          user.email = updated.email;
          user.phone = updated.phone;
          localStorage.setItem("user", JSON.stringify(user));
        } catch {}
      }

      navigate(profilePath, {
        state: { updated: true },
      });
    } catch (err) {
      alert(err.message || "Failed to update profile. Please try again.");
    }
  }

  const universities = [
    "University of Sri Jayewardenepura",
    "University of Colombo",
    "University of Moratuwa",
    "University of Kelaniya",
    "University of Peradeniya",
    "University of Ruhuna",
    "Other",
  ];

  const faculties = [
    "Faculty of Computing",
    "Faculty of Engineering",
    "Faculty of Management Studies and Commerce",
    "Faculty of Applied Sciences",
    "Faculty of Humanities and Social Sciences",
    "Faculty of Medicine",
    "Other",
  ];

  if (editMode) {
    return (
      <DashboardLayout role={role}>
        <div className="mx-auto max-w-5xl">
          <div className="mb-8">
            <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
              Account Settings
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
              Edit{" "}
              <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
                Profile
              </span>
            </h1>
          </div>

          <form
            onSubmit={saveProfile}
            className="glass-panel grid gap-10 rounded-3xl p-6 md:p-10 lg:grid-cols-[240px_1fr]"
          >
            {/* LEFT SIDE */}
            <div className="flex flex-col items-center gap-4 border-blue-100 pt-3 lg:border-r lg:pr-8">
              <ProfileAvatar />

              <h2 className="text-center text-xl font-bold text-slate-900">
                {profile.name || "User"}
              </h2>

              <p className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-700">
                {isStudent ? "Registered Student" : "Boarding Owner"}
              </p>

              <button
                type="button"
                onClick={() => navigate(profilePath)}
                className="glass-subtle mt-2 flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-blue-800 transition hover:bg-blue-100"
              >
                <FiX />
                Cancel
              </button>
            </div>

            {/* RIGHT SIDE */}
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-700">
                  Full Name
                </label>

                <input
                  required
                  value={profile.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className={inputClass}
                />
              </div>

              {isStudent && (
                <div>
                  <label className="mb-1.5 block text-sm font-bold text-slate-700">
                    Age
                  </label>

                  <input
                    type="number"
                    min="16"
                    max="100"
                    placeholder="Enter your age"
                    value={profile.age}
                    onChange={(e) => updateField("age", e.target.value)}
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-700">
                  Email
                </label>

                <input
                  required
                  type="email"
                  value={profile.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-700">
                  Phone
                </label>

                <input
                  required
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  className={inputClass}
                />
              </div>

              {isStudent ? (
                <>
                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-slate-700">
                      University
                    </label>

                    <select
                      value={profile.university}
                      onChange={(e) => updateField("university", e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select University</option>
                      {universities.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-slate-700">
                      Year of Study
                    </label>

                    <select
                      value={profile.year}
                      onChange={(e) => updateField("year", e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select Year</option>
                      {["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"].map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-slate-700">
                      Faculty
                    </label>

                    <select
                      value={profile.faculty}
                      onChange={(e) => updateField("faculty", e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select Faculty</option>
                      {faculties.map((faculty) => (
                        <option key={faculty} value={faculty}>{faculty}</option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-slate-700">
                      NIC Number
                    </label>

                    <input
                      required
                      value={profile.nic}
                      onChange={(e) => updateField("nic", e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-slate-700">
                      Location
                    </label>

                    <input
                      placeholder="Enter your location"
                      value={profile.location}
                      onChange={(e) => updateField("location", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="mt-4 flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
              >
                <FiSave />
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </DashboardLayout>
    );
  }

  if (isStudent) {
    return (
      <DashboardLayout role="student">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8">
            <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
              Student Account
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
              My{" "}
              <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
                Profile
              </span>
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              View and manage your student information.
            </p>
          </div>

          <div className="glass-panel overflow-hidden rounded-3xl">
            <div className="grid gap-8 p-7 md:grid-cols-[240px_1fr] md:p-9">
              <div className="flex flex-col items-center gap-4 border-blue-100 md:border-r md:pr-8">
                <ProfileAvatar />

                <h2 className="text-center text-2xl font-bold text-slate-900">
                  {profile.name || "Student"}
                </h2>

                <p className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-700">
                  Registered Student
                </p>

                <Link
                  to={editPath}
                  className="mt-2 flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
                >
                  <FiEdit2 />
                  Edit Profile
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Detail icon={FiUser} label="Full Name" value={profile.name} />
                <Detail icon={FiUser} label="Age" value={profile.age} />
                <Detail icon={FiMail} label="Email" value={profile.email} />
                <Detail icon={FiPhone} label="Phone" value={profile.phone} />
                <Detail icon={FiMapPin} label="University" value={profile.university} />
                <Detail icon={FiFileText} label="Year of Study" value={profile.year} />
                <Detail icon={FiFileText} label="Faculty" value={profile.faculty} />
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="owner">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Owner Account
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            My{" "}
            <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
              Profile
            </span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View and manage your profile information.
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-7 md:p-9">
          <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
            <div className="flex flex-col items-center justify-center gap-4 border-blue-100 lg:border-r lg:pr-8">
              <ProfileAvatar />

              <h2 className="text-center text-2xl font-bold text-slate-900">
                {profile.name || "Owner"}
              </h2>

              <p className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-700">
                Boarding Owner
              </p>

              <Link
                to={editPath}
                className="mt-2 flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
              >
                <FiEdit2 />
                Edit Profile
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Detail icon={FiUser} label="Name" value={profile.name} />
              <Detail icon={FiCreditCard} label="NIC Number" value={profile.nic} />
              <Detail icon={FiMail} label="Email" value={profile.email} />

              <div className="glass-subtle flex items-start gap-3.5 rounded-2xl p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-xs">
                  <FiCheckCircle className="text-lg" />
                </div>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700/80">
                    Verified Status
                  </p>
                  <span
                    className={`mt-1.5 inline-block rounded-full border px-3.5 py-1 text-xs font-bold ${
                      profile.verificationStatus === "verified" || profile.verified
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : profile.verificationStatus === "rejected"
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-blue-200 bg-white text-blue-700"
                    }`}
                  >
                    {profile.verificationStatus === "verified" || profile.verified
                      ? "Verified"
                      : profile.verificationStatus === "rejected"
                      ? "Not Verified"
                      : "Pending"}
                  </span>
                </div>
              </div>

              <Detail icon={FiPhone} label="Phone" value={profile.phone} />

              <div className="glass-subtle flex items-start gap-3.5 rounded-2xl p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-xs">
                  <FiFileText className="text-lg" />
                </div>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700/80">
                    Listing Plan
                  </p>
                  <span className="mt-1.5 inline-block rounded-full border border-sky-200 bg-white px-3.5 py-1 text-xs font-bold text-sky-700">
                    {profile.plan || "Basic Plan"}
                  </span>
                </div>
              </div>

              <Detail icon={FiMapPin} label="Location" value={profile.location} />
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
