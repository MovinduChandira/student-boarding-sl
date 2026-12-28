export default function StatCard({ label, value }) {
  return (
    <div className="glass-card flex min-h-[104px] flex-col justify-between rounded-2xl border-l-4 border-l-[#5B86C9] px-5 py-4 transition hover:-translate-y-0.5">
      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#557094]">{label}</p>
      <p className="text-2xl font-extrabold text-[#1E3A5F] md:text-3xl">
        {value}
      </p>
    </div>
  );
}
