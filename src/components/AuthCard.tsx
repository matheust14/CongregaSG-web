import type { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  children: ReactNode;
}

export default function AuthCard({ title, children }: AuthCardProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <img
            src="/icon.svg"
            alt="Congregação Sul Guará"
            className="mb-4 h-20 w-auto rounded-xl"
          />
          <h1 className="text-xl font-bold text-slate-900">Congregação Sul Guará</h1>
        </div>

        <div className="rounded-3xl bg-white p-8 shadow-xl shadow-slate-200/60">
          <h2 className="mb-6 text-center text-lg font-bold text-slate-900">{title}</h2>
          {children}
        </div>
      </div>
    </div>
  );
}
