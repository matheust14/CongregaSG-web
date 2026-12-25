export default function LoadingFallback() {
  return (
    <div className="animate-fade-up min-h-dvh bg-page">
      <div className="shimmer fixed inset-x-0 top-0 h-16 border-b border-line bg-white" />
      <div className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col px-4 pb-16 pt-24">
        <div className="shimmer flex flex-1 flex-col items-center justify-center gap-4 rounded-[24px] border border-line bg-white px-8 py-10">
          <div className="h-3 w-28 rounded-full bg-slate-200" />
          <div className="h-8 w-56 rounded-xl bg-slate-200" />
          <div className="h-3 w-64 max-w-full rounded-full bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
