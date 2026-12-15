"use client";

import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Calculator,
  Receipt,
  BookOpen,
  Settings as SettingsIcon,
  Store,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronUp,
  ChevronDown,
  LogOut,
} from "lucide-react";
import { Login } from "@/components/modules/Login";
import { Dashboard } from "@/components/modules/Dashboard";
import { SalesCalculator } from "@/components/modules/SalesCalculator";
import { Operational } from "@/components/modules/Operational";
import { Cashflow } from "@/components/modules/Cashflow";
import { Settings } from "@/components/modules/Settings";

type ActiveTab =
  | "dashboard"
  | "sales"
  | "operational"
  | "cashflow"
  | "settings";

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<string>("admin");
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);

  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [isNavOpen, setIsNavOpen] = useState<boolean>(true);

  // Cek sesi login dari sessionStorage saat halaman dimuat di client
  useEffect(() => {
    const token = sessionStorage.getItem("pos_auth_token");
    const savedRole = sessionStorage.getItem("pos_user_role");
    if (token === "authenticated_admin_session") {
      setIsAuthenticated(true);
      if (savedRole) setUserRole(savedRole);
    }
    setIsCheckingAuth(false);
  }, []);

  const handleLoginSuccess = (role: string) => {
    sessionStorage.setItem("pos_auth_token", "authenticated_admin_session");
    sessionStorage.setItem("pos_user_role", role || "admin");
    setUserRole(role || "admin");
    setIsAuthenticated(true);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Error saat logout:", error);
    } finally {
      sessionStorage.removeItem("pos_auth_token");
      sessionStorage.removeItem("pos_user_role");
      setIsAuthenticated(false);
      setActiveTab("dashboard");
    }
  };

  // Tampilkan layar kosong singkat saat memeriksa status sesi agar tidak berkedip
  if (isCheckingAuth) {
    return <div className="min-h-screen bg-slate-900" />;
  }

  // Tampilkan komponen Login asli yang terhubung ke Supabase jika belum login
  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const navItems: {
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "dashboard",
      label: "Dashboard",
      shortLabel: "Dashboard",
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: "sales",
      label: "Kalkulator Penjualan",
      shortLabel: "Penjualan",
      icon: <Calculator className="w-4 h-4 shrink-0" />,
    },
    {
      id: "operational",
      label: "Operasional",
      shortLabel: "Operasional",
      icon: <Receipt className="w-4 h-4 shrink-0" />,
    },
    {
      id: "cashflow",
      label: "Cashflow",
      shortLabel: "Cashflow",
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
    {
      id: "settings",
      label: "Pengaturan",
      shortLabel: "Setting",
      icon: <SettingsIcon className="w-4 h-4 shrink-0" />,
    },
  ];

  const activeNavObj = navItems.find((item) => item.id === activeTab);

  const handleSelectTab = (tabId: ActiveTab) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* TOP HEADER BAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-3">
            {/* Kiri: Tombol Toggle Navigasi + Brand Logo */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsNavOpen((prev) => !prev)}
                title={
                  isNavOpen ? "Sembunyikan Navigasi" : "Tampilkan Navigasi"
                }
                aria-label={
                  isNavOpen ? "Sembunyikan Navigasi" : "Tampilkan Navigasi"
                }
                className="hidden md:inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors cursor-pointer"
              >
                {isNavOpen ? (
                  <PanelLeftClose className="w-5 h-5" />
                ) : (
                  <PanelLeftOpen className="w-5 h-5" />
                )}
              </button>

              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
                  <Store className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div>
                  <h1 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                    KasirPro POS
                  </h1>
                  <p className="text-[11px] text-slate-500 hidden sm:block">
                    Sistem Manajemen POS & Keuangan
                  </p>
                </div>
              </div>
            </div>

            {/* Kanan: Indikator Modul Aktif, Toggle Menu Mobile & Tombol Logout */}
            <div className="flex items-center gap-2">
              <span className="md:hidden text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700">
                {activeNavObj?.shortLabel}
              </span>

              <button
                type="button"
                onClick={() => setIsNavOpen((prev) => !prev)}
                aria-expanded={isNavOpen}
                aria-label={isNavOpen ? "Sembunyikan Menu" : "Tampilkan Menu"}
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 text-xs font-bold hover:bg-indigo-50 hover:text-indigo-600 active:scale-95 transition-all cursor-pointer"
              >
                {isNavOpen ? (
                  <>
                    <ChevronUp className="w-4 h-4" /> Sembunyikan
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4" /> Menu
                  </>
                )}
              </button>

              {/* <button
                type="button"
                onClick={handleLogout}
                title="Keluar dari KasirPro"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs sm:text-sm font-bold hover:bg-rose-600 hover:text-white hover:border-rose-600 active:scale-95 transition-all cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Logout</span>
              </button> */}
            </div>
          </div>

          {/* NAVIGASI ATAS KHUSUS MOBILE (< md) */}
          {isNavOpen && (
            <nav
              aria-label="Navigasi Mobile"
              className="md:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2.5 border-t border-slate-100"
            >
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                    }`}
                  >
                    {item.icon}
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      {/* BODY UTAMA */}
      <div className="flex-1 flex w-full max-w-[1600px] mx-auto">
        {isNavOpen && (
          <aside
            aria-label="Navigasi Sidebar Desktop"
            className="hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col justify-between bg-white border-r border-slate-200 p-4 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto"
          >
            <div className="space-y-1.5">
              <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Menu Utama
              </div>
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer text-left ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="block text-[10px] font-semibold uppercase text-slate-400">
                  Role Aktif
                </span>
                <span className="text-xs font-bold text-slate-700 uppercase">
                  {userRole}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          </aside>
        )}

        <main className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-20">
          {activeTab === "dashboard" && <Dashboard />}
          {activeTab === "sales" && <SalesCalculator />}
          {activeTab === "operational" && <Operational />}
          {activeTab === "cashflow" && <Cashflow />}
          {activeTab === "settings" && <Settings />}
        </main>
      </div>
    </div>
  );
}
