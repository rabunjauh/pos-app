"use client";

import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Percent,
  AlertCircle,
  PlusCircle,
  ShoppingBag,
  PackageX,
  Users,
  CreditCard,
  Calendar,
  Loader2,
  Award,
  PieChart,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
} from "lucide-react";

interface TopProductItem {
  id: string;
  name: string;
  qty: number;
  revenue: number;
}

interface ExpenseCategoryItem {
  category: string;
  amount: number;
}

interface PiutangItem {
  customerName: string;
  debtDate: string;
  paidDate: string | null;
  totalDebt: number;
  totalPaid: number;
  unpaidAmount: number;
  details: string[];
}

interface BayarDimukaItem {
  customerName: string;
  dpDate: string;
  claimDate: string | null;
  totalDp: number;
  totalClaimed: number;
  remainingBalance: number;
  details: string[];
}

interface DashboardSummaryData {
  period: string;
  totalSales: number;
  totalPotentialSales: number;
  totalExpenses: number;
  netProfit: number;
  netProfitPercentage: number;
  totalKurangBayar: number;
  totalLebihBayar: number;
  totalBiayaBahanBaku: number;
  totalMakananTidakLaku: number;
  totalTransactions: number;
  topProducts: TopProductItem[];
  expensesByCategory: ExpenseCategoryItem[];
  piutangList: PiutangItem[];
  bayarDimukaList: BayarDimukaItem[];
}

