import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiMessageSquare } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";

// In /test- mode, links stay on the /test- versions of the pages
function useTestPath() {
  const { pathname } = useLocation();
  const testing = pathname.startsWith("/test-");
  return (path) => (testing ? "/test-" + path.slice(1) : path);
}

// Demo data from the design. There is no inquiries or occupancy endpoint in
// api.js yet, so this page is display-only. When the backend has them, replace
// these two arrays with an API call (useEffect + useState) and keep the markup.
const properties = [
  { id: 1, title: "Sarasavi Twin Villa", beds: 6, total: 6, views: 284 },
  { id: 2, title: "Greenway Student Annex", beds: 4, total: 4, views: 210 },
  { id: 3, title: "Wijerama Study Wing", beds: 2, total: 4, views: 148 },
];

const inquiries = [
  {
    id: 1,
    name: "Kavinda Jayasuriya",
    status: "New",
    property: "Wijerama Study Wing",
    university: "USJ Applied Sciences",
    message:
      "Is the single room on the upper floor available from next Monday? I'd like to visit with my father.",
  },
  {
    id: 2,
    name: "Nethmi Fernando",
    status: "Replied",
    property: "Greenway Student Annex",
    university: "USJ Management",
    message:
      "Thank you for confirming the kitchen access and Wi-Fi speed. See you on Saturday morning.",
  },
];

function OccupancyCard({ item }) {
  const full = item.beds >= item.total;
  const percent = Math.round((item.beds / item.total) * 100);
  const vacant = item.total - item.beds;

  return (
    <article className="flex flex-col gap-2 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm">
      <h2 className="text-base font-semibold text-[#191C1E]">{item.title}</h2>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs tabular-nums text-[#43474E]">
          {item.beds} / {item.total} beds • {item.views} views
        </p>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
            full
              ? "bg-[#DCFCE7] text-[#14532D]"
              : "bg-[#FEF3C7] text-[#78350F]"
          }`}
        >
          {full ? "100% Full" : `${vacant} Vacant`}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECEEF1]">
        <div
          className={`h-full ${full ? "bg-[#15803D]" : "bg-[#F7D878]"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </article>
  );
}

function InquiryRow({ item }) {
  const testPath = useTestPath();
  const [visitScheduled, setVisitScheduled] = useState(false);
  const isNew = item.status === "New";

  return (
    <div className="flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FDBF35] text-base font-bold text-[#412D00]">
          {item.name.charAt(0)}
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[#191C1E]">{item.name}</p>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                isNew
                  ? "bg-[#FDBF35] text-[#412D00]"
                  : "bg-[#DCFCE7] text-[#14532D]"
              }`}
            >
              {item.status}
            </span>
          </div>
          <p className="text-xs font-semibold text-[#00152F]">
            {item.property} • {item.university}
          </p>
          <p className="mt-1 text-sm text-[#43474E]">“{item.message}”</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isNew ? (
          <>
            <Link
              to={testPath("/owner-messages")}
              className="rounded-lg bg-[#00152F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2A4A]"
            >
              Reply
            </Link>
            <button
              type="button"
              onClick={() => setVisitScheduled(true)}
              disabled={visitScheduled}
              className="rounded-lg border border-[#C4C6CF] px-4 py-2 text-xs font-semibold text-[#00152F] hover:bg-[#F2F4F7] disabled:opacity-70"
            >
              {visitScheduled ? "Visit Scheduled" : "Schedule Visit"}
            </button>
          </>
        ) : (
          <Link
            to={testPath("/owner-messages")}
            className="rounded-lg border border-[#C4C6CF] px-4 py-2 text-xs font-semibold text-[#00152F] hover:bg-[#F2F4F7]"
          >
            View Thread
          </Link>
        )}
      </div>
    </div>
  );
}

export default function InquiriesOccupancy() {
  const testPath = useTestPath();
  return (
    <DashboardLayout role="owner">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#191C1E]">
              Student Inquiries &amp; Property Performance
            </h1>
            <p className="text-xs text-[#43474E]">
              Track bed occupancy, listing views, and respond to student
              messages
            </p>
          </div>
          <Link
            to={testPath("/owner-messages")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#00152F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F2A4A]"
          >
            <FiMessageSquare />
            Open Full Chat
          </Link>
        </div>

        <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {properties.map((item) => (
            <OccupancyCard key={item.id} item={item} />
          ))}
        </section>

        <section className="overflow-hidden rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C4C6CF]/40 p-6">
            <h2 className="text-xl font-semibold text-[#191C1E]">
              Recent Student Inquiries
            </h2>
            <span className="text-xs font-semibold text-[#43474E]">
              {inquiries.length} inquiries this week
            </span>
          </div>
          <div className="divide-y divide-[#C4C6CF]/40">
            {inquiries.map((item) => (
              <InquiryRow key={item.id} item={item} />
            ))}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
