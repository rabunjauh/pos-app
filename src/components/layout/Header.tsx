"use client";

import React from "react";
import { Calendar, UserCircle } from "lucide-react";
import { useApp } from "@/context/AppContext";

interface HeaderProps {
  activeModuleTitle: string;
}

export const Header: React.FC<HeaderProps> = ({ activeModuleTitle }) => {
  const { period, setPeriod } = useApp();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6 shadow-sm">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-slate-800">
          {activeModuleTitle}
        </h1>
      </div>

      <div className="flex items-center gap-4">
        {/* Selector Periode Bulan */}
        <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm">
          <Calendar className="h-4 w-4 text-emerald-600" />
          <span className="text-xs text-slate-500 hidden sm:inline">
            Periode:
          </span>
          <input
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="bg-transparent text-slate-800 font-semibold focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
          <UserCircle className="h-8 w-8 text-slate-400" />
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-slate-700">
              Administrator
            </p>
            <p className="text-xs text-slate-400">Kasir & Keuangan</p>
          </div>
        </div>
      </div>
    </header>
  );
};
