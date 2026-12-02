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
  "w-full rounded-xl border border-[#CFE0F5] bg-white px-3.5 py-2 text-sm text-[#1E3A5F] shadow-xs outline-none placeholder:text-[#7E99B8] focus:border-[#5B86C9] focus:ring-2 focus:ring-[#5B86C9]/20";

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
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#5B86C9] shadow-sm ring-4 ring-[#DCE8F8] ${
        size === "large" ? "h-16 w-16" : "h-14 w-14"
      }`}
    >
      <FiUser className="text-2xl text-white" />
    </div>
  );
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="glass-subtle flex items-start gap-3 rounded-xl p-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#5B86C9] shadow-xs">
        <Icon className="text-sm" />
      </div>

      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5B7A9F]">
          {label}
        </p>

        <p className="mt-0.5 break-words text-xs font-bold text-[#1E3A5F]">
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
        <div className="mx-auto max-w-4xl">
          <div className="mb-5">
            <h1 className="text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
              Edit Profile
            </h1>
          </div>

          <form
            onSubmit={saveProfile}
            className="glass-panel grid gap-6 rounded-2xl p-5 md:p-7 lg:grid-cols-[200px_1fr]"
          >
            {/* LEFT SIDE */}
            <div className="flex flex-col items-center gap-3 border-[#DCE8F8] pt-2 lg:border-r lg:pr-6">
              <ProfileAvatar />

              <h2 className="text-center text-base font-bold text-[#1E3A5F]">
                {profile.name || "User"}
              </h2>

              <p className="rounded-full border border-[#CFE0F5] bg-[#EAF3FC] px-3 py-0.5 text-[11px] font-bold text-[#4C75B5]">
                {isStudent ? "Registered Student" : "Boarding Owner"}
              </p>

              <button
                type="button"
                onClick={() => navigate(profilePath)}
                className="glass-subtle mt-1 flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-[#4C75B5] transition hover:bg-[#EAF3FC]"
              >
                <FiX />
                Cancel
              </button>
            </div>

            {/* RIGHT SIDE */}
            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4B6B94]">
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
                  <label className="mb-1 block text-xs font-bold text-[#4B6B94]">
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
                <label className="mb-1 block text-xs font-bold text-[#4B6B94]">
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
                <label className="mb-1 block text-xs font-bold text-[#4B6B94]">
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
                    <label className="mb-1 block text-xs font-bold text-[#4B6B94]">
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
                    <label className="mb-1 block text-xs font-bold text-[#4B6B94]">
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
                    <label className="mb-1 block text-xs font-bold text-[#4B6B94]">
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
                    <label className="mb-1 block text-xs font-bold text-[#4B6B94]">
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
                    <label className="mb-1 block text-xs font-bold text-[#4B6B94]">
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
                className="mt-3 flex items-center gap-1.5 rounded-xl bg-[#5B86C9] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#4C75B5]"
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
        <div className="mx-auto max-w-4xl">
          <div className="mb-5">
            <h1 className="text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
              My Profile
            </h1>
          </div>

          <div className="glass-panel overflow-hidden rounded-2xl">
            <div className="grid gap-6 p-5 md:grid-cols-[200px_1fr] md:p-7">
              <div className="flex flex-col items-center gap-3 border-[#DCE8F8] md:border-r md:pr-6">
                <ProfileAvatar />

                <h2 className="text-center text-lg font-bold text-[#1E3A5F]">
                  {profile.name || "Student"}
                </h2>

                <p className="rounded-full border border-[#CFE0F5] bg-[#EAF3FC] px-3 py-0.5 text-[11px] font-bold text-[#4C75B5]">
                  Registered Student
                </p>

                <Link
                  to={editPath}
                  className="mt-1 flex items-center gap-1.5 rounded-xl bg-[#5B86C9] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#4C75B5]"
                >
                  <FiEdit2 />
                  Edit Profile
                </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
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
      <div className="mx-auto max-w-5xl">
        <div className="mb-5">
          <h1 className="text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
            My Profile
          </h1>
        </div>

        <div className="glass-panel rounded-2xl p-5 md:p-7">
          <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
            <div className="flex flex-col items-center justify-center gap-3 border-[#DCE8F8] lg:border-r lg:pr-6">
              <ProfileAvatar />

              <h2 className="text-center text-lg font-bold text-[#1E3A5F]">
                {profile.name || "Owner"}
              </h2>

              <p className="rounded-full border border-[#CFE0F5] bg-[#EAF3FC] px-3 py-0.5 text-[11px] font-bold text-[#4C75B5]">
                Boarding Owner
              </p>

              <Link
                to={editPath}
                className="mt-1 flex items-center gap-1.5 rounded-xl bg-[#5B86C9] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#4C75B5]"
              >
                <FiEdit2 />
                Edit Profile
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Detail icon={FiUser} label="Name" value={profile.name} />
              <Detail icon={FiCreditCard} label="NIC Number" value={profile.nic} />
              <Detail icon={FiMail} label="Email" value={profile.email} />

              <div className="glass-subtle flex items-start gap-3 rounded-xl p-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#5B86C9] shadow-xs">
                  <FiCheckCircle className="text-sm" />
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5B7A9F]">
                    Verified Status
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      profile.verificationStatus === "verified" || profile.verified
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : profile.verificationStatus === "rejected"
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-[#CFE0F5] bg-[#EAF3FC] text-[#4C75B5]"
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

              <div className="glass-subtle flex items-start gap-3 rounded-xl p-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#5B86C9] shadow-xs">
                  <FiFileText className="text-sm" />
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5B7A9F]">
                    Listing Plan
                  </p>
                  <span className="mt-1 inline-block rounded-full border border-[#CFE0F5] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#4C75B5]">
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
