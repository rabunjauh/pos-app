"use client";

import React, { useState } from "react";
import {
  Store,
  Lock,
  User,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  KeyRound,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";

interface LoginProps {
  onLoginSuccess: (userRole: string) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // State Modal Reset Password
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetUsername, setResetUsername] = useState("admin");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetStatus, setResetStatus] = useState<{
    type: "error" | "success";
    msg: string;
  } | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  // 🔑 HANDLER LOGIN
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        sessionStorage.setItem("pos_auth_token", "authenticated_admin_session");
        onLoginSuccess(data.user?.role || "admin");
      } else {
        setErrorMsg(data.error || "Username atau password tidak valid!");
      }
    } catch (error) {
      console.error("Error saat login:", error);
      setErrorMsg(
        "Gagal terhubung ke server login. Periksa koneksi jaringan Anda.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 🔄 HANDLER RESET PASSWORD
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetStatus(null);
    setIsResetting(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: resetUsername,
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setResetStatus({ type: "success", msg: data.message });
        setCurrentPassword("");
        setNewPassword("");
        setTimeout(() => {
          setIsResetModalOpen(false);
          setResetStatus(null);
        }, 2000);
      } else {
        setResetStatus({
          type: "error",
          msg: data.error || "Gagal mereset password.",
        });
      }
    } catch (error) {
      console.error("Error Reset Password:", error);
      setResetStatus({ type: "error", msg: "Terjadi kesalahan jaringan." });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-white p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg">
            <Store className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">
            KasirPro POS
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Masuk ke sistem manajemen POS & Keuangan
          </p>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs font-semibold text-rose-700 border border-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="mt-8 space-y-4" onSubmit={handleLogin}>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Username
            </label>
            <div className="relative mt-1">
              <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                placeholder="Masukkan username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setResetUsername(username || "admin");
                  setIsResetModalOpen(true);
                }}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Ubah Password?
              </button>
            </div>
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 pl-9 pr-9 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-bold text-white shadow-md transition-hover hover:bg-emerald-700 disabled:bg-slate-400"
          >
            {isLoading ? "Memverifikasi..." : "Masuk ke Sistem"}
          </button>
        </form>

        <div className="border-t border-slate-100 pt-4 text-center text-[11px] text-slate-400">
          KasirPro POS &copy; 2026 - Proteksi Akses Terenkripsi
        </div>
      </div>

      {/* MODAL DIALOG RESET PASSWORD */}
      <Modal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="Ubah / Reset Password Account"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          {resetStatus && (
            <div
              className={`flex items-center gap-2 rounded-lg p-3 text-xs font-semibold border ${
                resetStatus.type === "success"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}
            >
              {resetStatus.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{resetStatus.msg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Username Akun
            </label>
            <input
              type="text"
              required
              value={resetUsername}
              onChange={(e) => setResetUsername(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Password Saat Ini (Lama)
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Password Baru
            </label>
            <input
              type="password"
              required
              placeholder="Minimal 6 karakter"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setIsResetModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isResetting}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-400"
            >
              <KeyRound className="h-4 w-4" />
              {isResetting ? "Memperbarui..." : "Simpan Password Baru"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
