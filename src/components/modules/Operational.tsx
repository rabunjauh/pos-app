"use client";

import React, { useState, useEffect } from "react";
import {
  Receipt,
  Calendar,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShoppingBag,
  Tag,
  FileText,
} from "lucide-react";

interface OperationalExpense {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
}

const EXPENSE_CATEGORIES = [
  "Belanja Bahan Baku",
  "Kemasan & Plastik",
  "Gas & Listrik",
  "Transportasi & Ongkir",
  "Gaji & Upah Harian",
  "Sewa & Kebersihan",
  "Operasional Lainnya",
];

// Menghasilkan string tanggal lokal YYYY-MM-DD (mengikuti jam lokal WIB, bukan UTC)
function getLocalTodayDate(): string {
  return new Date().toLocaleDateString("en-CA");
}

function isValidDateString(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

export const Operational: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [expenses, setExpenses] = useState<OperationalExpense[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // State Form Tambah Pengeluaran Baru
  const [category, setCategory] = useState<string>("Belanja Bahan Baku");
  const [description, setDescription] = useState<string>("");
  const [amount, setAmount] = useState<string>("");

  // State Edit Baris Inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCategory, setEditCategory] = useState<string>("");
  const [editDescription, setEditDescription] = useState<string>("");
  const [editAmount, setEditAmount] = useState<string>("");

  // Notifikasi Feedback
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // 1. Set tanggal hari ini secara lokal di sisi client (aman terhadap Next.js prerender & zona waktu WIB)
  useEffect(() => {
    setSelectedDate(getLocalTodayDate());
  }, []);

  // 2. Muat data pengeluaran khusus pada selectedDate dengan AbortController
  useEffect(() => {
    if (!isValidDateString(selectedDate)) return;

    const controller = new AbortController();

    const fetchExpenses = async () => {
      setIsLoading(true);
      setEditingId(null);
      try {
        const res = await fetch(
          `/api/operational?date=${encodeURIComponent(selectedDate)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );
        const json = await res.json();
        if (res.ok && json.success) {
          const rawList = Array.isArray(json.data) ? json.data : [];
          // Guard tambahan di sisi client: pastikan tanggal item cocok dengan selectedDate
          const filteredList = rawList.filter((item: any) => {
            const itemDate = String(item.date || "").split("T")[0];
            return !itemDate || itemDate === selectedDate;
          });
          setExpenses(filteredList);
        } else {
          setExpenses([]);
        }
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          console.error("Gagal memuat data operasional:", err);
          setFeedback({
            type: "error",
            message: "Gagal memuat data pengeluaran dari server.",
          });
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    fetchExpenses();

    return () => controller.abort();
  }, [selectedDate]);

  const showNotification = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 3500);
  };

  // Reload ulang data pada tanggal aktif
  const reloadCurrentDateExpenses = async () => {
    if (!isValidDateString(selectedDate)) return;
    try {
      const res = await fetch(
        `/api/operational?date=${encodeURIComponent(selectedDate)}`,
        { cache: "no-store" },
      );
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        const filteredList = json.data.filter((item: any) => {
          const itemDate = String(item.date || "").split("T")[0];
          return !itemDate || itemDate === selectedDate;
        });
        setExpenses(filteredList);
      }
    } catch (error) {
      console.error("Error reload expenses:", error);
    }
  };

  // Tambah Pengeluaran Baru
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidDateString(selectedDate)) return;

    const numericAmount = Number(amount);
    if (!description.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      showNotification(
        "error",
        "Isi keterangan dan nominal pengeluaran lebih dari Rp 0.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/operational", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          category,
          description: description.trim(),
          amount: numericAmount,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setDescription("");
        setAmount("");
        showNotification(
          "success",
          "Pengeluaran operasional berhasil dicatat.",
        );
        await reloadCurrentDateExpenses();
      } else {
        showNotification(
          "error",
          json.error || "Gagal menyimpan pengeluaran operasional.",
        );
      }
    } catch (error) {
      console.error("Error POST operational:", error);
      showNotification("error", "Terjadi kesalahan koneksi ke server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mulai Edit Baris
  const startEdit = (item: OperationalExpense) => {
    setEditingId(item.id);
    setEditCategory(item.category);
    setEditDescription(item.description);
    setEditAmount(String(Math.abs(Number(item.amount) || 0)));
  };

  // Simpan Perubahan Edit
  const handleSaveEdit = async (id: string) => {
    const numericAmount = Number(editAmount);
    if (!editDescription.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      showNotification("error", "Keterangan dan nominal edit harus valid.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/operational/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          category: editCategory,
          description: editDescription.trim(),
          amount: numericAmount,
        }),
      });

      // Fallback jika API memakai metode PUT/PATCH pada /api/operational langsung
      if (res.status === 404 || res.status === 405) {
        const fallbackRes = await fetch("/api/operational", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id,
            date: selectedDate,
            category: editCategory,
            description: editDescription.trim(),
            amount: numericAmount,
          }),
        });
        const fallbackJson = await fallbackRes.json();
        if (fallbackRes.ok && fallbackJson.success) {
          setEditingId(null);
          showNotification("success", "Catatan operasional diperbarui.");
          await reloadCurrentDateExpenses();
          return;
        }
      }

      const json = await res.json();
      if (res.ok && json.success) {
        setEditingId(null);
        showNotification("success", "Catatan operasional diperbarui.");
        await reloadCurrentDateExpenses();
      } else {
        showNotification("error", json.error || "Gagal memperbarui catatan.");
      }
    } catch (error) {
      console.error("Error PUT operational:", error);
      showNotification("error", "Gagal menghubungi server saat menyimpan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Hapus Baris Pengeluaran
  const handleDelete = async (id: string) => {
    if (!window.confirm("Hapus catatan pengeluaran operasional ini?")) return;

    setIsSubmitting(true);
    try {
      let res = await fetch(`/api/operational/${id}`, {
        method: "DELETE",
      });

      // Fallback jika endpoint DELETE memakai query parameter ?id=...
      if (res.status === 404 || res.status === 405) {
        res = await fetch(`/api/operational?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
      }

      const json = await res.json();
      if (res.ok && json.success) {
        showNotification("success", "Catatan pengeluaran berhasil dihapus.");
        await reloadCurrentDateExpenses();
      } else {
        showNotification("error", json.error || "Gagal menghapus catatan.");
      }
    } catch (error) {
      console.error("Error DELETE operational:", error);
      showNotification("error", "Terjadi kesalahan saat menghapus data.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatRupiah = (val: number) =>
    `Rp ${Math.abs(Number(val) || 0).toLocaleString("id-ID")}`;

  const totalDailyExpense = expenses.reduce(
    (sum, item) => sum + Math.abs(Number(item.amount) || 0),
    0,
  );

  const totalRawMaterial = expenses
    .filter((item) =>
      (item.category || "").toLowerCase().includes("bahan baku"),
    )
    .reduce((sum, item) => sum + Math.abs(Number(item.amount) || 0), 0);

  return (
    <section id="view-operational" className="space-y-6">
      {/* Notifikasi Feedback */}
      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl p-3.5 text-xs sm:text-sm font-semibold border ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-rose-50 text-rose-700 border-rose-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Header & Filter Tanggal Operasional */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Biaya Operasional Harian
            </h2>
            <p className="text-xs text-slate-500">
              Catat belanja bahan baku, kemasan, gas, dan kebutuhan usaha
              harian.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 self-start sm:self-auto">
          <Calendar className="w-4 h-4 text-indigo-600 shrink-0" />
          <div>
            <label
              htmlFor="operational-date"
              className="block text-[10px] font-bold uppercase text-slate-500"
            >
              Tanggal Transaksi
            </label>
            <input
              id="operational-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-sm font-bold text-slate-900 bg-transparent border-none focus:outline-none cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Ringkasan KPI Harian (2 Kartu) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase text-slate-500">
              Total Pengeluaran ({selectedDate || "..."})
            </span>
            <h3 className="text-2xl font-extrabold text-rose-600">
              {formatRupiah(totalDailyExpense)}
            </h3>
            <p className="text-[11px] text-slate-500">
              {expenses.length} item pengeluaran tercatat hari ini
            </p>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
            <Receipt className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase text-slate-500">
              Belanja Bahan Baku
            </span>
            <h3 className="text-2xl font-extrabold text-amber-700">
              {formatRupiah(totalRawMaterial)}
            </h3>
            <p className="text-[11px] text-slate-500">
              Otomatis terhitung ke HPP & Dashboard
            </p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Form Input Pengeluaran Baru (Responsif: 1 kolom di Mobile, 4 kolom di Laptop/PC) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-indigo-600" /> Tambah Catatan
          Pengeluaran
        </h3>

        <form
          onSubmit={handleAddExpense}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end"
        >
          <div className="lg:col-span-3 space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase">
              <Tag className="w-3.5 h-3.5 text-slate-500" /> Kategori
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium focus:border-indigo-500 focus:outline-none"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-5 space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase">
              <FileText className="w-3.5 h-3.5 text-slate-500" /> Keterangan
              Belanja
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Ikan tenggiri giling 2 kg & tepung tapioka"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase">
              Nominal (Rp)
            </label>
            <input
              type="number"
              required
              min="1"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="50000"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting || !selectedDate}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white py-2.5 px-4 text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>Simpan</span>
            </button>
          </div>
        </form>
      </div>

      {/* Tabel Daftar Pengeluaran pada Tanggal Terpilih */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            Rincian Pengeluaran Tanggal {selectedDate || "-"}
          </h3>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {expenses.length} Catatan
          </span>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600 mr-2" />
            <span className="text-xs sm:text-sm font-semibold">
              Memuat data pengeluaran tanggal {selectedDate}...
            </span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[11px] font-bold uppercase border-b border-slate-200">
                  <th className="py-3 px-4 w-12">#</th>
                  <th className="py-3 px-4 min-w-[160px]">Kategori</th>
                  <th className="py-3 px-4 min-w-[220px]">Keterangan</th>
                  <th className="py-3 px-4 text-right min-w-[130px]">
                    Nominal
                  </th>
                  <th className="py-3 px-4 text-center w-28">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {expenses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-slate-400 text-xs sm:text-sm"
                    >
                      Belum ada pengeluaran operasional tercatat pada tanggal{" "}
                      <span className="font-bold text-slate-600">
                        {selectedDate}
                      </span>
                      .
                    </td>
                  </tr>
                ) : (
                  expenses.map((item, idx) => {
                    const isEditing = editingId === item.id;
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3 px-4 font-bold text-slate-400">
                          {idx + 1}
                        </td>

                        <td className="py-3 px-4">
                          {isEditing ? (
                            <select
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value)}
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                            >
                              {EXPENSE_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${
                                item.category
                                  .toLowerCase()
                                  .includes("bahan baku")
                                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {item.category}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 font-medium text-slate-800">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editDescription}
                              onChange={(e) =>
                                setEditDescription(e.target.value)
                              }
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                          ) : (
                            item.description
                          )}
                        </td>

                        <td className="py-3 px-4 text-right font-extrabold text-rose-600 whitespace-nowrap">
                          {isEditing ? (
                            <input
                              type="number"
                              value={editAmount}
                              onChange={(e) => setEditAmount(e.target.value)}
                              className="w-28 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-right font-bold"
                            />
                          ) : (
                            formatRupiah(item.amount)
                          )}
                        </td>

                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(item.id)}
                                disabled={isSubmitting}
                                title="Simpan"
                                className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                title="Batal"
                                className="p-1.5 rounded-lg bg-slate-200 text-slate-700 hover:bg-slate-300 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEdit(item)}
                                title="Edit"
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                title="Hapus"
                                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};

export { Operational as OperationalModule };
export default Operational;