export const Dashboard: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // State toggle untuk menampilkan riwayat yang sudah lunas / saldo DP habis
  const [showSettledPiutang, setShowSettledPiutang] = useState<boolean>(false);
  const [showSettledDp, setShowSettledDp] = useState<boolean>(false);

  const [summary, setSummary] = useState<DashboardSummaryData>({
    period: selectedPeriod,
    totalSales: 0,
    totalPotentialSales: 0,
    totalExpenses: 0,
    netProfit: 0,
    netProfitPercentage: 0,
    totalKurangBayar: 0,
    totalLebihBayar: 0,
    totalBiayaBahanBaku: 0,
    totalMakananTidakLaku: 0,
    totalTransactions: 0,
    topProducts: [],
    expensesByCategory: [],
    piutangList: [],
    bayarDimukaList: [],
  });

  // Set periode bulan saat ini di sisi browser (Client-side)
  useEffect(() => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    setSelectedPeriod(currentMonth);
  }, []);

  // Fetch data hanya setelah selectedPeriod terisi
  useEffect(() => {
    if (!selectedPeriod) return;
    fetchDashboardSummary(selectedPeriod);
  }, [selectedPeriod]);

  const fetchDashboardSummary = async (period: string) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/dashboard/summary?period=${period}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setSummary({
          period: json.data.period || period,
          totalSales: Number(json.data.totalSales) || 0,
          totalPotentialSales: Number(json.data.totalPotentialSales) || 0,
          totalExpenses: Number(json.data.totalExpenses) || 0,
          netProfit: Number(json.data.netProfit) || 0,
          netProfitPercentage: Number(json.data.netProfitPercentage) || 0,
          totalKurangBayar: Number(json.data.totalKurangBayar) || 0,
          totalLebihBayar: Number(json.data.totalLebihBayar) || 0,
          totalBiayaBahanBaku: Number(json.data.totalBiayaBahanBaku) || 0,
          totalMakananTidakLaku: Number(json.data.totalMakananTidakLaku) || 0,
          totalTransactions: Number(json.data.totalTransactions) || 0,
          topProducts: Array.isArray(json.data.topProducts)
            ? json.data.topProducts
            : [],
          expensesByCategory: Array.isArray(json.data.expensesByCategory)
            ? json.data.expensesByCategory
            : [],
          piutangList: Array.isArray(json.data.piutangList)
            ? json.data.piutangList
            : [],
          bayarDimukaList: Array.isArray(json.data.bayarDimukaList)
            ? json.data.bayarDimukaList
            : [],
        });
      } else {
        setErrorMsg(json.error || "Gagal memuat ringkasan dashboard.");
      }
    } catch (err) {
      console.error("Error fetch dashboard summary:", err);
      setErrorMsg("Gagal terhubung ke server database.");
    } finally {
      setIsLoading(false);
    }
  };

  const formatRupiah = (amount: number) => {
    const isNeg = amount < 0;
    const formatted = Math.abs(amount).toLocaleString("id-ID");
    return isNeg ? `-Rp ${formatted}` : `Rp ${formatted}`;
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <span className="ml-2 text-sm font-semibold text-slate-600">
          Memuat ringkasan performa & buku pembantu dari Supabase...
        </span>
      </div>
    );
  }

  // Filter Piutang Aktif vs Sudah Lunas
  const activePiutangList = summary.piutangList.filter(
    (p) => p.unpaidAmount > 0,
  );
  const settledPiutangCount =
    summary.piutangList.length - activePiutangList.length;
  const displayedPiutangList = showSettledPiutang
    ? summary.piutangList
    : activePiutangList;

  const totalUnpaidPiutang = activePiutangList.reduce(
    (sum, p) => sum + p.unpaidAmount,
    0,
  );

  // Filter Saldo DP Aktif vs Sudah Habis
  const activeDpList = summary.bayarDimukaList.filter(
    (d) => d.remainingBalance > 0,
  );
  const settledDpCount = summary.bayarDimukaList.length - activeDpList.length;
  const displayedDpList = showSettledDp
    ? summary.bayarDimukaList
    : activeDpList;

  const totalRemainingDpBalance = activeDpList.reduce(
    (sum, d) => sum + d.remainingBalance,
    0,
  );

  return (
    <section id="view-dashboard" className="space-y-6">
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl p-4 text-sm font-semibold border bg-rose-50 text-rose-700 border-rose-200">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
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
              Periode Dashboard Bulanan
            </label>
            <input
              type="month"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="text-sm font-bold text-slate-900 bg-transparent border-none focus:outline-none cursor-pointer"
            />
          </div>
        </div>
        <span className="text-xs text-slate-500">
          Rekapitulasi performa penjualan, biaya operasional, piutang, dan saldo
          DP customer.
        </span>
      </div>

      {/* BARIS 1 KPI UTAMA (4 Kartu): Omset, Pengeluaran, Net Profit, & Persentase Net Profit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Total Omset Aktual
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-slate-900">
            {formatRupiah(summary.totalSales)}
          </h3>
          <p className="text-[11px] font-semibold text-emerald-600">
            Dari {summary.totalTransactions} hari operasional tercatat
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Total Pengeluaran
            </span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-rose-600">
            {formatRupiah(summary.totalExpenses)}
          </h3>
          <p className="text-[11px] text-slate-500">
            Seluruh biaya operasional bulan {selectedPeriod}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Net Profit (Laba Bersih)
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <h3
            className={`text-2xl font-extrabold ${
              summary.netProfit < 0 ? "text-rose-600" : "text-indigo-700"
            }`}
          >
            {formatRupiah(summary.netProfit)}
          </h3>
          <p className="text-[11px] text-slate-500">
            Omset Aktual dikurangi Total Pengeluaran
          </p>
        </div>

        <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-400">
              Margin Net Profit (%)
            </span>
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <h3
            className={`text-2xl font-extrabold ${
              summary.netProfitPercentage < 0
                ? "text-rose-400"
                : "text-emerald-400"
            }`}
          >
            {summary.netProfitPercentage}%
          </h3>
          <p className="text-[11px] text-slate-400">
            Rasio laba bersih terhadap total omset aktual
          </p>
        </div>
      </div>

      {/* BARIS 2 KPI DETAIL (4 Kartu): Kurang Bayar, Lebih Bayar, Biaya Bahan Baku, Makanan Tidak Laku */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Total Kurang Bayar
            </span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-xl font-extrabold text-rose-600">
            {formatRupiah(summary.totalKurangBayar)}
          </h3>
          <p className="text-[11px] text-slate-500">
            Kategori Kurang Bayar pada Kalkulator Penjualan
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Total Lebih Bayar
            </span>
            <div className="p-2 bg-teal-50 text-teal-600 rounded-xl">
              <PlusCircle className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-xl font-extrabold text-teal-700">
            {formatRupiah(summary.totalLebihBayar)}
          </h3>
          <p className="text-[11px] text-slate-500">
            Kategori Lebih Bayar pada Kalkulator Penjualan
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Total Biaya Bahan Baku
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-xl font-extrabold text-amber-700">
            {formatRupiah(summary.totalBiayaBahanBaku)}
          </h3>
          <p className="text-[11px] text-slate-500">
            Kategori Belanja Bahan Baku di Modul Operasional
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Total Makanan Tidak Laku
            </span>
            <div className="p-2 bg-orange-50 text-orange-600 rounded-xl">
              <PackageX className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-xl font-extrabold text-orange-700">
            {formatRupiah(summary.totalMakananTidakLaku)}
          </h3>
          <p className="text-[11px] text-slate-500">
            Selisih omset potensial dikurangi terjual aktual
          </p>
        </div>
      </div>

      {/* BARIS 3: BUKU PEMBANTU PIUTANG PELANGGAN & SALDO BAYAR DIMUKA (DP) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CARD 1: DAFTAR PIUTANG CUSTOMER */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Users className="w-5 h-5 text-rose-600" /> Daftar Piutang
                  Customer
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-100 text-rose-700">
                  {activePiutangList.length} Aktif
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Menampilkan penghutang dengan sisa tagihan aktif.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {settledPiutangCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSettledPiutang((prev) => !prev)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors flex items-center gap-1.5 ${
                    showSettledPiutang
                      ? "bg-slate-800 text-white border-slate-800"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {showSettledPiutang ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Sembunyikan Lunas
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Riwayat Lunas (
                      {settledPiutangCount})
                    </>
                  )}
                </button>
              )}

              <div className="px-3 py-1 rounded-xl bg-rose-50 border border-rose-200 text-right">
                <span className="block text-[10px] font-semibold text-rose-600 uppercase">
                  Total Belum Dibayar
                </span>
                <span className="text-xs font-extrabold text-rose-700">
                  {formatRupiah(totalUnpaidPiutang)}
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[11px] font-bold uppercase border-b border-slate-200">
                  <th className="py-2.5 px-3">Penghutang</th>
                  <th className="py-2.5 px-3">Tgl Hutang</th>
                  <th className="py-2.5 px-3">Tgl Bayar</th>
                  <th className="py-2.5 px-3 text-right">Belum Dibayar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {displayedPiutangList.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      {summary.piutangList.length === 0
                        ? "Belum ada catatan piutang customer."
                        : "Tidak ada piutang aktif saat ini. Klik 'Riwayat Lunas' untuk melihat catatan sebelumnya."}
                    </td>
                  </tr>
                ) : (
                  displayedPiutangList.map((item, idx) => {
                    const isLunas = item.unpaidAmount === 0;
                    return (
                      <tr
                        key={`${item.customerName}-${idx}`}
                        className={`transition-colors ${
                          isLunas
                            ? "bg-emerald-50/40"
                            : "bg-rose-50/40 hover:bg-rose-50"
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-800">
                            {item.customerName}
                          </div>
                          {item.details.length > 0 && (
                            <div className="text-[10px] text-slate-500 truncate max-w-[160px]">
                              {item.details[item.details.length - 1]}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          {item.debtDate}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {item.paidDate ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <CheckCircle2 className="w-3 h-3" />{" "}
                              {item.paidDate}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                              <Clock className="w-3 h-3" /> Belum bayar
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {isLunas ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                              Lunas (Rp 0)
                            </span>
                          ) : (
                            <span className="font-extrabold text-rose-700">
                              {formatRupiah(item.unpaidAmount)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* CARD 2: SALDO BAYAR DIMUKA (DP) CUSTOMER */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-teal-600" /> Saldo Bayar
                  Dimuka (DP)
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-teal-100 text-teal-800">
                  {activeDpList.length} Aktif
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Menampilkan customer yang masih memiliki sisa deposit DP.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {settledDpCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSettledDp((prev) => !prev)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors flex items-center gap-1.5 ${
                    showSettledDp
                      ? "bg-slate-800 text-white border-slate-800"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {showSettledDp ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Sembunyikan Habis
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Riwayat Habis (
                      {settledDpCount})
                    </>
                  )}
                </button>
              )}

              <div className="px-3 py-1 rounded-xl bg-teal-50 border border-teal-200 text-right">
                <span className="block text-[10px] font-semibold text-teal-700 uppercase">
                  Total Sisa Balance DP
                </span>
                <span className="text-xs font-extrabold text-teal-800">
                  {formatRupiah(totalRemainingDpBalance)}
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[11px] font-bold uppercase border-b border-slate-200">
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Tgl Bayar Dimuka</th>
                  <th className="py-2.5 px-3">Tgl Ambil Jatah DP</th>
                  <th className="py-2.5 px-3 text-right">Sisa Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {displayedDpList.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      {summary.bayarDimukaList.length === 0
                        ? "Belum ada customer dengan saldo bayar dimuka (DP)."
                        : "Tidak ada saldo DP aktif saat ini. Klik 'Riwayat Habis' untuk melihat catatan sebelumnya."}
                    </td>
                  </tr>
                ) : (
                  displayedDpList.map((item, idx) => {
                    const isHabis = item.remainingBalance === 0;
                    return (
                      <tr
                        key={`${item.customerName}-${idx}`}
                        className={`transition-colors ${
                          isHabis
                            ? "bg-slate-50/70"
                            : "bg-teal-50/40 hover:bg-teal-50"
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-800">
                            {item.customerName}
                          </div>
                          {item.details.length > 0 && (
                            <div className="text-[10px] text-slate-500 truncate max-w-[160px]">
                              {item.details[item.details.length - 1]}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          {item.dpDate}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {item.claimDate ? (
                            <span className="text-indigo-700 font-semibold">
                              {item.claimDate}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">
                              Belum diambil
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {isHabis ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600">
                              Habis (Rp 0)
                            </span>
                          ) : (
                            <span className="font-extrabold text-teal-700">
                              {formatRupiah(item.remainingBalance)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* BARIS 4: PRODUK TERLARIS & RINCIAN PENGELUARAN PER KATEGORI */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2 border-b border-slate-100 pb-3">
            <Award className="w-5 h-5 text-amber-500" /> Produk Terlaris (
            {selectedPeriod})
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[11px] font-bold uppercase border-b border-slate-200">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Nama Produk</th>
                  <th className="py-2.5 px-3 text-center">Terjual</th>
                  <th className="py-2.5 px-3 text-right">Omset</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {summary.topProducts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      Belum ada data penjualan produk pada periode ini.
                    </td>
                  </tr>
                ) : (
                  summary.topProducts.map((prod, idx) => (
                    <tr key={prod.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">
                        {prod.name}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-indigo-600">
                        {prod.qty} Pcs
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                        {formatRupiah(prod.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2 border-b border-slate-100 pb-3">
            <PieChart className="w-5 h-5 text-rose-500" /> Rincian Biaya
            Operasional ({selectedPeriod})
          </h3>

          <div className="space-y-3">
            {summary.expensesByCategory.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Belum ada pengeluaran operasional pada periode ini.
              </p>
            ) : (
              summary.expensesByCategory.map((item) => {
                const percentage =
                  summary.totalExpenses > 0
                    ? Math.round((item.amount / summary.totalExpenses) * 100)
                    : 0;
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        {item.category} ({percentage}%)
                      </span>
                      <span className="font-bold text-rose-600">
                        {formatRupiah(item.amount)}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-500 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export { Dashboard as DashboardModule };
export default Dashboard;
