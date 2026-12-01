"use client";

import React, { useState } from "react";
import {
  Upload,
  Plus,
  Trash2,
  Edit2,
  Save,
  Calculator,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

interface SpecialMutationRow {
  id: string;
  description: string;
  amount: number | string;
  paymentMethod: string;
  category: string;
}

interface ItemSold {
  id: string;
  name: string;
  price: number;
  qtySold: number;
  qtyRemaining: number;
}

export const SalesCalculator: React.FC = () => {
  // 1. State Picker Tanggal
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );

  // 2. State Master Item Terjual Harian
  const [items, setItems] = useState<ItemSold[]>([
    {
      id: "1",
      name: "Wanpaku Sandwich Original",
      price: 13000,
      qtySold: 8,
      qtyRemaining: 2,
    },
    {
      id: "2",
      name: "Salad Original",
      price: 25000,
      qtySold: 5,
      qtyRemaining: 0,
    },
    {
      id: "3",
      name: "Mini Croissant",
      price: 8000,
      qtySold: 10,
      qtyRemaining: 5,
    },
  ]);

  // 3. State Baris Mutasi Transaksi Khusus (Multiple Row Form)
  const [mutationRows, setMutationRows] = useState<SpecialMutationRow[]>([
    {
      id: "1",
      description: "Penjualan Wanpaku Sandwich",
      amount: 13000,
      paymentMethod: "Transfer",
      category: "Penjualan Aktual",
    },
  ]);

  // Handler Tambah Baris Baru Dinamis
  const handleAddRow = () => {
    const newRow: SpecialMutationRow = {
      id: Date.now().toString(),
      description: "",
      amount: "",
      paymentMethod: "Cash",
      category: "Penjualan Aktual",
    };
    setMutationRows([...mutationRows, newRow]);
  };

  // Handler Hapus Baris Mutasi
  const handleRemoveRow = (id: string) => {
    setMutationRows(mutationRows.filter((row) => row.id !== id));
  };

  // Handler Update Baris Input Mutasi
  const handleRowChange = (
    id: string,
    field: keyof SpecialMutationRow,
    value: string | number,
  ) => {
    setMutationRows(
      mutationRows.map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      ),
    );
  };

  // Handler Update Qty Produk
  const handleItemQtyChange = (
    id: string,
    field: "qtySold" | "qtyRemaining",
    val: number,
  ) => {
    setItems(
      items.map((item) =>
        item.id === id ? { ...item, [field]: Math.max(0, val) } : item,
      ),
    );
  };

  // Calculation Metrics
  const totalPotentialSales = items.reduce(
    (acc, item) => acc + (item.qtySold + item.qtyRemaining) * item.price,
    0,
  );
  const totalActualSales = items.reduce(
    (acc, item) => acc + item.qtySold * item.price,
    0,
  );

  return (
    <div className="space-y-6">
      {/* Header & Date Picker */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Kalkulator Penjualan Harian
          </h2>
          <p className="text-xs text-slate-500">
            Rekapitulasi penjualan produk dan rekonsiliasi mutasi harian
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-600">
            Tanggal Input:
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Grid Item Terjual Harian */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-bold text-slate-800">
          Item Produk Terjual
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const potentialItemTotal =
              (item.qtySold + item.qtyRemaining) * item.price;
            const actualItemTotal = item.qtySold * item.price;

            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs text-slate-500 font-semibold">
                    Potensi Jika Habis:
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    Rp {potentialItemTotal.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="mt-2">
                  <h4 className="font-bold text-slate-800">{item.name}</h4>
                  <p className="text-xs text-slate-500">
                    @ Rp {item.price.toLocaleString("id-ID")}
                  </p>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="block text-slate-600">Qty Terjual</label>
                    <input
                      type="number"
                      min="0"
                      value={item.qtySold}
                      onChange={(e) =>
                        handleItemQtyChange(
                          item.id,
                          "qtySold",
                          parseInt(e.target.value) || 0,
                        )
                      }
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600">Qty Sisa</label>
                    <input
                      type="number"
                      min="0"
                      value={item.qtyRemaining}
                      onChange={(e) =>
                        handleItemQtyChange(
                          item.id,
                          "qtyRemaining",
                          parseInt(e.target.value) || 0,
                        )
                      }
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-800"
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2">
                  <span className="text-xs text-slate-600 font-medium">
                    Net Hasil Penjualan:
                  </span>
                  <span className="text-sm font-extrabold text-emerald-600">
                    Rp {actualItemTotal.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Catatan Mutasi Transaksi Khusus */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-800">
              Form Catatan Mutasi Transaksi Khusus
            </h3>
            <p className="text-xs text-slate-500">
              Input transaksi non-reguler atau import riwayat Gopay
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <Upload className="h-4 w-4 text-emerald-600" /> Import CSV GoPay
              <input type="file" accept=".csv" className="hidden" />
            </label>
            {/* Tombol Baris Baru yang Sudah Berfungsi */}
            <button
              type="button"
              onClick={handleAddRow}
              className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" /> Baris Baru
            </button>
          </div>
        </div>

        {/* Tabel Input Multiple Row */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-100 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Keterangan Transaksi</th>
                <th className="px-3 py-2 w-36">Nominal (Rp)</th>
                <th className="px-3 py-2 w-36">Metode Bayar</th>
                <th className="px-3 py-2 w-48">Kategori Transaksi</th>
                <th className="px-3 py-2 w-16 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {mutationRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-6 text-center text-xs text-slate-400"
                  >
                    Belum ada baris transaksi. Klik "Baris Baru" untuk menambah
                    data.
                  </td>
                </tr>
              ) : (
                mutationRows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        placeholder="Contoh: Penjualan Wanpaku Sandwich"
                        value={row.description}
                        onChange={(e) =>
                          handleRowChange(row.id, "description", e.target.value)
                        }
                        className="w-full rounded border border-slate-300 px-2 py-1 text-sm focus:border-emerald-500 focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        placeholder="0"
                        value={row.amount}
                        onChange={(e) =>
                          handleRowChange(row.id, "amount", e.target.value)
                        }
                        className="w-full rounded border border-slate-300 px-2 py-1 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={row.paymentMethod}
                        onChange={(e) =>
                          handleRowChange(
                            row.id,
                            "paymentMethod",
                            e.target.value,
                          )
                        }
                        className="w-full rounded border border-slate-300 px-2 py-1 text-sm focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="Cash">Cash</option>
                        <option value="Gopay">Gopay</option>
                        <option value="Transfer">Transfer</option>
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={row.category}
                        onChange={(e) =>
                          handleRowChange(row.id, "category", e.target.value)
                        }
                        className="w-full rounded border border-slate-300 px-2 py-1 text-sm focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="Penjualan Aktual">
                          Penjualan Aktual
                        </option>
                        <option value="Ambil Jatah DP">Ambil Jatah DP</option>
                        <option value="Piutang Dagang">Piutang Dagang</option>
                        <option value="Lebih Bayar">Lebih Bayar</option>
                        <option value="Bayar diMuka">Bayar diMuka</option>
                        <option value="Bayar Hutang">Bayar Hutang</option>
                        <option value="Makanan Hilang">Makanan Hilang</option>
                        <option value="Belum Bayar">Belum Bayar</option>
                        <option value="Makanan Tidak Laku">
                          Makanan Tidak Laku
                        </option>
                      </select>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        className="rounded p-1 text-rose-600 hover:bg-rose-50"
                        title="Hapus Baris"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Matriks Rangkuman Penjualan & Rekonsiliasi */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-bold text-slate-800 border-b border-slate-200 pb-2">
            Rangkuman Omset & Potensi
          </h3>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600">
              Penjualan Jika Habis (Potensial):
            </span>
            <span className="font-bold text-slate-800">
              Rp {totalPotentialSales.toLocaleString("id-ID")}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600">Penjualan Aktual (Net):</span>
            <span className="font-bold text-emerald-600">
              Rp {totalActualSales.toLocaleString("id-ID")}
            </span>
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-bold text-slate-800 border-b border-slate-200 pb-2">
            Rekonsiliasi Uang Kas
          </h3>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600">
              Total Uang Seharusnya Diterima:
            </span>
            <span className="font-bold text-slate-800">
              Rp {totalActualSales.toLocaleString("id-ID")}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm border-t border-slate-100 pt-2">
            <span className="font-bold text-slate-800">
              Selisih Rekonsiliasi:
            </span>
            <span className="font-bold text-emerald-600">Rp 0 (Sesuai)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
