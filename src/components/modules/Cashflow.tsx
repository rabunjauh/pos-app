"use client";

import React, { useState } from "react";
import { Search, Filter } from "lucide-react";

export const Cashflow: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [filterDate, setFilterDate] = useState("");

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h2 className="text-lg font-bold text-slate-800">
          Konsolidasi Arus Kas Harian
        </h2>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="">Semua Kategori</option>
            <option value="Penjualan">Penjualan Aktual</option>
            <option value="Belanja">Belanja Bahan</option>
          </select>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari keterangan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-100 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Keterangan</th>
              <th className="px-4 py-3 text-right">Debit (Masuk)</th>
              <th className="px-4 py-3 text-right">Kredit (Keluar)</th>
              <th className="px-4 py-3 text-right">Saldo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            <tr>
              <td className="px-4 py-3">01 Nov 2026</td>
              <td className="px-4 py-3">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                  Penjualan
                </span>
              </td>
              <td className="px-4 py-3">Hasil Penjualan Harian</td>
              <td className="px-4 py-3 text-right text-emerald-600 font-semibold">
                Rp 550.000
              </td>
              <td className="px-4 py-3 text-right text-slate-400">-</td>
              <td className="px-4 py-3 text-right font-bold text-slate-800">
                Rp 550.000
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
