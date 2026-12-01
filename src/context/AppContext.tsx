"use client";

import React, { createContext, useContext, useState } from "react";

interface AppContextType {
  period: string;
  setPeriod: (period: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [period, setPeriod] = useState("2026-11");

  return (
    <AppContext.Provider value={{ period, setPeriod }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
};
