"use client"; // Error boundaries must be Client Components

/**
 * Last-resort boundary for errors in the root layout itself. It replaces the root layout,
 * so it renders its own <html>/<body> and cannot rely on globals.css, fonts or providers.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Cairo, Tahoma, sans-serif", background: "#f8fafc", color: "#1e293b" }}>
        <title>حدث خطأ | معزوم</title>
        <div style={{ textAlign: "center", padding: 24, maxWidth: 380 }}>
          <h1 style={{ fontSize: 20, marginBottom: 8 }}>حدث خطأ غير متوقع</h1>
          <p style={{ fontSize: 14, color: "#64748b", marginBottom: 24 }}>تعذر تحميل الموقع. حاول مرة أخرى بعد قليل.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ padding: "10px 22px", borderRadius: 12, border: "none", background: "#3b82f6", color: "#fff", fontSize: 14, cursor: "pointer" }}
          >
            إعادة المحاولة
          </button>
        </div>
      </body>
    </html>
  );
}
