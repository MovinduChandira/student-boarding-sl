import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Footer } from "./App.jsx";
import { homeFor } from "./roles.js";
import { authApi } from "./api.js";

const roles = [
  { value: "student", label: "Student" },
  { value: "owner", label: "Boarding owner" },
];

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-blue-200/80 bg-white px-4 py-3 text-base font-normal text-slate-900 shadow-xs outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ role: "student", name: "", email: "", phone: "", nic: "", password: "" });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setLoading(true);
    try {
      const payload = { ...form };
      if (form.role !== "owner") delete payload.nic;
      const { user } = await authApi.register(payload);
      localStorage.setItem("user", JSON.stringify(user));
      navigate(homeFor[user.role]);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.errors || {});
    } finally {
      setLoading(false);
    }
  };

  const fieldError = (name) =>
    fieldErrors[name] ? <span className="mt-1.5 block text-xs font-medium text-rose-600">{fieldErrors[name]}</span> : null;

  return (
    <div className="app-bg flex min-h-screen flex-col text-slate-900">
      <main className="flex flex-1 justify-center px-4 pb-20 pt-10 md:pt-12">
        <form
          onSubmit={handleSubmit}
          className="glass-panel w-full max-w-[620px] rounded-3xl px-6 py-9 md:px-12 md:py-10"
        >
          <div className="mx-auto w-full max-w-[440px]">
            <div className="flex justify-center">
              <Link to="/" className="inline-flex rounded-2xl bg-[#0A2558] px-5 py-2.5 shadow-md">
                <img src="/images/logo.png" alt="boarding.lk" className="h-11 w-auto object-contain" />
              </Link>
            </div>

            <h1 className="mt-5 text-center text-3xl font-extrabold tracking-tight text-slate-900">
              Create Your{" "}
              <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
                Account
              </span>
            </h1>

            <fieldset className="mt-7">
              <legend className="text-xs font-extrabold uppercase tracking-wider text-blue-600">Select your role</legend>
              <div className="mt-2.5 grid grid-cols-2 gap-3">
                {roles.map((r) => {
                  const active = form.role === r.value;
                  return (
                    <label
                      key={r.value}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                        active
                          ? "border-blue-500 bg-blue-50 text-blue-800 shadow-sm"
                          : "border-slate-200 bg-white/80 text-slate-600 hover:bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={r.value}
                        checked={active}
                        onChange={update("role")}
                        className="h-4 w-4 accent-blue-600"
                      />
                      {r.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-6 space-y-4">
              <label className="block text-sm font-bold text-slate-700">
                Full Name
                <input type="text" value={form.name} onChange={update("name")} required autoComplete="name" className={fieldClass} />
                {fieldError("name")}
              </label>
              <label className="block text-sm font-bold text-slate-700">
                E-mail Address
                <input type="email" value={form.email} onChange={update("email")} required autoComplete="email" className={fieldClass} />
                {fieldError("email")}
              </label>
              <label className="block text-sm font-bold text-slate-700">
                Phone Number
                <input type="tel" value={form.phone} onChange={update("phone")} required autoComplete="tel" placeholder="07XXXXXXXX" className={fieldClass} />
                {fieldError("phone")}
              </label>
              {form.role === "owner" && (
                <label className="block text-sm font-bold text-slate-700">
                  NIC Number
                  <input
                    type="text"
                    value={form.nic}
                    onChange={update("nic")}
                    required
                    placeholder="200012345678 or 991234567V"
                    pattern="^(\d{9}[VvXx]|\d{12})$"
                    title="12 digits, or 9 digits followed by V or X"
                    className={fieldClass}
                  />
                  {fieldError("nic")}
                </label>
              )}
              <label className="block text-sm font-bold text-slate-700">
                Password
                <input
                  type="password"
                  value={form.password}
                  onChange={update("password")}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className={fieldClass}
                />
                {fieldError("password")}
              </label>
            </div>

            {error && (
              <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                {error}
              </p>
            )}

            <button
              disabled={loading}
              className="mt-7 w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3.5 text-base font-bold text-white shadow-lg shadow-blue-500/25 transition hover:from-blue-500 hover:to-sky-400 disabled:cursor-wait disabled:opacity-70"
            >
              {loading ? "Creating account..." : "Sign Up"}
            </button>

            <p className="mt-7 text-center text-sm text-slate-600">
              Already have an account?{" "}
              <Link to="/login" className="font-bold text-blue-600 hover:text-blue-700 hover:underline">
                Login
              </Link>
            </p>
          </div>
        </form>
      </main>

      <Footer />
    </div>
  );
}
