export default function LoadingFallback() {
  return (
    <div className="min-h-screen bg-slate-100">
      <div className="h-16 animate-pulse border-b border-slate-200 bg-white" />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="animate-pulse rounded-3xl bg-white p-8 shadow-sm">
          <div className="h-7 w-64 rounded-lg bg-slate-200" />
          <div className="mt-3 h-4 w-48 rounded-lg bg-slate-200" />
          <div className="mt-6 h-4 w-full max-w-md rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
