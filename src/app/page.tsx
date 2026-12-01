"use client";

import React, { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { Dashboard } from "@/components/modules/Dashboard";
import { Cashflow } from "@/components/modules/Cashflow";
import { Operational } from "@/components/modules/Operational";
import { SalesCalculator } from "@/components/modules/SalesCalculator";
import { Settings } from "@/components/modules/Settings";

export default function Home() {
  const [activeTab, setActiveTab] = useState("dashboard");

  const getModuleTitle = () => {
    switch (activeTab) {
      case "dashboard":
        return "Ringkasan Eksekutif KPI";
      case "cashflow":
        return "Konsolidasi Arus Kas Harian";
      case "operational":
        return "Operasional & Belanja Bahan Baku";
      case "sales":
        return "Kalkulator Penjualan Harian";
      case "settings":
        return "Pengaturan Master Data";
      default:
        return "Dashboard";
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="flex-1 pl-64">
        <Header activeModuleTitle={getModuleTitle()} />
        <main className="p-6">
          {activeTab === "dashboard" && <Dashboard />}
          {activeTab === "cashflow" && <Cashflow />}
          {activeTab === "operational" && <Operational />}
          {activeTab === "sales" && <SalesCalculator />}
          {activeTab === "settings" && <Settings />}
        </main>
      </div>
    </div>
  );
}
