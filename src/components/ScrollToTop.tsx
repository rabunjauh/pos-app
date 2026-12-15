"use client";

import React, { useState, useEffect } from "react";
import { ArrowUp } from "lucide-react";

export const ScrollToTop: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      const windowScroll = window.scrollY || document.documentElement.scrollTop;
      const mainEl = document.querySelector("main");
      const mainScroll = mainEl ? mainEl.scrollTop : 0;

      setIsVisible(windowScroll > 250 || mainScroll > 250);
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    const mainEl = document.querySelector("main");
    mainEl?.addEventListener("scroll", toggleVisibility, { passive: true });

    return () => {
      window.removeEventListener("scroll", toggleVisibility);
      mainEl?.removeEventListener("scroll", toggleVisibility);
    };
  }, []);

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const mainEl = document.querySelector("main");
    if (mainEl) {
      mainEl.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={handleScrollToTop}
      aria-label="Kembali ke atas"
      title="Kembali ke atas"
      className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-50 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 border border-indigo-500 hover:bg-indigo-700 active:scale-95 transition-all duration-200 cursor-pointer"
    >
      <ArrowUp className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.5]" />
    </button>
  );
};

export default ScrollToTop;
