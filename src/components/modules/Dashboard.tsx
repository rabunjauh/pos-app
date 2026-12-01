"use client";

import React from "react";
import { StatCard } from "@/components/ui/StatCard";
import {
  DollarSign,
  TrendingUp,
  Percent,
  ShoppingBag,
  Receipt,
  AlertCircle,
  CheckCircle,
  PackageX,
} from "lucide-react";

export const Dashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* 8 Panel Kartu Ringkasan KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Omset Penjualan"
          value="Rp 16.611.000"
          colorTheme="emerald"
          icon={DollarSign}
        />
        <StatCard
          title="Net Profit"
          value="Rp 6.971.840"
          colorTheme="blue"
          icon={TrendingUp}
        />
        <StatCard
          title="Margin Profit"
          value="41.97%"
          colorTheme="indigo"
          icon={Percent}
        />
        <StatCard
          title="Biaya Bahan Baku"
          value="Rp 8.435.060"
          colorTheme="rose"
          icon={ShoppingBag}
        />
        <StatCard
          title="Biaya Operasional"
          value="Rp 0"
          colorTheme="amber"
          icon={Receipt}
        />
        <StatCard
          title="Makanan Tidak Laku"
          value="Rp 0"
          colorTheme="purple"
          icon={PackageX}
        />
        <StatCard
          title="Total Kurang Bayar"
          value="Rp 102.000"
          colorTheme="rose"
          icon={AlertCircle}
        />
        <StatCard
          title="Total Lebih Bayar"
          value="Rp 231.000"
          colorTheme="emerald"
          icon={CheckCircle}
        />
      </div>

      {/* Area Grafik Analisis */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-bold text-slate-800">
          Grafik Analisis Pemasukan vs Pengeluaran
        </h3>
        <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400">
          [Visualisasi Grafik Chart.js - Render Harian Pemasukan vs Pengeluaran]
        </div>
      </div>
    </div>
  );
};
