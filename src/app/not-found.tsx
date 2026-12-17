import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-16 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-md w-full text-center">
        <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-5">
          <SearchX className="w-8 h-8" />
        </div>
        <p className="text-5xl font-extrabold text-slate-800 dark:text-white mb-3">404</p>
        <h1 className="text-xl font-bold text-slate-800 dark:text-white mb-2">الصفحة غير موجودة</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
          الرابط الذي فتحته غير صحيح أو تم نقل الصفحة.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn-primary inline-flex items-center px-5 py-2.5 rounded-xl text-sm font-semibold">
            الصفحة الرئيسية
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center px-5 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800"
          >
            لوحة التحكم
          </Link>
        </div>
      </div>
    </main>
  );
}
