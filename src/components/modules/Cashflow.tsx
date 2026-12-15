"use client";

import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Calendar,
  ArrowDownLeft,
  ArrowUpRight,
  Scale,
  Search,
  FilterX,
  Loader2,
  AlertCircle,
  Layers,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface CashflowEntry {
  id: string;
  date: string;
  source: "Penjualan" | "Operasional";
  category: string;
  description: string;
  paymentMethod: string;
  type: "DEBIT" | "KREDIT";
  debit: number;
  credit: number;
}

interface GroupSummaryItem {
  category: string;
  count: number;
  total: number;
}

interface CashflowSummary {
  totalDebit: number;
  totalCredit: number;
  netBalance: number;
  debitGroups: GroupSummaryItem[];
  creditGroups: GroupSummaryItem[];
}

export const Cashflow: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Data Jurnal & Ringkasan Bulanan
  const [entries, setEntries] = useState<CashflowEntry[]>([]);
  const [summary, setSummary] = useState<CashflowSummary>({
    totalDebit: 0,
    totalCredit: 0,
    netBalance: 0,
    debitGroups: [],
    creditGroups: [],
  });

  // State Filter Tabel
  const [filterDate, setFilterDate] = useState<string>("");
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [filterDescription, setFilterDescription] = useState<string>("");
  const [filterFlowType, setFilterFlowType] = useState<
    "ALL" | "DEBIT" | "KREDIT"
  >("ALL");

  // State Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  useEffect(() => {
    setSelectedPeriod(new Date().toISOString().slice(0, 7));
  }, []);

  useEffect(() => {
    if (!selectedPeriod) return;
    fetchCashflowData(selectedPeriod);
  }, [selectedPeriod]);

  // Reset ke halaman 1 setiap kali kriteria filter atau jumlah baris per halaman berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [
    filterDate,
    filterCategory,
    filterDescription,
    filterFlowType,
    itemsPerPage,
    selectedPeriod,
  ]);

  const fetchCashflowData = async (period: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/cashflow?period=${period}`, {
        cache: "no-store",
      });
      const json = await res.json();

      if (res.ok && json.success) {
        setEntries(json.data.entries || []);
        setSummary(
          json.data.summary || {
            totalDebit: 0,
            totalCredit: 0,
            netBalance: 0,
            debitGroups: [],
            creditGroups: [],
          },
        );
      } else {
        setErrorMessage(json.error || "Gagal mengambil data mutasi kas.");
      }
    } catch (err) {
      console.error("Error fetch cashflow:", err);
      setErrorMessage("Gagal terhubung ke server database.");
    } finally {
      setIsLoading(false);
    }
  };

  // Daftar unik kategori dari entries bulan ini
  const uniqueCategories = Array.from(
    new Set(entries.map((e) => e.category)),
  ).sort();

  // Penyaringan Baris Jurnal Mutasi Kas Harian
  const filteredEntries = entries.filter((item) => {
    const matchDate = !filterDate || item.date === filterDate;
    const matchCategory =
      !filterCategory ||
      item.category.toLowerCase() === filterCategory.toLowerCase();
    const matchDescription =
      !filterDescription ||
      item.description.toLowerCase().includes(filterDescription.toLowerCase());
    const matchType = filterFlowType === "ALL" || item.type === filterFlowType;

    return matchDate && matchCategory && matchDescription && matchType;
  });

  // Perhitungan Pagination
  const totalItems = filteredEntries.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedEntries = filteredEntries.slice(startIndex, endIndex);

  // Generator nomor halaman ringkas (contoh: 1 ... 4 5 6 ... 12)
  const getPageNumbers = (): (number | "...")[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | "...")[] = [1];
    if (safeCurrentPage > 3) pages.push("...");

    const startPage = Math.max(2, safeCurrentPage - 1);
    const endPage = Math.min(totalPages - 1, safeCurrentPage + 1);
    for (let p = startPage; p <= endPage; p++) {
      pages.push(p);
    }

    if (safeCurrentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
  };

  const hasActiveFilters = Boolean(
    filterDate ||
    filterCategory ||
    filterDescription ||
    filterFlowType !== "ALL",
  );

  const resetAllFilters = () => {
    setFilterDate("");
    setFilterCategory("");
    setFilterDescription("");
    setFilterFlowType("ALL");
    setCurrentPage(1);
  };

  // Subtotal hasil filter pada footer tabel (menghitung seluruh data terfilter)
  const filteredDebitSum = filteredEntries.reduce((s, e) => s + e.debit, 0);
  const filteredCreditSum = filteredEntries.reduce((s, e) => s + e.credit, 0);
  const filteredNetSum = filteredDebitSum - filteredCreditSum;

  const formatRupiah = (val: number) => {
    const isNeg = val < 0;
    const formatted = Math.abs(val).toLocaleString("id-ID");
    return isNeg ? `-Rp ${formatted}` : `Rp ${formatted}`;
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <span className="ml-2 text-sm font-semibold text-slate-600">
          Memuat jurnal mutasi kas harian dari Supabase...
        </span>
      </div>
    );
  }

  return (
    <section id="view-cashflow" className="space-y-6">
      {errorMessage && (
        <div className="flex items-center gap-2 rounded-xl p-4 text-sm font-semibold border bg-rose-50 text-rose-700 border-rose-200">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Header & Pemilih Periode Bulanan */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase">
              Periode Laporan Bulanan
            </label>
            <input
              type="month"
              value={selectedPeriod}
              onChange={(e) => {
                setSelectedPeriod(e.target.value);
                resetAllFilters();
              }}
              className="text-sm font-bold text-slate-900 bg-transparent border-none focus:outline-none cursor-pointer"
            />
          </div>
        </div>

        {/* Filter Group By Tipe Arus Kas (Semua / Debit / Kredit) */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setFilterFlowType("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterFlowType === "ALL"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Semua ({entries.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterFlowType("DEBIT")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              filterFlowType === "DEBIT"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-emerald-700 hover:bg-emerald-50"
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" /> Debit (Masuk)
          </button>
          <button
            type="button"
            onClick={() => setFilterFlowType("KREDIT")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              filterFlowType === "KREDIT"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-rose-700 hover:bg-rose-50"
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" /> Kredit (Keluar)
          </button>
        </div>
      </div>

      {/* Kartu Ringkasan & Group By Debit vs Kredit Periode Bulanan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card Group Debit (Kas Masuk) */}
        <div
          onClick={() =>
            setFilterFlowType(filterFlowType === "DEBIT" ? "ALL" : "DEBIT")
          }
          className={`p-5 rounded-2xl border shadow-sm cursor-pointer transition-all space-y-3 ${
            filterFlowType === "DEBIT"
              ? "bg-emerald-50/90 border-emerald-400 ring-2 ring-emerald-200"
              : "bg-white border-slate-200 hover:border-emerald-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-emerald-700 flex items-center gap-1.5">
              <ArrowDownLeft className="w-4 h-4" /> Group Debit (Kas Masuk)
            </span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {summary.debitGroups.length} Kategori
            </span>
          </div>
          <p className="text-2xl font-extrabold text-emerald-700">
            {formatRupiah(summary.totalDebit)}
          </p>

          <div className="pt-2 border-t border-slate-100 space-y-1.5 max-h-36 overflow-y-auto">
            {summary.debitGroups.length === 0 ? (
              <p className="text-xs text-slate-400">
                Belum ada pemasukan bulan ini.
              </p>
            ) : (
              summary.debitGroups.map((g) => (
                <div
                  key={g.category}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFilterFlowType("DEBIT");
                    setFilterCategory(
                      filterCategory === g.category ? "" : g.category,
                    );
                  }}
                  className="flex justify-between items-center text-xs py-1 px-2 rounded-lg hover:bg-emerald-100/70 transition-colors"
                >
                  <span className="font-medium text-slate-700">
                    {g.category}{" "}
                    <span className="text-[10px] text-slate-400">
                      ({g.count}x)
                    </span>
                  </span>
                  <span className="font-bold text-emerald-700">
                    {formatRupiah(g.total)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Card Group Kredit (Kas Keluar) */}
        <div
          onClick={() =>
            setFilterFlowType(filterFlowType === "KREDIT" ? "ALL" : "KREDIT")
          }
          className={`p-5 rounded-2xl border shadow-sm cursor-pointer transition-all space-y-3 ${
            filterFlowType === "KREDIT"
              ? "bg-rose-50/90 border-rose-400 ring-2 ring-rose-200"
              : "bg-white border-slate-200 hover:border-rose-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-rose-700 flex items-center gap-1.5">
              <ArrowUpRight className="w-4 h-4" /> Group Kredit (Kas Keluar)
            </span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
              {summary.creditGroups.length} Kategori
            </span>
          </div>
          <p className="text-2xl font-extrabold text-rose-700">
            {formatRupiah(summary.totalCredit)}
          </p>

          <div className="pt-2 border-t border-slate-100 space-y-1.5 max-h-36 overflow-y-auto">
            {summary.creditGroups.length === 0 ? (
              <p className="text-xs text-slate-400">
                Belum ada pengeluaran bulan ini.
              </p>
            ) : (
              summary.creditGroups.map((g) => (
                <div
                  key={g.category}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFilterFlowType("KREDIT");
                    setFilterCategory(
                      filterCategory === g.category ? "" : g.category,
                    );
                  }}
                  className="flex justify-between items-center text-xs py-1 px-2 rounded-lg hover:bg-rose-100/70 transition-colors"
                >
                  <span className="font-medium text-slate-700">
                    {g.category}{" "}
                    <span className="text-[10px] text-slate-400">
                      ({g.count}x)
                    </span>
                  </span>
                  <span className="font-bold text-rose-700">
                    {formatRupiah(g.total)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Card Saldo Bersih Cashflow Bulanan */}
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900 text-white shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-indigo-400" /> Saldo Kas Bersih (
              {selectedPeriod})
            </span>
            <p
              className={`text-2xl font-extrabold ${
                summary.netBalance < 0 ? "text-rose-400" : "text-emerald-400"
              }`}
            >
              {formatRupiah(summary.netBalance)}
            </p>
            <p className="text-[11px] text-slate-400">
              Selisih total mutasi Debit dikurangi total mutasi Kredit bulan
              terpilih.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800 text-xs space-y-1 text-slate-300">
            <div className="flex justify-between">
              <span>Total Transaksi Masuk:</span>
              <span className="font-semibold text-emerald-400">
                {entries.filter((e) => e.type === "DEBIT").length} baris
              </span>
            </div>
            <div className="flex justify-between">
              <span>Total Transaksi Keluar:</span>
              <span className="font-semibold text-rose-400">
                {entries.filter((e) => e.type === "KREDIT").length} baris
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabel Jurnal Mutasi Kas Harian */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" /> Jurnal Mutasi Kas
              Harian
            </h3>
            <p className="text-xs text-slate-500">
              Menampilkan {totalItems === 0 ? 0 : startIndex + 1}–{endIndex}{" "}
              dari {totalItems} transaksi terfilter ({entries.length} total
              bulan {selectedPeriod}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {/* Selector Jumlah Baris per Halaman */}
            <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <span>Tampilkan:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                className="font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <span>baris</span>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors"
              >
                <FilterX className="w-3.5 h-3.5" /> Reset Filter
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase border-b border-slate-200">
                <th className="py-2.5 px-3">Tanggal</th>
                <th className="py-2.5 px-3">Sumber</th>
                <th className="py-2.5 px-3">Kategori</th>
                <th className="py-2.5 px-3">Keterangan</th>
                <th className="py-2.5 px-3">Metode</th>
                <th className="py-2.5 px-3 text-right text-emerald-700">
                  Debit (Masuk)
                </th>
                <th className="py-2.5 px-3 text-right text-rose-700">
                  Kredit (Keluar)
                </th>
              </tr>

              {/* Baris Filter Kolom: Tanggal, Kategori, dan Keterangan */}
              <tr className="bg-slate-50/70 border-b border-slate-200">
                <th className="py-2 px-3">
                  <input
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-normal text-slate-700 focus:border-indigo-500 focus:outline-none"
                  />
                </th>
                <th className="py-2 px-3">
                  <span className="text-[11px] font-normal text-slate-400 flex items-center gap-1">
                    <Layers className="w-3 h-3" /> Modul
                  </span>
                </th>
                <th className="py-2 px-3">
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-normal text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Semua Kategori</option>
                    {uniqueCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </th>
                <th className="py-2 px-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={filterDescription}
                      onChange={(e) => setFilterDescription(e.target.value)}
                      placeholder="Cari keterangan..."
                      className="w-full rounded-lg border border-slate-300 bg-white pl-7 pr-2 py-1 text-xs font-normal text-slate-700 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </th>
                <th className="py-2 px-3"></th>
                <th className="py-2 px-3"></th>
                <th className="py-2 px-3"></th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200/70 text-xs">
              {paginatedEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    {entries.length === 0
                      ? `Belum ada transaksi kas tercatat pada periode ${selectedPeriod}.`
                      : "Tidak ada mutasi kas yang cocok dengan kriteria filter."}
                  </td>
                </tr>
              ) : (
                paginatedEntries.map((row) => {
                  const isDebit = row.type === "DEBIT";
                  return (
                    <tr
                      key={row.id}
                      className={`transition-colors ${
                        isDebit
                          ? "bg-emerald-50/50 hover:bg-emerald-100/60"
                          : "bg-rose-50/55 hover:bg-rose-100/60"
                      }`}
                    >
                      <td className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">
                        {row.date}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            row.source === "Penjualan"
                              ? "bg-indigo-100 text-indigo-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {row.source}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">
                        {row.category}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {row.description}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {row.paymentMethod}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-700 whitespace-nowrap">
                        {row.debit > 0 ? formatRupiah(row.debit) : "-"}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-rose-700 whitespace-nowrap">
                        {row.credit > 0 ? formatRupiah(row.credit) : "-"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Footer Total Mutasi Hasil Filter */}
            {filteredEntries.length > 0 && (
              <tfoot>
                <tr className="bg-slate-900 text-white text-xs font-bold">
                  <td
                    colSpan={5}
                    className="py-3 px-3 text-right uppercase tracking-wider"
                  >
                    Total Mutasi Terfilter (Saldo Bersih:{" "}
                    {formatRupiah(filteredNetSum)})
                  </td>
                  <td className="py-3 px-3 text-right text-emerald-400 whitespace-nowrap">
                    {formatRupiah(filteredDebitSum)}
                  </td>
                  <td className="py-3 px-3 text-right text-rose-400 whitespace-nowrap">
                    {formatRupiah(filteredCreditSum)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Kontrol Navigasi Pagination */}
        {totalItems > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
            <span className="text-slate-500">
              Halaman{" "}
              <strong className="text-slate-800">{safeCurrentPage}</strong> dari{" "}
              <strong className="text-slate-800">{totalPages}</strong>
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Sebelumnya
              </button>

              {getPageNumbers().map((pageItem, idx) =>
                pageItem === "..." ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-2 py-1 text-slate-400"
                  >
                    ...
                  </span>
                ) : (
                  <button
                    key={pageItem}
                    type="button"
                    onClick={() => setCurrentPage(pageItem)}
                    className={`min-w-[30px] px-2.5 py-1.5 rounded-lg font-bold transition-colors ${
                      safeCurrentPage === pageItem
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {pageItem}
                  </button>
                ),
              )}

              <button
                type="button"
                disabled={safeCurrentPage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors"
              >
                Berikutnya <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export { Cashflow as CashflowModule };
export default Cashflow;
