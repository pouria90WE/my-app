"use client";

import { useState } from "react";

type Row = { code: string; name: string; total: number; perDay: (number | null)[]; joinedAt: string };

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "خطا");
        setRows(null);
      } else {
        setRows(data.rows);
      }
    } catch {
      setError("خطای شبکه");
    } finally {
      setLoading(false);
    }
  }

  function downloadCsv() {
    if (!rows) return;
    const head = ["کد", "نام و نام خانوادگی", "مجموع", "روز۱", "روز۲", "روز۳", "روز۴", "روز۵", "روز۶", "روز۷", "زمان ثبت‌نام"];
    const lines = rows.map((r) =>
      [r.code, `"${r.name.replace(/"/g, '""')}"`, r.total, ...r.perDay.map((x) => x ?? ""), r.joinedAt].join(",")
    );
    const blob = new Blob(["\uFEFF" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "participants.csv";
    a.click();
  }

  return (
    <main dir="rtl" className="mx-auto max-w-4xl p-4 sm:p-8">
      <h1 className="mb-4 text-2xl font-extrabold">پنل مدیریت (فقط برای شما)</h1>

      {!rows && (
        <form onSubmit={load} className="flex max-w-sm flex-col gap-3">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="رمز مدیریت"
            className="h-12 rounded-xl border px-4"
            dir="ltr"
          />
          <button disabled={loading} className="h-12 rounded-xl bg-black font-bold text-white">
            {loading ? "..." : "ورود"}
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>
      )}

      {rows && (
        <>
          <div className="mb-3 flex items-center gap-3">
            <span className="font-bold">{rows.length} شرکت‌کننده</span>
            <button onClick={downloadCsv} className="rounded-lg border px-3 py-1.5 text-sm">
              دانلود اکسل (CSV)
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="p-2 text-right">#</th>
                  <th className="p-2 text-right">کد</th>
                  <th className="p-2 text-right">نام و نام خانوادگی</th>
                  <th className="p-2 text-center">مجموع</th>
                  <th className="p-2 text-right">ثبت‌نام</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.code} className="border-t">
                    <td className="p-2">{i + 1}</td>
                    <td className="p-2 font-mono" dir="ltr">{r.code}</td>
                    <td className="p-2 font-bold">{r.name}</td>
                    <td className="p-2 text-center">{r.total}</td>
                    <td className="p-2 text-xs">{new Date(r.joinedAt).toLocaleString("fa-IR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
