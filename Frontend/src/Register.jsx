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
  "mt-1 w-full rounded-xl border border-[#C7DDFB] bg-white/95 px-3.5 py-2.5 text-sm font-normal text-[#1E3A5F] outline-none placeholder:text-slate-400 focus:border-[#5B86C9] focus:ring-2 focus:ring-[#5B86C9]/25";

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
    fieldErrors[name] ? <span className="mt-1 block text-xs font-medium text-rose-600">{fieldErrors[name]}</span> : null;

  return (
    <div className="app-bg flex min-h-screen flex-col text-[#1E3A5F]">
      <main className="flex flex-1 justify-center px-4 pb-14 pt-8">
        <form
          onSubmit={handleSubmit}
          className="liquid-glass w-full max-w-[520px] rounded-2xl px-6 py-7 md:px-9"
        >
          <div className="mx-auto w-full max-w-[400px]">
            <div className="flex justify-center">
              <Link to="/" className="inline-flex rounded-xl bg-[#5B86C9] px-4 py-1.5 shadow-xs">
                <img src="/images/logo.png" alt="boarding.lk" className="h-9 w-auto object-contain" />
              </Link>
            </div>

            <h1 className="mt-4 text-center text-2xl font-extrabold tracking-tight text-[#1E3A5F]">
              Create Your Account
            </h1>

            <fieldset className="mt-6">
              <legend className="text-xs font-bold uppercase tracking-wider text-[#5B86C9]">Select your role</legend>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                {roles.map((r) => {
                  const active = form.role === r.value;
                  return (
                    <label
                      key={r.value}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                        active
                          ? "border-[#5B86C9] bg-[#E8F1FD] text-[#1E3A5F]"
                          : "border-[#D6E6FC] bg-white/80 text-[#4A6587] hover:bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={r.value}
                        checked={active}
                        onChange={update("role")}
                        className="h-3.5 w-3.5 accent-[#5B86C9]"
                      />
                      {r.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-5 space-y-3.5">
              <label className="block text-xs font-bold text-[#2C4A70]">
                Full Name
                <input type="text" value={form.name} onChange={update("name")} required autoComplete="name" className={fieldClass} />
                {fieldError("name")}
              </label>
              <label className="block text-xs font-bold text-[#2C4A70]">
                E-mail Address
                <input type="email" value={form.email} onChange={update("email")} required autoComplete="email" className={fieldClass} />
                {fieldError("email")}
              </label>
              <label className="block text-xs font-bold text-[#2C4A70]">
                Phone Number
                <input type="tel" value={form.phone} onChange={update("phone")} required autoComplete="tel" placeholder="07XXXXXXXX" className={fieldClass} />
                {fieldError("phone")}
              </label>
              {form.role === "owner" && (
                <label className="block text-xs font-bold text-[#2C4A70]">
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
              <label className="block text-xs font-bold text-[#2C4A70]">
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
              <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {error}
              </p>
            )}

            <button
              disabled={loading}
              className="mt-6 w-full rounded-xl bg-[#5B86C9] py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#4A75BA] disabled:cursor-wait disabled:opacity-70"
            >
              {loading ? "Creating account..." : "Sign Up"}
            </button>

            <p className="mt-5 text-center text-xs text-[#4A6587]">
              Already have an account?{" "}
              <Link to="/login" className="font-bold text-[#5B86C9] hover:text-[#4A75BA] hover:underline">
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
