"use client";

import React, { useState } from "react";
import { Plus, ShoppingBag, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

interface OperationalExpenseItem {
  id: string;
  date: string;
  itemCategory: string;
  description: string;
  amount: number;
  paymentMethod: string;
}

export const Operational: React.FC = () => {
  // State Modal & Data Belanja
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expenses, setExpenses] = useState<OperationalExpenseItem[]>([
    {
      id: "1",
      date: "2026-11-01",
      itemCategory: "Bahan Baku Roti",
      description: "Roti tawar, keju, mayonnaise, ayam",
      amount: 250000,
      paymentMethod: "Transfer",
    },
  ]);

  // State Form Input
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    itemCategory: "",
    description: "",
    amount: "",
    paymentMethod: "Cash",
  });

  // Handle Form Submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.itemCategory || !formData.amount) return;

    const newExpense: OperationalExpenseItem = {
      id: Date.now().toString(),
      date: formData.date,
      itemCategory: formData.itemCategory,
      description: formData.description,
      amount: parseFloat(formData.amount) || 0,
      paymentMethod: formData.paymentMethod,
    };

    setExpenses([newExpense, ...expenses]);
    setIsModalOpen(false);

    // Reset Form
    setFormData({
      date: new Date().toISOString().split("T")[0],
      itemCategory: "",
      description: "",
      amount: "",
      paymentMethod: "Cash",
    });
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Operasional & Belanja Bahan Baku
          </h2>
          <p className="text-xs text-slate-500">
            Catat pengeluaran operasional dan pembelian stok harian
          </p>
        </div>
        {/* Tombol Tambah Belanja yang Sudah Berfungsi */}
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-hover hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" /> Tambah Belanja
        </button>
      </div>

      {/* Tabel Riwayat Belanja */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-100 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Bahan / Operasional</th>
              <th className="px-4 py-3">Rincian Item</th>
              <th className="px-4 py-3 text-right">Nominal</th>
              <th className="px-4 py-3">Metode Bayar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {expenses.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400">
                  Belum ada data belanja.
                </td>
              </tr>
            ) : (
              expenses.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 whitespace-nowrap">{item.date}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">
                    {item.itemCategory}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {item.description || "-"}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-rose-600 whitespace-nowrap">
                    Rp {item.amount.toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        item.paymentMethod === "Cash"
                          ? "bg-amber-100 text-amber-800"
                          : item.paymentMethod === "Gopay"
                            ? "bg-sky-100 text-sky-800"
                            : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {item.paymentMethod}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Form Tambah Belanja */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Input Belanja & Operasional Toko"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Tanggal
            </label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={(e) =>
                setFormData({ ...formData, date: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Nama Bahan Baku / Operasional
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Bahan Baku Roti, Biaya Listrik"
              value={formData.itemCategory}
              onChange={(e) =>
                setFormData({ ...formData, itemCategory: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Item Rincian (Detail)
            </label>
            <textarea
              rows={2}
              placeholder="Contoh: Roti tawar 5 bks, keju 2 blok, mayonnaise 1 pck"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Nominal Belanja (Rp)
              </label>
              <input
                type="number"
                required
                min="0"
                placeholder="0"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Metode Pembayaran
              </label>
              <select
                value={formData.paymentMethod}
                onChange={(e) =>
                  setFormData({ ...formData, paymentMethod: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              >
                <option value="Cash">Cash</option>
                <option value="Gopay">Gopay</option>
                <option value="Transfer">Transfer</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Simpan Belanja
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
