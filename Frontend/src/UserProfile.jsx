import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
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
  FiCamera,
  FiTrash2,
} from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { ownerPlanApi, profileApi } from "./api.js";
import { getPlanState, selectDemoPlan } from "./ownerPlan.js";
import {
  getAvatar,
  saveAvatar,
  removeAvatar,
  fileToAvatarDataUrl,
} from "./avatarStorage.js";

const inputClass =
  "w-full rounded-xl border border-[#CFE0F5] bg-white px-3.5 py-2 text-sm text-[#1E3A5F] shadow-xs outline-none placeholder:text-[#7E99B8] focus:border-[#5B86C9] focus:ring-2 focus:ring-[#5B86C9]/20";

// Owner (navy) styles
const ownerInputClass =
  "w-full rounded-lg border border-[#C4C6CF] bg-white px-3.5 py-2.5 text-sm text-[#191C1E] outline-none placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]";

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

/* Round profile photo, or the user's initial when there is no photo */
function PhotoCircle({ src, initial, className = "h-24 w-24 text-3xl" }) {
  return src ? (
    <img
      src={src}
      alt="Profile"
      className={`shrink-0 rounded-full border border-[#C4C6CF]/60 object-cover ${className}`}
    />
  ) : (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full border border-[#C4C6CF]/60 bg-[#FDBF35] font-bold text-[#412D00] ${className}`}
    >
      {initial}
    </span>
  );
}

/* Photo with Upload / Remove buttons (used on the edit pages) */
function AvatarPicker({ src, initial, onPick, onRemove, error }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <PhotoCircle src={src} initial={initial} />
      <div className="flex items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#C4C6CF] px-3 py-1.5 text-xs font-semibold text-[#00152F] transition hover:bg-[#F2F4F7]">
          <FiCamera />
          {src ? "Change photo" : "Upload photo"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              onPick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {src && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-semibold text-[#93000A] transition hover:bg-[#FFDAD6]"
          >
            <FiTrash2 />
            Remove
          </button>
        )}
      </div>
      <p className="text-[11px] text-[#43474E]">JPG or PNG, up to 5MB</p>
      {error && <p className="text-xs font-semibold text-[#93000A]">{error}</p>}
    </div>
  );
}

/* Owner profile tile (navy design). Pass `value` for text, or children. */
function OwnerDetail({ icon: Icon, label, value, children }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#C4C6CF]/40 bg-[#F2F4F7] p-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C4C6CF]/40 bg-white text-[#00152F]">
        <Icon className="text-base" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#43474E]">
          {label}
        </p>
        {children ?? (
          <p className="mt-0.5 break-words text-sm font-semibold text-[#191C1E]">
            {value || "Not provided"}
          </p>
        )}
      </div>
    </div>
  );
}

