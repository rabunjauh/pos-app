"use client";

import React, { useState, useEffect } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  DollarSign,
  Tag,
  CreditCard,
  Package,
  Download,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";

interface ProductItem {
  id: string;
  name: string;
  price: number;
}

interface CategoryItem {
  id: string;
  name: string;
  type: "Pemasukan" | "Pengeluaran";
}

interface PaymentMethodItem {
  id: string;
  name: string;
}

const exportToCSV = (filename: string, rows: object[]) => {
  if (!rows || !rows.length) return;
  const separator = ",";
  const keys = Object.keys(rows[0]);
  const csvContent =
    keys.join(separator) +
    "\n" +
    rows
      .map((row: any) =>
        keys
          .map((k) => {
            let cell = row[k] === null || row[k] === undefined ? "" : row[k];
            cell =
              cell instanceof Date ? cell.toLocaleString() : cell.toString();
            cell = cell.replace(/"/g, '""');
            if (cell.search(/("|,|\n)/g) >= 0) cell = `"${cell}"`;
            return cell;
          })
          .join(separator),
      )
      .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `${filename}_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

export const SettingsModule: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);

  // 1. State Uang Kembalian (Float)
  const [floatAmount, setFloatAmount] = useState<number>(500000);
  const [isSavedFloat, setIsSavedFloat] = useState<boolean>(false);

  // 2. State Master Item & Harga Produk
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(
    null,
  );
  const [productForm, setProductForm] = useState({ name: "", price: "" });

  // 3. State Master Kategori Transaksi
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(
    null,
  );
  const [categoryForm, setCategoryForm] = useState<{
    name: string;
    type: "Pemasukan" | "Pengeluaran";
  }>({
    name: "",
    type: "Pemasukan",
  });

  // 4. State Master Metode Pembayaran
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodItem[]>([]);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] =
    useState<PaymentMethodItem | null>(null);
  const [paymentForm, setPaymentForm] = useState({ name: "" });

  // 🔍 Fetch Data Awal dari Database Supabase
  useEffect(() => {
    fetchSettingsData();
  }, []);

  const fetchSettingsData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/settings");
      const json = await res.json();
      if (res.ok && json.success) {
        setFloatAmount(json.data.floatAmount);
        setProducts(json.data.products || []);
        setCategories(json.data.categories || []);
        setPaymentMethods(json.data.paymentMethods || []);
      }
    } catch (err) {
      console.error("Gagal memuat settings data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Handlers Uang Kembalian (Float)
  const handleSaveFloat = async () => {
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "saveFloat", payload: { floatAmount } }),
      });
      if (res.ok) {
        setIsSavedFloat(true);
        setTimeout(() => setIsSavedFloat(false), 2000);
      }
    } catch (err) {
      console.error("Gagal menyimpan float:", err);
    }
  };

  // Handlers Produk
  const handleOpenProductModal = (product?: ProductItem) => {
    if (product) {
      setEditingProduct(product);
      setProductForm({ name: product.name, price: product.price.toString() });
    } else {
      setEditingProduct(null);
      setProductForm({ name: "", price: "" });
    }
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name || !productForm.price) return;

    try {
      if (editingProduct) {
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entity: "product",
            id: editingProduct.id,
            payload: productForm,
          }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setProducts(
            products.map((p) => (p.id === editingProduct.id ? json.data : p)),
          );
        }
      } else {
        const res = await fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "createProduct",
            payload: productForm,
          }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setProducts([json.data, ...products]);
        }
      }
      setIsProductModalOpen(false);
    } catch (err) {
      console.error("Gagal menyimpan produk:", err);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus produk ini?")) return;
    try {
      const res = await fetch(`/api/settings?entity=product&id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProducts(products.filter((p) => p.id !== id));
      }
    } catch (err) {
      console.error("Gagal menghapus produk:", err);
    }
  };

  // Handlers Kategori Transaksi
  const handleOpenCategoryModal = (category?: CategoryItem) => {
    if (category) {
      setEditingCategory(category);
      setCategoryForm({ name: category.name, type: category.type });
    } else {
      setEditingCategory(null);
      setCategoryForm({ name: "", type: "Pemasukan" });
    }
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name) return;

    try {
      if (editingCategory) {
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entity: "category",
            id: editingCategory.id,
            payload: categoryForm,
          }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setCategories(
            categories.map((c) =>
              c.id === editingCategory.id ? json.data : c,
            ),
          );
        }
      } else {
        const res = await fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "createCategory",
            payload: categoryForm,
          }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setCategories([json.data, ...categories]);
        }
      }
      setIsCategoryModalOpen(false);
    } catch (err) {
      console.error("Gagal menyimpan kategori:", err);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus kategori ini?")) return;
    try {
      const res = await fetch(`/api/settings?entity=category&id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCategories(categories.filter((c) => c.id !== id));
      }
    } catch (err) {
      console.error("Gagal menghapus kategori:", err);
    }
  };

  // Handlers Metode Pembayaran
  const handleOpenPaymentModal = (pm?: PaymentMethodItem) => {
    if (pm) {
      setEditingPayment(pm);
      setPaymentForm({ name: pm.name });
    } else {
      setEditingPayment(null);
      setPaymentForm({ name: "" });
    }
    setIsPaymentModalOpen(true);
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentForm.name) return;

    try {
      if (editingPayment) {
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entity: "payment",
            id: editingPayment.id,
            payload: paymentForm,
          }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setPaymentMethods(
            paymentMethods.map((p) =>
              p.id === editingPayment.id ? json.data : p,
            ),
          );
        }
      } else {
        const res = await fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "createPayment",
            payload: paymentForm,
          }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setPaymentMethods([json.data, ...paymentMethods]);
        }
      }
      setIsPaymentModalOpen(false);
    } catch (err) {
      console.error("Gagal menyimpan metode pembayaran:", err);
    }
  };

  const handleDeletePayment = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus metode pembayaran ini?"))
      return;
    try {
      const res = await fetch(`/api/settings?entity=payment&id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPaymentMethods(paymentMethods.filter((p) => p.id !== id));
      }
    } catch (err) {
      console.error("Gagal menghapus metode pembayaran:", err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <span className="ml-2 text-sm font-semibold text-slate-600">
          Memuat data dari database Supabase...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Setting Uang Kembalian (Float) */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-4">
          <DollarSign className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold text-slate-800">
            Setting Uang Kembalian Standar (Float)
          </h2>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nominal Standard Uang Kas Pegangan / Kembalian Harian (Rp)
            </label>
            <input
              type="number"
              min="0"
              value={floatAmount}
              onChange={(e) => setFloatAmount(parseFloat(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveFloat}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <Save className="h-4 w-4" />{" "}
            {isSavedFloat ? "Tersimpan!" : "Simpan Float"}
          </button>
        </div>
      </div>

      {/* 2, 3, 4. Grid Master Data */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Master Item & Harga Product */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800">
                  Master Item & Harga
                </h3>
              </div>
              <button
                type="button"
                onClick={() => handleOpenProductModal()}
                className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600 hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah
              </button>
            </div>

            <div className="space-y-2">
              {products.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Belum ada produk
                </p>
              ) : (
                products.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3 hover:bg-slate-100/80"
                  >
                    <div>
                      <p className="font-semibold text-sm text-slate-800">
                        {product.name}
                      </p>
                      <p className="text-xs font-medium text-emerald-600">
                        Rp {product.price.toLocaleString("id-ID")}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenProductModal(product)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Edit"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(product.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="Hapus"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Master Kategori Transaksi */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Tag className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800">Kategori Transaksi</h3>
              </div>
              <button
                type="button"
                onClick={() => handleOpenCategoryModal()}
                className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600 hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah
              </button>
            </div>

            <div className="space-y-2">
              {categories.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Belum ada kategori
                </p>
              ) : (
                categories.map((category) => (
                  <div
                    key={category.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3 hover:bg-slate-100/80"
                  >
                    <div>
                      <p className="font-semibold text-sm text-slate-800">
                        {category.name}
                      </p>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          category.type === "Pemasukan"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {category.type}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenCategoryModal(category)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Edit"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(category.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="Hapus"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Master Metode Pembayaran */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800">Metode Pembayaran</h3>
              </div>
              <button
                type="button"
                onClick={() => handleOpenPaymentModal()}
                className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600 hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah
              </button>
            </div>

            <div className="space-y-2">
              {paymentMethods.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Belum ada metode pembayaran
                </p>
              ) : (
                paymentMethods.map((pm) => (
                  <div
                    key={pm.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3 hover:bg-slate-100/80"
                  >
                    <p className="font-semibold text-sm text-slate-800">
                      {pm.name}
                    </p>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenPaymentModal(pm)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Edit"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePayment(pm.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="Hapus"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Section Backup Data System (Export CSV) */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-4">
          <Download className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold text-slate-800">
            Backup Data Sistem (Export CSV)
          </h2>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Unduh salinan cadangan data master dan riwayat transaksi dalam format
          CSV untuk diarsipkan atau dibuka di Excel.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => exportToCSV("backup_master_produk", products)}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" /> Export Data
            Produk (CSV)
          </button>
          <button
            type="button"
            onClick={() => exportToCSV("backup_kategori_transaksi", categories)}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" /> Export
            Kategori Transaksi (CSV)
          </button>
          <button
            type="button"
            onClick={() =>
              exportToCSV("backup_metode_pembayaran", paymentMethods)
            }
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" /> Export
            Metode Pembayaran (CSV)
          </button>

          <a
            href="/api/export/excel"
            download
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Semua Data ke Excel (.xlsx)</span>
          </a>
        </div>
      </div>

      {/* Modal Input/Edit Produk */}
      <Modal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        title={
          editingProduct ? "Edit Master Produk" : "Tambah Master Produk Baru"
        }
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Nama Produk
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Wanpaku Sandwich"
              value={productForm.name}
              onChange={(e) =>
                setProductForm({ ...productForm, name: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Harga Jual (Rp)
            </label>
            <input
              type="number"
              required
              min="0"
              placeholder="0"
              value={productForm.price}
              onChange={(e) =>
                setProductForm({ ...productForm, price: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setIsProductModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Simpan Produk
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Input/Edit Kategori */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title={
          editingCategory
            ? "Edit Kategori Transaksi"
            : "Tambah Kategori Transaksi Baru"
        }
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Nama Kategori
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Penjualan Paket, Sewa Tempat"
              value={categoryForm.name}
              onChange={(e) =>
                setCategoryForm({ ...categoryForm, name: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Jenis Arus Kas
            </label>
            <select
              value={categoryForm.type}
              onChange={(e) =>
                setCategoryForm({
                  ...categoryForm,
                  type: e.target.value as "Pemasukan" | "Pengeluaran",
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            >
              <option value="Pemasukan">Pemasukan (Debit)</option>
              <option value="Pengeluaran">Pengeluaran (Kredit)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Simpan Kategori
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Input/Edit Metode Pembayaran */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title={
          editingPayment
            ? "Edit Metode Pembayaran"
            : "Tambah Metode Pembayaran Baru"
        }
      >
        <form onSubmit={handleSavePayment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Nama Metode Pembayaran
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: QRIS BCA, ShopeePay"
              value={paymentForm.name}
              onChange={(e) =>
                setPaymentForm({ ...paymentForm, name: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setIsPaymentModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Simpan Metode
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export { SettingsModule as Settings };
export default SettingsModule;
