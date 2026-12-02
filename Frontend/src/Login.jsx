import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaGoogle, FaFacebookF, FaApple } from "react-icons/fa";
import { Footer } from "./App.jsx";
import { homeFor } from "./roles.js";
import { authApi } from "./api.js";

const socials = [
  { name: "Google", icon: <FaGoogle /> },
  { name: "Facebook", icon: <FaFacebookF /> },
  { name: "Apple", icon: <FaApple /> },
];

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { user } = await authApi.login(email, password);
      localStorage.setItem("user", JSON.stringify(user));
      navigate(homeFor[user.role]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-bg flex min-h-screen flex-col text-slate-900">
      <header className="mx-auto w-full max-w-[1200px] px-6 pb-4 pt-7 md:px-10">
        <Link to="/" className="inline-flex items-center rounded-2xl bg-[#0A2558] px-4 py-2 shadow-md">
          <img src="/images/logo.png" alt="boarding.lk" className="h-[42px] w-auto object-contain md:h-[50px]" />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 pb-20 pt-4">
        <form
          onSubmit={handleSubmit}
          className="glass-panel w-full max-w-[470px] rounded-3xl px-7 py-9 md:px-10 md:py-10"
        >
          <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
            Boarding.lk Portal
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">Welcome Back!</h1>
          <p className="mt-1.5 text-sm text-slate-500">Login to your account to continue</p>

          <div className="mt-8 space-y-4">
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email or Phone Number"
              aria-label="Email or phone number"
              required
              className="w-full rounded-xl border border-blue-200/80 bg-white px-4 py-3.5 text-base text-slate-900 shadow-xs outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              required
              className="w-full rounded-xl border border-blue-200/80 bg-white px-4 py-3.5 text-base text-slate-900 shadow-xs outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25"
            />
          </div>

          <div className="mt-4 text-right">
            <Link to="/reset-password" className="text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline">
              Forgot password?
            </Link>
          </div>

          {error && (
            <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {error}
            </p>
          )}

          <button
            disabled={loading}
            className="mt-6 w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3.5 text-base font-bold text-white shadow-lg shadow-blue-500/25 transition hover:from-blue-500 hover:to-sky-400 disabled:cursor-wait disabled:opacity-70"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            <span>Or continue with</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="flex justify-center gap-4">
            {socials.map((s) => (
              <button
                key={s.name}
                type="button"
                aria-label={`Continue with ${s.name}`}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-blue-200 bg-white text-lg text-slate-700 shadow-xs transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600"
              >
                {s.icon}
              </button>
            ))}
          </div>

          <p className="mt-8 text-center text-sm text-slate-600">
            Don’t have an account?{" "}
            <Link to="/register" className="font-bold text-blue-600 hover:text-blue-700 hover:underline">
              Register
            </Link>
          </p>
        </form>
      </main>

      <Footer />
    </div>
  );
}
