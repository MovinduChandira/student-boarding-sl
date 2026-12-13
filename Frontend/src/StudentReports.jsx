import { useState } from "react";

import DashboardLayout from "./DashboardLayout.jsx";

/*
  Student "Safety Reports & Admin Requests" page (look only).
  Your api.js has no reports functions yet, so the history is demo data and
  new reports live only in this page's state (they disappear on refresh).
  When the backend adds an endpoint: call it inside submitReport() before
  updating state, and load the history in useEffect. Keep the markup.
*/
const categories = [
  "Fake Listing / Misleading Photos",
  "Owner Misconduct",
  "Safety or Security Concern",
  "Request Admin Verification Report",
];

const demoReports = [
  {
    id: "r1",
    type: "Request Admin Verification Report",
    listing: "Sarasavi Twin Villa",
    when: "Submitted 3 days ago",
    status: "Completed",
  },
];

const statusClass = {
  Completed: "bg-[#DCFCE7] text-[#14532D]",
  "Under Review": "bg-[#FEF3C7] text-[#78350F]",
};

const fieldCls =
  "rounded border border-[#C4C6CF] bg-white px-3 py-2 text-sm text-[#191C1E] outline-none focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]";

export default function StudentReports() {
  const [reports, setReports] = useState(demoReports);
  const [type, setType] = useState(categories[0]);
  const [listing, setListing] = useState("");
  const [details, setDetails] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function submitReport(e) {
    e.preventDefault();
    if (!listing.trim() || !details.trim()) return;

    setReports((prev) => [
      {
        id: `r-${Date.now()}`,
        type,
        listing: listing.trim(),
        when: "Just now",
        status: "Under Review",
      },
      ...prev,
    ]);
    setSubmitted(true);
    setType(categories[0]);
    setListing("");
    setDetails("");
  }

  return (
    <DashboardLayout role="student">
      {/* TOP BAR */}
      <div className="-mx-5 -mt-6 mb-6 flex items-center justify-between gap-3 border-b border-[#C4C6CF]/60 bg-white px-5 py-3 md:-mx-8 md:px-8">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-[#191C1E] sm:text-lg">
            Safety Reports &amp; Admin Requests
          </h1>
          <p className="truncate text-xs text-[#43474E]">
            Report fake listings, misconduct, or request verification reports
            from admins
          </p>
        </div>
      </div>

      <div className="grid max-w-6xl grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* SUBMIT REPORT FORM */}
        <form
          onSubmit={submitReport}
          className="flex flex-col gap-4 rounded-md border border-[#C4C6CF]/60 bg-white p-8 shadow-sm lg:col-span-6"
        >
          <h2 className="text-lg font-semibold text-[#00152F]">
            Submit a Safety or Misconduct Report
          </h2>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#191C1E]">
              Report Category
            </span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={fieldCls}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#191C1E]">
              Related Boarding Place
            </span>
            <input
              value={listing}
              onChange={(e) => {
                setListing(e.target.value);
                setSubmitted(false);
              }}
              required
              placeholder="e.g. Wijerama Heights Residence"
              className={fieldCls}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#191C1E]">Details</span>
            <textarea
              value={details}
              onChange={(e) => {
                setDetails(e.target.value);
                setSubmitted(false);
              }}
              rows={3}
              required
              placeholder="Describe what happened or what admin report you are requesting..."
              className={fieldCls}
            />
          </label>

          <button
            type="submit"
            className="rounded bg-[#00152F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F2A4A]"
          >
            Submit to Administrators
          </button>

          {submitted && (
            <p className="rounded bg-[#DCFCE7] px-3 py-2 text-xs text-[#14532D]">
              Report submitted to Boarding.lk administrators for review.
            </p>
          )}
        </form>

        {/* SUBMITTED REPORTS HISTORY */}
        <section className="flex flex-col gap-4 rounded-md border border-[#C4C6CF]/60 bg-white p-8 shadow-sm lg:col-span-6">
          <h2 className="text-lg font-semibold text-[#191C1E]">
            My Submitted Reports &amp; Requests
          </h2>

          <div className="flex flex-col gap-4">
            {reports.map((r) => (
              <article
                key={r.id}
                className="flex flex-col gap-1 rounded border border-[#C4C6CF]/60 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#191C1E]">
                    {r.type}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      statusClass[r.status] || statusClass["Under Review"]
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <p className="text-xs text-[#43474E]">
                  {r.listing} • {r.when}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}