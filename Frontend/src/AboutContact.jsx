import { useState } from "react";
import { Link } from "react-router-dom";
import { MdMailOutline, MdPhone } from "react-icons/md";
import PublicLayout from "./PublicLayout";

// Public page: no sign-in needed. Frontend only - it never calls the backend.

const faqs = [
  {
    q: "Is Boarding.lk free for university students?",
    a: "Yes. Searching, filtering, saving to your wishlist and messaging boarding owners are free for students.",
  },
  {
    q: "How do boarding owners list a property?",
    a: "Register as a Boarding Owner, then publish your boarding advertisement from the Owner Portal. Plans start at Rs. 1,000 per ad or Rs. 5,000 per month.",
  },
  {
    q: "How are fake listings handled?",
    a: "Every new listing is reviewed by our Admin team before it goes live.",
  },
];

const inputClass =
  "w-full rounded border border-[#C4C6CF] bg-white px-3.5 py-2 text-base text-[#191C1E] outline-none placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-2 focus:ring-[#00152F]/20";
const labelClass = "mb-1 block text-sm font-semibold text-[#191C1E]";

export default function AboutContact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [notice, setNotice] = useState("");

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  function handleSubmit(e) {
    e.preventDefault();
    // Nothing is sent yet. When the backend has a contact endpoint, call it here
    // and show this message only after it succeeds.
    setNotice("Thanks for your message. The contact form isn't connected yet, so please email support@boarding.lk and we'll reply.");
    setForm({ name: "", email: "", message: "" });
  }

  return (
    <PublicLayout active="about">
      <div className="bg-[#F7F9FC] text-[#191C1E]">
        <div className="mx-auto flex max-w-7xl flex-col gap-16 px-4 py-14 sm:px-6 lg:px-8">
          {/* About */}
          <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-7">
              <h1 className="text-3xl font-bold leading-tight text-[#191C1E] md:text-4xl">
                Making Student Boarding Safe &amp; Transparent in Sri Lanka
              </h1>
              <p className="text-lg text-[#43474E]">
                Boarding.lk was created for Sri Lankan university undergraduates, starting at the University of Sri
                Jayewardenepura, who need reliable, affordable accommodation near campus without relying on unverified
                street posters or word-of-mouth.
              </p>
              <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                <div className="rounded-md border border-[#C4C6CF]/60 bg-white p-4">
                  <h2 className="text-lg font-bold text-[#00152F]">Verified Safety</h2>
                  <p className="mt-1 text-sm text-[#43474E]">
                    Admin-moderated owner accounts, transparent house rules, and student safety reporting.
                  </p>
                </div>
                <div className="rounded-md border border-[#C4C6CF]/60 bg-white p-4">
                  <h2 className="text-lg font-bold text-[#00152F]">Campus Proximity</h2>
                  <p className="mt-1 text-sm text-[#43474E]">
                    Accurate walking distance and transit access to Wijerama, Gangodawila, and Nugegoda.
                  </p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <img
                src="/images/home.jpeg"
                alt="Boarding house near the university"
                className="aspect-[4/3] w-full rounded-lg border border-[#C4C6CF]/60 object-cover shadow-sm"
              />
            </div>
          </section>

          {/* Contact + FAQ */}
          <section className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="flex flex-col gap-4 rounded-lg border border-[#C4C6CF]/60 bg-white p-6 shadow-sm lg:col-span-6 lg:p-8">
              <h2 className="text-2xl font-bold">Contact Support</h2>
              <div className="flex flex-wrap gap-x-8 gap-y-2 border-b border-[#C4C6CF]/40 pb-3 text-[#43474E]">
                <span className="inline-flex items-center gap-1.5">
                  <MdMailOutline className="text-xl text-[#00152F]" /> support@boarding.lk
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MdPhone className="text-xl text-[#00152F]" /> +94 11 280 4500
                </span>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="contact-name" className={labelClass}>Your Name</label>
                  <input id="contact-name" required value={form.name} onChange={set("name")} placeholder="Your name" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="contact-email" className={labelClass}>Email Address</label>
                  <input id="contact-email" type="email" required value={form.email} onChange={set("email")} placeholder="you@example.com" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="contact-message" className={labelClass}>Message</label>
                  <textarea id="contact-message" rows={3} required value={form.message} onChange={set("message")} placeholder="How can our team help you?" className={inputClass} />
                </div>
                <button className="rounded bg-[#00152F] px-5 py-2.5 text-base font-bold text-white hover:bg-[#0F2A4A]">
                  Send Message
                </button>
                {notice && (
                  <p role="status" className="rounded bg-[#DCFCE7] px-3 py-2 text-sm text-[#14532D]">{notice}</p>
                )}
              </form>
            </div>

            <div className="flex flex-col gap-4 lg:col-span-6">
              <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
              {faqs.map((f, i) => (
                <details key={f.q} open={i === 0} className="rounded-md border border-[#C4C6CF]/60 bg-white p-5">
                  <summary className="cursor-pointer text-lg font-bold">{f.q}</summary>
                  <p className="mt-2 text-[#43474E]">{f.a}</p>
                </details>
              ))}
              <p className="text-sm text-[#43474E]">
                Ready to start? <Link to="/register" className="font-bold text-[#00152F] underline">Create an account</Link> or{" "}
                <Link to="/login" className="font-bold text-[#00152F] underline">sign in</Link>.
              </p>
            </div>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
