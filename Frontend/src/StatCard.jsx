export default function StatCard({ label, value }) {
  return (
    <div className="glass-card flex min-h-[144px] flex-col justify-between rounded-2xl border-l-4 border-l-blue-600 px-7 py-6 transition hover:-translate-y-0.5 hover:border-blue-300">
      <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="bg-gradient-to-r from-blue-900 via-blue-700 to-sky-600 bg-clip-text text-4xl font-extrabold text-transparent md:text-5xl">
        {value}
      </p>
    </div>
  );
}
