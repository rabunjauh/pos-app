"use client";

import React, { useState } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  DollarSign,
  Tag,
  CreditCard,
  Package,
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

export const Settings: React.FC = () => {
  // 1. State Uang Kembalian (Float)
  const [floatAmount, setFloatAmount] = useState<number>(500000);
  const [isSavedFloat, setIsSavedFloat] = useState<boolean>(false);

  // 2. State Master Item & Harga Produk
  const [products, setProducts] = useState<ProductItem[]>([
    { id: "1", name: "Wanpaku Sandwich Original", price: 13000 },
    { id: "2", name: "Salad Original", price: 25000 },
    { id: "3", name: "Mini Croissant", price: 8000 },
  ]);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(
    null,
  );
  const [productForm, setProductForm] = useState({ name: "", price: "" });

  // 3. State Master Kategori Transaksi
  const [categories, setCategories] = useState<CategoryItem[]>([
    { id: "1", name: "Penjualan Aktual", type: "Pemasukan" },
    { id: "2", name: "Piutang Dagang", type: "Pemasukan" },
    { id: "3", name: "Lebih Bayar", type: "Pemasukan" },
    { id: "4", name: "Belanja Bahan Baku", type: "Pengeluaran" },
    { id: "5", name: "Operasional Toko", type: "Pengeluaran" },
    { id: "6", name: "Makanan Tidak Laku", type: "Pengeluaran" },
  ]);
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
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodItem[]>([
    { id: "1", name: "Cash" },
    { id: "2", name: "Gopay" },
    { id: "3", name: "Transfer Rekening" },
  ]);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] =
    useState<PaymentMethodItem | null>(null);
  const [paymentForm, setPaymentForm] = useState({ name: "" });

  // Handlers Uang Kembalian
  const handleSaveFloat = () => {
    setIsSavedFloat(true);
    setTimeout(() => setIsSavedFloat(false), 2000);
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

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name || !productForm.price) return;

    if (editingProduct) {
      setProducts(
        products.map((p) =>
          p.id === editingProduct.id
            ? {
                ...p,
                name: productForm.name,
                price: parseFloat(productForm.price) || 0,
              }
            : p,
        ),
      );
    } else {
      const newProd: ProductItem = {
        id: Date.now().toString(),
        name: productForm.name,
        price: parseFloat(productForm.price) || 0,
      };
      setProducts([...products, newProd]);
    }
    setIsProductModalOpen(false);
  };

  const handleDeleteProduct = (id: string) => {
    setProducts(products.filter((p) => p.id !== id));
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

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name) return;

    if (editingCategory) {
      setCategories(
        categories.map((c) =>
          c.id === editingCategory.id
            ? { ...c, name: categoryForm.name, type: categoryForm.type }
            : c,
        ),
      );
    } else {
      const newCat: CategoryItem = {
        id: Date.now().toString(),
        name: categoryForm.name,
        type: categoryForm.type,
      };
      setCategories([...categories, newCat]);
    }
    setIsCategoryModalOpen(false);
  };

  const handleDeleteCategory = (id: string) => {
    setCategories(categories.filter((c) => c.id !== id));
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

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentForm.name) return;

    if (editingPayment) {
      setPaymentMethods(
        paymentMethods.map((p) =>
          p.id === editingPayment.id ? { ...p, name: paymentForm.name } : p,
        ),
      );
    } else {
      const newPm: PaymentMethodItem = {
        id: Date.now().toString(),
        name: paymentForm.name,
      };
      setPaymentMethods([...paymentMethods, newPm]);
    }
    setIsPaymentModalOpen(false);
  };

  const handleDeletePayment = (id: string) => {
    setPaymentMethods(paymentMethods.filter((p) => p.id !== id));
  };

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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 2. Master Item & Harga Product */}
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
              {products.map((product) => (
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
              ))}
            </div>
          </div>
        </div>

        {/* 3. Master Kategori Transaksi */}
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
              {categories.map((category) => (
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
              ))}
            </div>
          </div>
        </div>

        {/* 4. Master Metode Pembayaran */}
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
              {paymentMethods.map((pm) => (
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
              ))}
            </div>
          </div>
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
