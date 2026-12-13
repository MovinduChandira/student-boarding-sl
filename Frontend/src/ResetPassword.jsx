import { useState } from "react";
import { Link } from "react-router-dom";
import { MdMailOutline, MdLockReset } from "react-icons/md";
import PublicLayout from "./PublicLayout";

export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  // Logic: unchanged. Nothing is sent to the server yet; when the backend has a
  // reset endpoint, call it here and call setSent(true) only after it succeeds.
  const handleSubmit = (e) => {
    e.preventDefault();
    console.log("Send reset link to:", email);
    setSent(true);
  };

  return (
    <PublicLayout minimal>
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#F7F9FC] px-4 py-12">
        <div className="flex w-full max-w-md flex-col gap-6 rounded-lg border border-[#C4C6CF]/60 bg-white p-8 shadow-md">
          <div className="flex flex-col gap-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#FDBF35]/30 text-[#00152F]">
              <MdLockReset className="text-2xl" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-[#191C1E]">Reset Your Password</h1>
            <p className="text-[#43474E]">
              Enter the email address registered with your Boarding.lk account and we'll send you a link to reset your password.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-[#191C1E]">
                Email Address
              </label>
              <div className="relative flex items-center">
                <MdMailOutline className="absolute left-3 text-xl text-[#43474E]" aria-hidden="true" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setSent(false);
                  }}
                  placeholder="student@sjp.ac.lk"
                  required
                  className="w-full rounded border border-[#C4C6CF] bg-white py-2.5 pl-10 pr-3.5 text-base text-[#191C1E] outline-none placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded bg-[#00152F] py-3 text-base font-bold text-white transition-colors hover:bg-[#0F2A4A]"
            >
              Send Reset Link
            </button>
          </form>

          {sent && (
            <p role="status" className="rounded bg-[#DCFCE7] px-3.5 py-2.5 text-center text-sm font-semibold text-[#14532D]">
              If an account exists for that email, a reset link has been sent.
            </p>
          )}

          <p className="text-center text-sm text-[#43474E]">
            Remember your password?{" "}
            <Link to="/login" className="font-semibold text-[#00152F] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
