"use client";

import React from "react";
import {
  LayoutDashboard,
  Wallet,
  ShoppingBag,
  Calculator,
  Settings as SettingsIcon,
  LogOut,
  Store,
} from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  onLogout,
}) => {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "cashflow", label: "Cashflow", icon: Wallet },
    { id: "operational", label: "Operasional", icon: ShoppingBag },
    { id: "sales", label: "Kalkulator Penjualan", icon: Calculator },
    { id: "settings", label: "Pengaturan Master", icon: SettingsIcon },
  ];

  // 🔑 Handler Logout dengan Pemanggilan API Backend
  const handleLogoutClick = async () => {
    if (!confirm("Apakah Anda yakin ingin keluar dari aplikasi?")) return;

    try {
      // 1. Hapus cookie pos_token dari server
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Gagal memanggil API logout:", error);
    } finally {
      // 2. Hapus token dari sessionStorage & trigger state logout parent
      sessionStorage.removeItem("pos_auth_token");
      onLogout();
    }
  };

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col justify-between border-r border-slate-200 bg-white p-4 shadow-sm">
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md">
            <Store className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-800">KasirPro POS</h1>
            <p className="text-[10px] text-slate-400">
              v1.0.0 &bull; Batam Edition
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700 shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? "text-emerald-600" : "text-slate-400"}`}
                />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tombol Logout (Di Bagian Bawah Sidebar) */}
      <div className="border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={handleLogoutClick}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" />
          Keluar (Logout)
        </button>
      </div>
    </aside>
  );
};