export default function UserProfile({
  role = "student",
  editMode = false,
}) {
  const navigate = useNavigate();
  const routeLocation = useLocation();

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

  const plansPath = isTesting
    ? "/test-owner-listing-plans"
    : "/owner-listing-plans";

  const billingPath = isTesting
    ? "/test-owner-billing"
    : "/owner-billing";

  const paymentPath = isTesting
    ? "/test-owner-payment"
    : "/owner-payment";

  useEffect(() => {
    if (isTesting && !isStudent) {
      const demo = getPlanState();
      setProfile((prev) => ({
        ...prev,
        plan: demo.plan === "monthly" ? "Monthly Plan" : "Basic Plan",
        autoRenew: Boolean(demo.autoRenew),
        planEndsAt: demo.endsAt || null,
      }));
      return;
    }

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
  }, [role, isTesting, isStudent]);

  function updateField(field, value) {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  const [savedAvatar] = useState(() => getAvatar());
  // undefined = unchanged, "" = removed, string = newly chosen photo
  const [pendingAvatar, setPendingAvatar] = useState(undefined);
  const [avatarError, setAvatarError] = useState("");
  const avatarSrc = pendingAvatar !== undefined ? pendingAvatar : savedAvatar;

  async function pickAvatar(file) {
    if (!file) return;
    setAvatarError("");
    try {
      setPendingAvatar(await fileToAvatarDataUrl(file));
    } catch (err) {
      setAvatarError(err.message);
    }
  }

  const [planSaving, setPlanSaving] = useState(false);
  const [planNotice, setPlanNotice] = useState(null);

  // Change the listing plan straight from the profile page
  async function changePlan(planName) {
    if (planName === (profile.plan || "Basic Plan")) return;
    setPlanNotice(null);

    const planKey = planName.toLowerCase().includes("month") ? "monthly" : "basic";

    if (isTesting) {
      if (planKey === "monthly") {
        const cur = getPlanState();
        const hasPaidMonthly =
          cur.endsAt && new Date(cur.endsAt).getTime() > Date.now() && cur.credits >= 10;
        if (!hasPaidMonthly) {
          navigate(`${paymentPath}?plan=monthly`);
          return;
        }
      }
      selectDemoPlan(planKey);
      updateField("plan", planName);
      setPlanNotice({ type: "ok", text: `Plan changed to ${planName} (demo).` });
      return;
    }

    setPlanSaving(true);
    try {
      const res = await ownerPlanApi.selectPlan(planKey);
      if (res.requiresPayment) {
        navigate(`${paymentPath}?plan=${planKey}`);
        return;
      }
      const nextSummary = res.summary;
      setProfile((prev) => ({
        ...prev,
        plan: nextSummary?.planLabel || planName,
        selectedPlan: nextSummary?.selectedPlan || planKey,
        autoRenew: Boolean(nextSummary?.autoRenew),
        planEndsAt: nextSummary?.activeSubscription?.endDate || null,
      }));
      setPlanNotice({ type: "ok", text: res.message || `Your plan is now ${planName}.` });
    } catch (err) {
      setPlanNotice({
        type: "error",
        text: err.message || "Could not change your plan. Please try again.",
      });
    } finally {
      setPlanSaving(false);
    }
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

      if (pendingAvatar !== undefined) {
        if (pendingAvatar) saveAvatar(pendingAvatar);
        else removeAvatar();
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

  const basicPrice = Number(profile.plans?.basic?.price ?? 1500);
  const monthlyPrice = Number(profile.plans?.monthly?.price ?? 5000);
  const planOptions = ["Basic Plan", "Monthly Plan"];
  const planDetails = {
    "Basic Plan": {
      price: `Rs. ${basicPrice.toLocaleString()}`,
      unit: "/ Ad",
      features: [
        "Pay per listing when publishing (2nd listing onward)",
        "First listing is always free",
        "7 days featured placement per listing",
      ],
    },
    "Monthly Plan": {
      price: `Rs. ${monthlyPrice.toLocaleString()}`,
      unit: "/ month",
      features: [
        "No per-listing fees while active",
        "Auto-renews monthly until you switch plans",
        "Featured listing & priority support",
      ],
    },
  };

  const isVerified =
    profile.verificationStatus === "verified" || profile.verified;
  const isRejected = profile.verificationStatus === "rejected";

  if (editMode && isStudent) {
    const labelClass = "flex flex-col gap-1.5 text-xs font-semibold text-[#191C1E]";

    return (
      <DashboardLayout role="student">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#191C1E]">
              Student Profile
            </h1>
          </div>

          <form
            onSubmit={saveProfile}
            className="flex flex-col gap-6 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm md:p-8"
          >
            <div className="flex items-center justify-between border-b border-[#C4C6CF]/40 pb-4">
              <h2 className="text-lg font-semibold text-[#191C1E]">
                Edit Student Details
              </h2>
              <button
                type="button"
                onClick={() => navigate(profilePath)}
                className="text-xs font-semibold text-[#43474E] hover:text-[#191C1E]"
              >
                Cancel
              </button>
            </div>

            <AvatarPicker
              src={avatarSrc}
              initial={(profile.name || "S").charAt(0).toUpperCase()}
              onPick={pickAvatar}
              onRemove={() => setPendingAvatar("")}
              error={avatarError}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                Full Name
                <input
                  required
                  value={profile.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className={ownerInputClass}
                />
              </label>

              <label className={labelClass}>
                Age
                <input
                  type="number"
                  min="16"
                  max="100"
                  placeholder="Enter your age"
                  value={profile.age}
                  onChange={(e) => updateField("age", e.target.value)}
                  className={ownerInputClass}
                />
              </label>

              <label className={labelClass}>
                Email
                <input
                  required
                  type="email"
                  value={profile.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className={ownerInputClass}
                />
              </label>

              <label className={labelClass}>
                Phone
                <input
                  required
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  className={ownerInputClass}
                />
              </label>

              <label className={labelClass}>
                University
                <select
                  value={profile.university}
                  onChange={(e) => updateField("university", e.target.value)}
                  className={ownerInputClass}
                >
                  <option value="">Select University</option>
                  {universities.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </label>

              <label className={labelClass}>
                Year of Study
                <select
                  value={profile.year}
                  onChange={(e) => updateField("year", e.target.value)}
                  className={ownerInputClass}
                >
                  <option value="">Select Year</option>
                  {["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"].map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </label>

              <label className={`${labelClass} sm:col-span-2`}>
                Faculty
                <select
                  value={profile.faculty}
                  onChange={(e) => updateField("faculty", e.target.value)}
                  className={ownerInputClass}
                >
                  <option value="">Select Faculty</option>
                  {faculties.map((faculty) => (
                    <option key={faculty} value={faculty}>{faculty}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => navigate(profilePath)}
                className="rounded-full border border-[#C4C6CF] px-4 py-2 text-sm font-semibold text-[#191C1E] transition hover:bg-[#F2F4F7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-full bg-[#00152F] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0F2A4A]"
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

  if (editMode) {
    // Student keeps the light-blue style; owner uses the navy style
    const field = isStudent ? inputClass : ownerInputClass;
    const labelClass = isStudent
      ? "mb-1 block text-xs font-bold text-[#4B6B94]"
      : "mb-1 block text-xs font-semibold text-[#43474E]";

    return (
      <DashboardLayout role={role}>
        <div className="mx-auto max-w-4xl">
          <div className="mb-5">
            <h1
              className={
                isStudent
                  ? "text-xl font-extrabold text-[#1E3A5F] md:text-2xl"
                  : "text-xl font-semibold text-[#191C1E]"
              }
            >
              Edit Profile
            </h1>
            {!isStudent && (
              <p className="text-xs text-[#43474E]">
                Keep your contact details up to date
              </p>
            )}
          </div>

          <form
            onSubmit={saveProfile}
            className={`grid gap-6 p-5 md:p-7 lg:grid-cols-[200px_1fr] ${
              isStudent
                ? "glass-panel rounded-2xl"
                : "rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm"
            }`}
          >
            {/* LEFT SIDE */}
            <div
              className={`flex flex-col items-center gap-3 pt-2 lg:pr-6 ${
                isStudent
                  ? "border-[#DCE8F8] lg:border-r"
                  : "border-[#C4C6CF]/40 lg:border-r"
              }`}
            >
              {isStudent ? (
                <ProfileAvatar />
              ) : (
                <AvatarPicker
                  src={avatarSrc}
                  initial={(profile.name || "O").charAt(0).toUpperCase()}
                  onPick={pickAvatar}
                  onRemove={() => setPendingAvatar("")}
                  error={avatarError}
                />
              )}

              <h2
                className={`text-center text-base ${
                  isStudent
                    ? "font-bold text-[#1E3A5F]"
                    : "font-semibold text-[#191C1E]"
                }`}
              >
                {profile.name || "User"}
              </h2>

              <p
                className={
                  isStudent
                    ? "rounded-full border border-[#CFE0F5] bg-[#EAF3FC] px-3 py-0.5 text-[11px] font-bold text-[#4C75B5]"
                    : "rounded-full bg-[#F2F4F7] px-3 py-1 text-xs font-semibold text-[#43474E]"
                }
              >
                {isStudent ? "Registered Student" : "Boarding Owner"}
              </p>

              <button
                type="button"
                onClick={() => navigate(profilePath)}
                className={
                  isStudent
                    ? "glass-subtle mt-1 flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-[#4C75B5] transition hover:bg-[#EAF3FC]"
                    : "mt-1 flex items-center gap-1.5 rounded-lg border border-[#C4C6CF] px-4 py-2 text-xs font-semibold text-[#00152F] transition hover:bg-[#F2F4F7]"
                }
              >
                <FiX />
                Cancel
              </button>
            </div>

            {/* RIGHT SIDE */}
            <div className="space-y-3.5">
              <div>
                <label className={labelClass}>Full Name</label>

                <input
                  required
                  value={profile.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className={field}
                />
              </div>

              {isStudent && (
                <div>
                  <label className={labelClass}>Age</label>

                  <input
                    type="number"
                    min="16"
                    max="100"
                    placeholder="Enter your age"
                    value={profile.age}
                    onChange={(e) => updateField("age", e.target.value)}
                    className={field}
                  />
                </div>
              )}

              <div>
                <label className={labelClass}>Email</label>

                <input
                  required
                  type="email"
                  value={profile.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className={field}
                />
              </div>

              <div>
                <label className={labelClass}>Phone</label>

                <input
                  required
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  className={field}
                />
              </div>

              {isStudent ? (
                <>
                  <div>
                    <label className={labelClass}>University</label>

                    <select
                      value={profile.university}
                      onChange={(e) => updateField("university", e.target.value)}
                      className={field}
                    >
                      <option value="">Select University</option>
                      {universities.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Year of Study</label>

                    <select
                      value={profile.year}
                      onChange={(e) => updateField("year", e.target.value)}
                      className={field}
                    >
                      <option value="">Select Year</option>
                      {["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"].map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Faculty</label>

                    <select
                      value={profile.faculty}
                      onChange={(e) => updateField("faculty", e.target.value)}
                      className={field}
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
                    <label className={labelClass}>NIC Number</label>

                    <input
                      required
                      value={profile.nic}
                      onChange={(e) => updateField("nic", e.target.value)}
                      className={field}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Location</label>

                    <input
                      placeholder="Enter your location"
                      value={profile.location}
                      onChange={(e) => updateField("location", e.target.value)}
                      className={field}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Listing Plan</label>

                    <select
                      value={profile.plan || "Basic Plan"}
                      onChange={(e) => updateField("plan", e.target.value)}
                      className={field}
                    >
                      {[
                        ...planOptions,
                        ...(profile.plan && !planOptions.includes(profile.plan)
                          ? [profile.plan]
                          : []),
                      ].map((plan) => (
                        <option key={plan} value={plan}>
                          {plan}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <button
                type="submit"
                className={
                  isStudent
                    ? "mt-3 flex items-center gap-1.5 rounded-xl bg-[#5B86C9] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#4C75B5]"
                    : "mt-3 flex items-center gap-1.5 rounded-lg bg-[#00152F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0F2A4A]"
                }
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
    const initial = (profile.name || "S").charAt(0).toUpperCase();

    return (
      <DashboardLayout role="student">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-xl font-semibold text-[#191C1E]">
                Student Profile
              </h1>
            </div>
            {routeLocation.state?.updated && (
              <span className="shrink-0 rounded-full bg-[#DCFCE7] px-3 py-1.5 text-xs font-semibold text-[#14532D]">
                Profile updated successfully
              </span>
            )}
          </div>

          <section className="rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm md:p-8">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="flex flex-col items-center gap-2 py-2 text-center lg:col-span-4 lg:border-r lg:border-[#C4C6CF]/40 lg:pr-8">
                <PhotoCircle src={avatarSrc} initial={initial} />
                <h2 className="mt-1 text-xl font-semibold text-[#191C1E]">
                  {profile.name || "Student"}
                </h2>
                <span className="rounded-full border border-[#C4C6CF]/50 bg-[#F2F4F7] px-3.5 py-1 text-xs font-semibold text-[#00152F]">
                  Registered Student
                </span>
                <Link
                  to={editPath}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#00152F] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0F2A4A]"
                >
                  <FiEdit2 />
                  Edit Profile
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
                <OwnerDetail icon={FiUser} label="Full Name" value={profile.name} />
                <OwnerDetail icon={FiUser} label="Age" value={profile.age} />
                <OwnerDetail icon={FiMail} label="Email" value={profile.email} />
                <OwnerDetail icon={FiPhone} label="Phone" value={profile.phone} />
                <OwnerDetail icon={FiMapPin} label="University" value={profile.university} />
                <OwnerDetail icon={FiFileText} label="Year of Study" value={profile.year} />
                <OwnerDetail icon={FiFileText} label="Faculty" value={profile.faculty} />
              </div>
            </div>
          </section>
        </div>
      </DashboardLayout>
    );
  }

  const planName = profile.plan || "Basic Plan";
  const details = planDetails[planName];

  return (
    <DashboardLayout role="owner">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#191C1E]">
              Owner Profile &amp; Verification
            </h1>
            <p className="text-xs text-[#43474E]">
              Keep your contact details and active subscription up to date
            </p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
              isVerified
                ? "bg-[#DCFCE7] text-[#14532D]"
                : isRejected
                ? "bg-[#FFDAD6] text-[#93000A]"
                : "bg-[#FEF3C7] text-[#78350F]"
            }`}
          >
            <FiCheckCircle />
            {isVerified
              ? "NIC Verified"
              : isRejected
              ? "Not Verified"
              : "Verification Pending"}
          </span>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Profile card */}
          <section className="grid grid-cols-1 items-center gap-6 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm md:grid-cols-12 lg:col-span-8">
            <div className="flex flex-col items-center gap-3 text-center md:col-span-3">
              <PhotoCircle
                src={avatarSrc}
                initial={(profile.name || "O").charAt(0).toUpperCase()}
                className="h-20 w-20 text-2xl"
              />
              <h2 className="text-lg font-semibold text-[#191C1E]">
                {profile.name || "Owner"}
              </h2>
              <span className="rounded-full bg-[#F2F4F7] px-3 py-1 text-xs font-semibold text-[#43474E]">
                Boarding Owner
              </span>
              <Link
                to={editPath}
                className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#00152F] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0F2A4A]"
              >
                <FiEdit2 />
                Edit Profile
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-9">
              <OwnerDetail icon={FiUser} label="Name" value={profile.name} />
              <OwnerDetail
                icon={FiCreditCard}
                label="NIC Number"
                value={profile.nic}
              />
              <OwnerDetail icon={FiMail} label="Email" value={profile.email} />

              <OwnerDetail icon={FiCheckCircle} label="Verified Status">
                <span
                  className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isVerified
                      ? "bg-[#DCFCE7] text-[#14532D]"
                      : isRejected
                      ? "bg-[#FFDAD6] text-[#93000A]"
                      : "bg-[#FEF3C7] text-[#78350F]"
                  }`}
                >
                  {isVerified
                    ? "Verified"
                    : isRejected
                    ? "Not Verified"
                    : "Pending"}
                </span>
              </OwnerDetail>

              <OwnerDetail icon={FiPhone} label="Phone" value={profile.phone} />

              <OwnerDetail icon={FiFileText} label="Listing Plan">
                <span className="mt-1 inline-flex rounded-full border border-[#C4C6CF]/60 bg-white px-2.5 py-0.5 text-xs font-semibold text-[#00152F]">
                  {planName}
                </span>
              </OwnerDetail>

              <OwnerDetail
                icon={FiMapPin}
                label="Location"
                value={profile.location}
              />
            </div>
          </section>

          {/* Active plan card */}
          <aside className="flex flex-col gap-4 rounded-xl bg-[#00152F] p-6 text-white lg:col-span-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#F7D878]">
                Active Plan
              </span>
              <span className="rounded bg-[#FDBF35] px-2 py-0.5 text-xs font-semibold text-[#412D00]">
                Active
              </span>
            </div>
            <div>
              <h2 className="text-lg font-semibold">{planName}</h2>
              {details && (
                <p className="mt-1 text-base font-bold tabular-nums text-[#F7D878]">
                  {details.price}{" "}
                  <span className="text-xs font-normal text-[#D4E3FF]">
                    {details.unit}
                  </span>
                </p>
              )}
            </div>
            {details && (
              <ul className="flex flex-col gap-2 border-t border-[#0F2A4A] pt-3 text-xs text-[#D4E3FF]">
                {details.features.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <FiCheckCircle className="text-sm text-[#F7D878]" />
                    {item}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-col gap-2 border-t border-[#0F2A4A] pt-3">
              <p className="text-xs font-semibold text-[#F7D878]">
                Change plan
              </p>
              <div className="grid grid-cols-2 gap-2">
                {planOptions.map((option) => {
                  const selected = option === planName;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => changePlan(option)}
                      disabled={planSaving}
                      aria-pressed={selected}
                      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                        selected
                          ? "border-[#FDBF35] bg-[#FDBF35] text-[#412D00]"
                          : "border-[#0F2A4A] bg-[#0F2A4A] text-[#D4E3FF] hover:text-white"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
              {planNotice && (
                <p
                  role="status"
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                    planNotice.type === "ok"
                      ? "bg-[#DCFCE7] text-[#14532D]"
                      : "bg-[#FFDAD6] text-[#93000A]"
                  }`}
                >
                  {planNotice.text}
                </p>
              )}
            </div>
            <div className="mt-2 flex flex-col gap-2">
              <Link
                to={plansPath}
                className="rounded-lg bg-[#FDBF35] py-2.5 text-center text-sm font-semibold text-[#412D00] transition hover:bg-[#F7D878]"
              >
                Manage Listing Plans
              </Link>
              <Link
                to={billingPath}
                className="rounded-lg border border-[#F7D878]/50 py-2 text-center text-xs font-semibold text-[#F7D878] transition hover:bg-[#0F2A4A]"
              >
                Manage Billing Details
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}