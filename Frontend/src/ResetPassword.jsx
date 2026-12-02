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
    <div className="app-bg flex min-h-screen flex-col text-[#1E3A5F]">
      <header className="mx-auto w-full max-w-[1100px] px-5 pb-3 pt-5 md:px-8">
        <Link to="/" className="inline-flex items-center rounded-xl bg-[#5B86C9] px-3.5 py-1.5 shadow-xs">
          <img src="/images/logo.png" alt="boarding.lk" className="h-9 w-auto object-contain" />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-4">
        <div className="liquid-glass w-full max-w-[400px] rounded-2xl px-6 py-8 sm:px-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1E3A5F]">Reset Password</h1>

          <form onSubmit={handleSubmit} className="mt-6">
            <label htmlFor="email" className="block text-xs font-bold text-[#2C4A70]">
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
              className="mt-1.5 w-full rounded-xl border border-[#C7DDFB] bg-white/95 px-3.5 py-2.5 text-sm text-[#1E3A5F] outline-none placeholder:text-slate-400 focus:border-[#5B86C9] focus:ring-2 focus:ring-[#5B86C9]/25"
              required
            />

            <button
              type="submit"
              className="mt-5 w-full rounded-xl bg-[#5B86C9] py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#4A75BA]"
            >
              Send Reset Link
            </button>
          </form>

          {sent && (
            <p role="status" className="mt-4 rounded-xl border border-[#C7DDFB] bg-[#EAF3FC] px-3.5 py-2.5 text-center text-xs font-semibold text-[#1E3A5F]">
              If an account exists for that email, a reset link has been sent.
            </p>
          )}

          <p className="mt-5 text-center text-xs">
            <Link to="/login" className="font-bold text-[#5B86C9] hover:text-[#4A75BA] hover:underline">
              Back to Login
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
