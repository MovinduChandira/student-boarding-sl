import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  MdPersonOutline, MdMailOutline, MdPhone, MdBadge, MdLockOutline, MdLockReset,
  MdVisibility, MdVisibilityOff, MdSchool, MdApartment,
} from "react-icons/md";
import PublicLayout from "./PublicLayout";
import { homeFor } from "./roles.js";
import { authApi } from "./api.js";

const roles = [
  { value: "student", label: "Student", Icon: MdSchool },
  { value: "owner", label: "Boarding Owner", Icon: MdApartment },
];

const inputClass =
  "w-full rounded border border-[#C4C6CF] bg-white py-2.5 pl-10 pr-3.5 text-base text-[#191C1E] outline-none placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]";
const labelClass = "mb-1.5 block text-sm font-semibold text-[#191C1E]";
const iconClass = "absolute left-3 text-xl text-[#43474E]";

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const queryRole = searchParams.get("role");
  const stateRole = location.state?.role;
  const routeRole =
    queryRole === "owner" || stateRole === "owner"
      ? "owner"
      : queryRole === "student" || stateRole === "student"
        ? "student"
        : null;
  const initialRole = routeRole || "student";
  // Same form data as before: this is exactly what is sent to the server.
  const [form, setForm] = useState({ role: initialRole, name: "", email: "", phone: "", nic: "", password: "" });
  const [prevRouteRole, setPrevRouteRole] = useState(routeRole);
  if (routeRole !== prevRouteRole) {
    setPrevRouteRole(routeRole);
    if (routeRole) {
      setForm((prev) => ({ ...prev, role: routeRole }));
    }
  }
  const [confirm, setConfirm] = useState(""); // checked in the browser only, never sent
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  // Registration logic: unchanged apart from the confirm-password check at the top.
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    if (form.password !== confirm) {
      setFieldErrors({ confirm: "Passwords do not match. Please re-enter." });
      return;
    }
    setLoading(true);
    try {
      const payload = { ...form };
      if (form.role !== "owner") delete payload.nic;
      const { user } = await authApi.register(payload);
      localStorage.setItem("user", JSON.stringify(user));
      // New owners start on the plans page (free-listing popup). Everyone else: unchanged.
      if (user.role === "owner") navigate("/owner-listing-plans");
      else navigate(homeFor[user.role]);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.errors || {});
    } finally {
      setLoading(false);
    }
  };

  const fieldError = (name) =>
    fieldErrors[name] ? (
      <span className="mt-1 block text-xs font-medium text-rose-600">{fieldErrors[name]}</span>
    ) : null;

  return (
    <PublicLayout minimal>
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#F7F9FC] px-4 py-12">
        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-md flex-col gap-6 rounded-lg border border-[#C4C6CF]/60 bg-white p-8 shadow-md"
        >
          <div>
            <h1 className="text-2xl font-bold text-[#191C1E]">Create Your Boarding.lk Account</h1>
            <p className="mt-1 text-[#43474E]">Register as a university student or boarding owner near campus.</p>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-[#191C1E]">I am registering as a</legend>
            <div className="grid grid-cols-2 gap-2">
              {roles.map(({ value, label, Icon }) => {
                const active = form.role === value;
                return (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded px-3 py-2 text-sm font-semibold transition ${
                      active
                        ? "border-2 border-[#00152F] bg-[#00152F] text-white shadow-sm"
                        : "border border-[#C4C6CF] bg-white text-[#43474E] hover:bg-[#F2F4F7]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={value}
                      checked={active}
                      onChange={update("role")}
                      className="sr-only"
                    />
                    <Icon className="text-xl" aria-hidden="true" />
                    {label}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="reg-name" className={labelClass}>Full Name</label>
              <div className="relative flex items-center">
                <MdPersonOutline className={iconClass} aria-hidden="true" />
                <input id="reg-name" type="text" value={form.name} onChange={update("name")} required autoComplete="name" placeholder="Kavinda Perera" className={inputClass} />
              </div>
              {fieldError("name")}
            </div>

            <div>
              <label htmlFor="reg-email" className={labelClass}>Email Address</label>
              <div className="relative flex items-center">
                <MdMailOutline className={iconClass} aria-hidden="true" />
                <input id="reg-email" type="email" value={form.email} onChange={update("email")} required autoComplete="email" placeholder="you@sjp.ac.lk" className={inputClass} />
              </div>
              {fieldError("email")}
            </div>

            <div>
              <label htmlFor="reg-phone" className={labelClass}>Phone Number</label>
              <div className="relative flex items-center">
                <MdPhone className={iconClass} aria-hidden="true" />
                <input id="reg-phone" type="tel" value={form.phone} onChange={update("phone")} required autoComplete="tel" placeholder="07XXXXXXXX" className={inputClass} />
              </div>
              {fieldError("phone")}
            </div>

            {form.role === "owner" && (
              <div>
                <label htmlFor="reg-nic" className={labelClass}>NIC Number</label>
                <div className="relative flex items-center">
                  <MdBadge className={iconClass} aria-hidden="true" />
                  <input
                    id="reg-nic"
                    type="text"
                    value={form.nic}
                    onChange={update("nic")}
                    required
                    placeholder="200012345678 or 991234567V"
                    pattern="^(\d{9}[VvXx]|\d{12})$"
                    title="12 digits, or 9 digits followed by V or X"
                    className={inputClass}
                  />
                </div>
                {fieldError("nic")}
              </div>
            )}

            <div>
              <label htmlFor="reg-password" className={labelClass}>Create Password</label>
              <div className="relative flex items-center">
                <MdLockOutline className={iconClass} aria-hidden="true" />
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={update("password")}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 text-xl text-[#43474E] hover:text-[#00152F]"
                >
                  {showPassword ? <MdVisibilityOff /> : <MdVisibility />}
                </button>
              </div>
              {fieldError("password")}
            </div>

            <div>
              <label htmlFor="reg-confirm" className={labelClass}>Confirm Password</label>
              <div className="relative flex items-center">
                <MdLockReset className={iconClass} aria-hidden="true" />
                <input
                  id="reg-confirm"
                  type={showConfirm ? "text" : "password"}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                  className="absolute right-3 text-xl text-[#43474E] hover:text-[#00152F]"
                >
                  {showConfirm ? <MdVisibilityOff /> : <MdVisibility />}
                </button>
              </div>
              {fieldError("confirm")}
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700">
              {error}
            </p>
          )}

          <button
            disabled={loading}
            className="w-full rounded bg-[#FDBF35] py-3 text-base font-bold text-[#412D00] transition-colors hover:bg-[#F7D878] disabled:cursor-wait disabled:opacity-70"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>

          <p className="text-center text-sm text-[#43474E]">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-[#00152F] hover:underline">
              Sign In
            </Link>
          </p>
        </form>
      </div>
    </PublicLayout>
  );
}