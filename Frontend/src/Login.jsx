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
    <div className="app-bg flex min-h-screen flex-col text-[#1E3A5F]">
      <header className="mx-auto w-full max-w-[1100px] px-5 pb-3 pt-5 md:px-8">
        <Link to="/" className="inline-flex items-center rounded-xl bg-[#5B86C9] px-3.5 py-1.5 shadow-xs">
          <img src="/images/logo.png" alt="boarding.lk" className="h-9 w-auto object-contain" />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 pb-14 pt-3">
        <form
          onSubmit={handleSubmit}
          className="liquid-glass w-full max-w-[400px] rounded-2xl px-6 py-7 md:px-8"
        >
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1E3A5F]">Welcome Back!</h1>

          <div className="mt-6 space-y-3.5">
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email or Phone Number"
              aria-label="Email or phone number"
              required
              className="w-full rounded-xl border border-[#C7DDFB] bg-white/95 px-3.5 py-2.5 text-sm text-[#1E3A5F] outline-none placeholder:text-slate-400 focus:border-[#5B86C9] focus:ring-2 focus:ring-[#5B86C9]/25"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              required
              className="w-full rounded-xl border border-[#C7DDFB] bg-white/95 px-3.5 py-2.5 text-sm text-[#1E3A5F] outline-none placeholder:text-slate-400 focus:border-[#5B86C9] focus:ring-2 focus:ring-[#5B86C9]/25"
            />
          </div>

          <div className="mt-3 text-right">
            <Link to="/reset-password" className="text-xs font-semibold text-[#5B86C9] hover:text-[#4A75BA] hover:underline">
              Forgot password?
            </Link>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </p>
          )}

          <button
            disabled={loading}
            className="mt-5 w-full rounded-xl bg-[#5B86C9] py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#4A75BA] disabled:cursor-wait disabled:opacity-70"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          <div className="my-5 flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <span className="h-px flex-1 bg-[#D6E6FC]" />
            <span>Or continue with</span>
            <span className="h-px flex-1 bg-[#D6E6FC]" />
          </div>

          <div className="flex justify-center gap-3">
            {socials.map((s) => (
              <button
                key={s.name}
                type="button"
                aria-label={`Continue with ${s.name}`}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#C7DDFB] bg-white text-base text-[#2C4A70] transition hover:border-[#5B86C9] hover:bg-[#EAF3FC] hover:text-[#5B86C9]"
              >
                {s.icon}
              </button>
            ))}
          </div>

          <p className="mt-6 text-center text-xs text-[#4A6587]">
            Don’t have an account?{" "}
            <Link to="/register" className="font-bold text-[#5B86C9] hover:text-[#4A75BA] hover:underline">
              Register
            </Link>
          </p>
        </form>
      </main>

      <Footer />
    </div>
  );
}
