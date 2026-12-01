"use client";

import React from "react";
import {
  LayoutDashboard,
  Wallet,
  ShoppingBag,
  Calculator,
  Settings,
  Store,
} from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
}) => {
  const menuItems = [
    { id: "dashboard", label: "Dashboard KPI", icon: LayoutDashboard },
    { id: "cashflow", label: "Arus Kas Harian", icon: Wallet },
    { id: "operational", label: "Operasional & Belanja", icon: ShoppingBag },
    { id: "sales", label: "Kalkulator Penjualan", icon: Calculator },
    { id: "settings", label: "Pengaturan Master", icon: Settings },
  ];

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col border-r border-slate-200 bg-slate-900 text-white">
      <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-6">
        <Store className="h-7 w-7 text-emerald-400" />
        <span className="text-lg font-bold tracking-wide text-white">
          KasirPro POS
        </span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all ${
                isActive
                  ? "bg-emerald-600 text-white shadow-md"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}
            >
              <Icon
                className={`h-5 w-5 ${isActive ? "text-white" : "text-slate-400"}`}
              />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4 text-center text-xs text-slate-500">
        &copy; 2026 KasirPro v2.0
      </div>
    </aside>
  );
};
