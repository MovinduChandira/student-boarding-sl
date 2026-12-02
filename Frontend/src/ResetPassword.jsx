import { useState } from "react";
import { Link } from "react-router-dom";
import { Footer } from "./App.jsx";

export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log("Send reset link to:", email);
    setSent(true);
  };

  return (
    <div className="app-bg flex min-h-screen flex-col text-slate-900">
      <header className="mx-auto w-full max-w-[1200px] px-6 pb-4 pt-7 md:px-10">
        <Link to="/" className="inline-flex items-center rounded-2xl bg-[#0A2558] px-4 py-2 shadow-md">
          <img src="/images/logo.png" alt="boarding.lk" className="h-[42px] w-auto object-contain md:h-[50px]" />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-24 pt-4">
        <div className="glass-panel w-full max-w-[460px] rounded-3xl px-7 py-10 sm:px-9">
          <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
            Account Recovery
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">Reset Password</h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            Enter your email and we’ll send you a link to reset your password.
          </p>

          <form onSubmit={handleSubmit} className="mt-7">
            <label htmlFor="email" className="block text-sm font-bold text-slate-700">
              Email address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSent(false);
              }}
              placeholder="you@example.com"
              className="mt-2 w-full rounded-xl border border-blue-200/80 bg-white px-4 py-3.5 text-base text-slate-900 shadow-xs outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25"
              required
            />

            <button
              type="submit"
              className="mt-6 w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3.5 text-base font-bold text-white shadow-lg shadow-blue-500/25 transition hover:from-blue-500 hover:to-sky-400"
            >
              Send Reset Link
            </button>
          </form>

          {sent && (
            <p role="status" className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-center text-sm font-semibold text-blue-800">
              If an account exists for that email, a reset link has been sent.
            </p>
          )}

          <p className="mt-6 text-center text-sm">
            <Link to="/login" className="font-bold text-blue-600 hover:text-blue-700 hover:underline">
              Back to Login
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
