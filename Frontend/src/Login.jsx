import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MdMailOutline, MdLockOutline, MdVisibility, MdVisibilityOff } from "react-icons/md";
import PublicLayout from "./PublicLayout";
import { homeFor } from "./roles.js";
import { authApi } from "./api.js";

const inputClass =
  "w-full rounded border border-[#C4C6CF] bg-white py-2.5 pl-10 text-base text-[#191C1E] outline-none placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Login logic: unchanged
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
    <PublicLayout minimal>
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#F7F9FC] px-4 py-12">
        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-md flex-col gap-6 rounded-lg border border-[#C4C6CF]/60 bg-white p-8 shadow-md"
        >
          <div>
            <h1 className="text-2xl font-bold text-[#191C1E]">Welcome Back to Boarding.lk</h1>
            <p className="mt-1 text-[#43474E]">Enter your email and password to sign in to your account.</p>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-[#191C1E]">
                Email or Phone Number
              </label>
              <div className="relative flex items-center">
                <MdMailOutline className="absolute left-3 text-xl text-[#43474E]" aria-hidden="true" />
                <input
                  id="login-email"
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@sjp.ac.lk"
                  required
                  className={`${inputClass} pr-3.5`}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="text-sm font-semibold text-[#191C1E]">Password</label>
                <Link to="/reset-password" className="text-sm font-semibold text-[#00152F] hover:underline">
                  Forgot Password?
                </Link>
              </div>
              <div className="relative flex items-center">
                <MdLockOutline className="absolute left-3 text-xl text-[#43474E]" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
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
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700">
              {error}
            </p>
          )}

          <button
            disabled={loading}
            className="w-full rounded bg-[#00152F] py-3 text-base font-bold text-white transition-colors hover:bg-[#0F2A4A] disabled:cursor-wait disabled:opacity-70"
          >
            {loading ? "Logging in..." : "Sign In"}
          </button>

          <p className="text-center text-sm text-[#43474E]">
            New to Boarding.lk?{" "}
            <Link to="/register" className="font-semibold text-[#00152F] hover:underline">
              Create an Account
            </Link>
          </p>
        </form>
      </div>
    </PublicLayout>
  );
}
