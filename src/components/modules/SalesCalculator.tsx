"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  CalendarDays,
  Box,
  PenTool,
  FileSpreadsheet,
  Plus,
  Save,
  Trash2,
  Edit2,
  BarChart2,
  AlertCircle,
  TrendingUp,
  Scale,
  Loader2,
  CheckCircle2,
  X,
  Check,
  Search,
  FilterX,
} from "lucide-react";

interface ProductItem {
  id: string;
  name: string;
  price: number;
}

interface CategoryItem {
  id: string;
  name: string;
  type: string; // "Pemasukan" | "Pengeluaran"
}

interface PaymentMethodItem {
  id: string;
  name: string;
}

interface ItemCalcState {
  productId: string;
  name: string;
  price: number;
  initialQty: number;
  remainingQty: number;
  soldQty: number;
  potentialAmount: number;
  actualAmount: number;
}

interface AdjustmentRow {
  id: string;
  category: string;
  description: string;
  paymentMethod: string;
  amount: number;
}

export const SalesCalculator: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<string>("");

  useEffect(() => {
    setSelectedDate(new Date().toISOString().split("T")[0]);
  }, []);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Master Data dari Database
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [dbCategories, setDbCategories] = useState<CategoryItem[]>([]);
  const [dbPaymentMethods, setDbPaymentMethods] = useState<PaymentMethodItem[]>(
    [],
  );
  const [itemStates, setItemStates] = useState<Record<string, ItemCalcState>>(
    {},
  );

  // Dynamic Input Rows Form Mutasi Transaksi Khusus
  const [adjRows, setAdjRows] = useState<
    {
      category: string;
      description: string;
      paymentMethod: string;
      amount: string;
    }[]
  >([
    {
      category: "Penjualan Aktual",
      description: "Unknown",
      paymentMethod: "",
      amount: "",
    },
  ]);

  // State Riwayat Mutasi, Edit Row Inline & Multiple Delete Selection
  const [adjustments, setAdjustments] = useState<AdjustmentRow[]>([]);
  const [selectedAdjIds, setSelectedAdjIds] = useState<string[]>([]);
  const [editingAdjId, setEditingAdjId] = useState<string | null>(null);
  const [editAdjForm, setEditAdjForm] = useState<AdjustmentRow | null>(null);

  // State Filter Tabel Riwayat Transaksi Khusus
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [filterDescription, setFilterDescription] = useState<string>("");
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>("");

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const getDefaultCategoryName = (
    categoriesList: CategoryItem[] = dbCategories,
  ): string => {
    const found = categoriesList.find(
      (c) => c.name.toLowerCase() === "penjualan aktual",
    );
    return found ? found.name : "Penjualan Aktual";
  };

  const applyCashFlowSign = (
    categoryName: string,
    rawAmount: number,
    categoriesList: CategoryItem[] = dbCategories,
  ): number => {
    const matchedCat = categoriesList.find(
      (c) => c.name.toLowerCase() === categoryName.toLowerCase(),
    );
    const absVal = Math.abs(rawAmount);
    if (matchedCat?.type.toLowerCase() === "pengeluaran") {
      return -absVal;
    }
    return absVal;
  };

  useEffect(() => {
    setSelectedAdjIds([]);
    loadSalesDataForDate(selectedDate);
  }, [selectedDate]);

  const loadSalesDataForDate = async (date: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/sales?date=${date}`, { cache: "no-store" });
      const json = await res.json();

      if (res.ok && json.success) {
        const fetchedProducts: ProductItem[] = json.data.products || [];
        const fetchedCategories: CategoryItem[] = json.data.categories || [];
        const fetchedPayments: PaymentMethodItem[] =
          json.data.paymentMethods || [];

        setProducts(fetchedProducts);
        setDbCategories(fetchedCategories);
        setDbPaymentMethods(fetchedPayments);

        const defaultCat = getDefaultCategoryName(fetchedCategories);
        const defaultPm = fetchedPayments[0]?.name || "Tunai";

        setAdjRows((prev) => [
          {
            category: prev[0]?.category || defaultCat,
            description: prev[0]?.description || "Unknown",
            paymentMethod: prev[0]?.paymentMethod || defaultPm,
            amount: prev[0]?.amount || "",
          },
        ]);

        const initialStates: Record<string, ItemCalcState> = {};
        fetchedProducts.forEach((prod) => {
          initialStates[prod.id] = {
            productId: prod.id,
            name: prod.name,
            price: prod.price,
            initialQty: 0,
            remainingQty: 0,
            soldQty: 0,
            potentialAmount: 0,
            actualAmount: 0,
          };
        });

        if (json.data.salesRecord) {
          const rec = json.data.salesRecord;
          (rec.details || []).forEach((d: any) => {
            const matchedProduct = fetchedProducts.find(
              (p) => p.id === d.productId || p.name === d.productName,
            );
            const targetId = matchedProduct
              ? matchedProduct.id
              : d.productId || d.id;

            const price = Number(d.price ?? matchedProduct?.price ?? 0);
            const initialQty = Number(d.initialQty ?? 0);
            const remainingQty = Number(d.remainingQty ?? 0);
            const soldQty =
              initialQty > 0 || remainingQty > 0
                ? Math.max(0, initialQty - remainingQty)
                : Number(d.qty ?? 0);

            initialStates[targetId] = {
              productId: targetId,
              name: d.productName || matchedProduct?.name || "Produk",
              price,
              initialQty: initialQty > 0 ? initialQty : soldQty,
              remainingQty,
              soldQty,
              potentialAmount: (initialQty > 0 ? initialQty : soldQty) * price,
              actualAmount: soldQty * price,
            };
          });

          const loadedAdj = (rec.adjustments || []).map((a: any) => ({
            id: a.id,
            category: a.category,
            description: a.description || "",
            paymentMethod: a.paymentMethod,
            amount: applyCashFlowSign(
              a.category,
              Number(a.amount) || 0,
              fetchedCategories,
            ),
          }));
          setAdjustments(loadedAdj);
        } else {
          setAdjustments([]);
        }

        setItemStates(initialStates);
      }
    } catch (err) {
      console.error("Gagal memuat data penjualan:", err);
      showNotification("error", "Gagal terhubung ke server database.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleItemQtyChange = (
    product: ProductItem,
    field: "initialQty" | "remainingQty",
    value: number,
  ) => {
    const val = Math.max(0, value);

    setItemStates((prev) => {
      const current = prev[product.id] || {
        productId: product.id,
        name: product.name,
        price: product.price,
        initialQty: 0,
        remainingQty: 0,
        soldQty: 0,
        potentialAmount: 0,
        actualAmount: 0,
      };

      const newInit = field === "initialQty" ? val : current.initialQty;
      const newRem = field === "remainingQty" ? val : current.remainingQty;
      const newSold = Math.max(0, newInit - newRem);

      // Pertahankan harga & nama historis yang sudah tersimpan pada tanggal tersebut
      const effectivePrice = current.price ?? product.price;
      const effectiveName = current.name || product.name;

      const updatedState: ItemCalcState = {
        ...current,
        name: effectiveName,
        price: effectivePrice,
        initialQty: newInit,
        remainingQty: newRem,
        soldQty: newSold,
        potentialAmount: newInit * effectivePrice,
        actualAmount: newSold * effectivePrice,
      };

      const nextItemStates = { ...prev, [product.id]: updatedState };

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = setTimeout(() => {
        syncToDatabase(nextItemStates, adjustments, selectedDate);
      }, 600);

      return nextItemStates;
    });
  };

  const addAdjustmentInputRow = () => {
    const defaultCat = getDefaultCategoryName();
    const defaultPm = dbPaymentMethods[0]?.name || "Tunai";
    setAdjRows([
      ...adjRows,
      {
        category: defaultCat,
        description: "Unknown",
        paymentMethod: defaultPm,
        amount: "",
      },
    ]);
  };

  const removeAdjustmentInputRow = (index: number) => {
    if (adjRows.length === 1) return;
    setAdjRows(adjRows.filter((_, i) => i !== index));
  };

  const handleAdjRowChange = (index: number, field: string, value: string) => {
    const updated = [...adjRows];
    updated[index] = { ...updated[index], [field]: value };
    setAdjRows(updated);
  };

  const saveMultipleSalesAdjustments = async (e: React.FormEvent) => {
    e.preventDefault();
    const newItems: AdjustmentRow[] = adjRows
      .filter((r) => Math.abs(parseFloat(r.amount)) > 0)
      .map((r, i) => {
        const rawNominal = parseFloat(r.amount) || 0;
        const signedNominal = applyCashFlowSign(r.category, rawNominal);
        return {
          id: `${Date.now()}-${i}`,
          category: r.category,
          description: r.description.trim() || "Unknown",
          paymentMethod: r.paymentMethod,
          amount: signedNominal,
        };
      });

    if (newItems.length === 0) return;

    const updatedAdj = [...adjustments, ...newItems];
    setAdjustments(updatedAdj);
    setAdjRows([
      {
        category: getDefaultCategoryName(),
        description: "Unknown",
        paymentMethod: dbPaymentMethods[0]?.name || "Tunai",
        amount: "",
      },
    ]);

    await syncToDatabase(itemStates, updatedAdj, selectedDate);
  };

  // --- HANDLERS EDIT BARIS TRANSAKSI KHUSUS ---
  const handleStartEditAdjustment = (adj: AdjustmentRow) => {
    setEditingAdjId(adj.id);
    setEditAdjForm({ ...adj, amount: Math.abs(adj.amount) });
  };

  const handleCancelEditAdjustment = () => {
    setEditingAdjId(null);
    setEditAdjForm(null);
  };

  const handleSaveEditAdjustment = async () => {
    if (!editAdjForm) return;

    const signedAmount = applyCashFlowSign(
      editAdjForm.category,
      editAdjForm.amount,
    );
    const finalizedRow: AdjustmentRow = {
      ...editAdjForm,
      amount: signedAmount,
    };

    const updatedAdj = adjustments.map((a) =>
      a.id === finalizedRow.id ? finalizedRow : a,
    );

    setAdjustments(updatedAdj);
    setEditingAdjId(null);
    setEditAdjForm(null);

    await syncToDatabase(itemStates, updatedAdj, selectedDate);
    showNotification("success", "Baris riwayat transaksi berhasil diubah!");
  };

  // --- HANDLERS SINGLE & MULTIPLE DELETE ---
  const handleDeleteAdjustment = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus baris transaksi ini?"))
      return;
    const updated = adjustments.filter((a) => a.id !== id);
    setAdjustments(updated);
    setSelectedAdjIds((prev) => prev.filter((item) => item !== id));
    await syncToDatabase(itemStates, updated, selectedDate);
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedAdjIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleSelectAllFiltered = () => {
    const filteredIds = filteredAdjustments.map((a) => a.id);
    const allFilteredSelected =
      filteredIds.length > 0 &&
      filteredIds.every((id) => selectedAdjIds.includes(id));

    if (allFilteredSelected) {
      setSelectedAdjIds((prev) =>
        prev.filter((id) => !filteredIds.includes(id)),
      );
    } else {
      setSelectedAdjIds((prev) =>
        Array.from(new Set([...prev, ...filteredIds])),
      );
    }
  };

  const handleDeleteSelectedAdjustments = async () => {
    if (selectedAdjIds.length === 0) return;
    if (
      !confirm(
        `Apakah Anda yakin ingin menghapus ${selectedAdjIds.length} transaksi terpilih secara permanen?`,
      )
    ) {
      return;
    }

    const updated = adjustments.filter((a) => !selectedAdjIds.includes(a.id));
    const deletedCount = selectedAdjIds.length;
    setAdjustments(updated);
    setSelectedAdjIds([]);
    await syncToDatabase(itemStates, updated, selectedDate);
    showNotification("success", `${deletedCount} transaksi berhasil dihapus!`);
  };

  // --- IMPORT CSV GOPAY (1 KOLOM NOMINAL) ---
  const importGopayCSV = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const text = e.target?.result as string;
      const lines = text.split(/\r?\n/);

      const defaultCatName = getDefaultCategoryName();
      const qrisMethodName =
        dbPaymentMethods.find((p) => p.name.toLowerCase() === "qris")?.name ||
        dbPaymentMethods.find((p) => p.name.toLowerCase().includes("qris"))
          ?.name ||
        "QRIS";

      const importedRows: AdjustmentRow[] = [];

      lines.forEach((line, idx) => {
        const cleaned = line
          .trim()
          .replace(/^"|"$/g, "")
          .replace(/[^0-9.-]/g, "");

        const parsed = parseFloat(cleaned);
        if (!isNaN(parsed) && parsed > 0) {
          importedRows.push({
            id: `${Date.now()}-${idx}`,
            category: defaultCatName,
            description: "Unknown",
            paymentMethod: qrisMethodName,
            amount: applyCashFlowSign(defaultCatName, parsed),
          });
        }
      });

      event.target.value = "";

      if (importedRows.length > 0) {
        const updated = [...adjustments, ...importedRows];
        setAdjustments(updated);
        await syncToDatabase(itemStates, updated, selectedDate);

        const totalNominal = importedRows.reduce(
          (sum, item) => sum + item.amount,
          0,
        );
        showNotification(
          "success",
          `Berhasil mengimpor ${importedRows.length} transaksi QRIS (${formatRupiah(totalNominal)})!`,
        );
      } else {
        showNotification(
          "error",
          "Tidak ditemukan angka nominal yang valid di dalam file CSV.",
        );
      }
    };
    reader.readAsText(file);
  };

  const syncToDatabase = async (
    currentStates: Record<string, ItemCalcState>,
    currentAdj: AdjustmentRow[],
    targetDate: string,
  ) => {
    setIsSaving(true);
    try {
      const itemsPayload = Object.values(currentStates)
        .filter(
          (item) =>
            item.initialQty > 0 || item.remainingQty > 0 || item.soldQty > 0,
        )
        .map((item) => ({
          id: item.productId,
          name: item.name,
          price: item.price,
          initialQty: item.initialQty,
          remainingQty: item.remainingQty,
          qty: item.soldQty,
          subtotal: item.actualAmount,
        }));

      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: targetDate,
          items: itemsPayload,
          adjustments: currentAdj,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showNotification("success", "Data tersimpan ke database!");
      } else {
        showNotification("error", json.error || "Gagal menyimpan data.");
      }
    } catch (err) {
      console.error("Gagal sinkronisasi data:", err);
      showNotification("error", "Kesalahan jaringan saat menyimpan.");
    } finally {
      setIsSaving(false);
    }
  };

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3500);
  };

  const formatRupiah = (amount: number) => {
    const isNeg = amount < 0;
    const formatted = Math.abs(amount).toLocaleString("id-ID");
    return isNeg ? `-Rp ${formatted}` : `Rp ${formatted}`;
  };

  // --- PENGURUTAN GRID PRODUK: ITEM DENGAN TOTAL QTY > 0 DI PALING ATAS ---
  // Tetap sertakan produk historis yang tersimpan di tanggal ini meski sudah dihapus dari Master
  const productMap = new Map<string, ProductItem>();
  products.forEach((p) => productMap.set(p.id, p));
  Object.values(itemStates).forEach((st) => {
    if (
      !productMap.has(st.productId) &&
      (st.initialQty > 0 || st.remainingQty > 0 || st.soldQty > 0)
    ) {
      productMap.set(st.productId, {
        id: st.productId,
        name: st.name,
        price: st.price,
      });
    }
  });

  const sortedProducts = Array.from(productMap.values()).sort((a, b) => {
    const stateA = itemStates[a.id];
    const stateB = itemStates[b.id];
    const hasQtyA = (stateA?.initialQty || 0) > 0 ? 1 : 0;
    const hasQtyB = (stateB?.initialQty || 0) > 0 ? 1 : 0;

    if (hasQtyB !== hasQtyA) {
      return hasQtyB - hasQtyA;
    }
    return a.name.localeCompare(b.name);
  });

  // --- FILTER TABEL RIWAYAT TRANSAKSI KHUSUS HARI INI ---
  const filteredAdjustments = adjustments.filter((adj) => {
    const matchCategory =
      !filterCategory ||
      adj.category.toLowerCase() === filterCategory.toLowerCase();
    const matchDescription =
      !filterDescription ||
      (adj.description || "")
        .toLowerCase()
        .includes(filterDescription.toLowerCase());
    const matchPayment =
      !filterPaymentMethod ||
      adj.paymentMethod.toLowerCase() === filterPaymentMethod.toLowerCase();

    return matchCategory && matchDescription && matchPayment;
  });

  const hasActiveFilters = Boolean(
    filterCategory || filterDescription || filterPaymentMethod,
  );

  const resetTableFilters = () => {
    setFilterCategory("");
    setFilterDescription("");
    setFilterPaymentMethod("");
  };

  const allFilteredSelected =
    filteredAdjustments.length > 0 &&
    filteredAdjustments.every((adj) => selectedAdjIds.includes(adj.id));

  // =========================================================================
  // --- PERHITUNGAN MATRIKS RANGKUMAN ---
  // =========================================================================
  const activeItems = Object.values(itemStates);

  // d.1 Omset Penjualan
  const omsetPotensial = activeItems.reduce(
    (sum, item) => sum + item.potentialAmount,
    0,
  );
  const omsetAktual = activeItems.reduce(
    (sum, item) => sum + item.actualAmount,
    0,
  );

  // d.2 Kekurangan Pembayaran (Bernilai Negatif)
  const lostFoodRaw = adjustments
    .filter((a) => a.category.toLowerCase().includes("hilang"))
    .reduce((s, a) => s + a.amount, 0);
  const lostFood = lostFoodRaw > 0 ? -lostFoodRaw : lostFoodRaw;

  const piutangRaw = adjustments
    .filter((a) => a.category.toLowerCase().includes("piutang"))
    .reduce((s, a) => s + a.amount, 0);
  const piutang = piutangRaw > 0 ? -piutangRaw : piutangRaw;

  const unsoldFoodDiff = Math.max(0, omsetPotensial - omsetAktual);
  const unsoldFood = unsoldFoodDiff > 0 ? -unsoldFoodDiff : 0;

  const underpaidRaw = adjustments
    .filter((a) => a.category.toLowerCase().includes("kurang bayar"))
    .reduce((s, a) => s + a.amount, 0);
  const underpaid = underpaidRaw > 0 ? -underpaidRaw : underpaidRaw;

  const dpClaimRaw = adjustments
    .filter((a) => a.category.toLowerCase().includes("dp"))
    .reduce((s, a) => s + a.amount, 0);
  const dpClaim = dpClaimRaw > 0 ? -dpClaimRaw : dpClaimRaw;

  const totalDeficit = lostFood + piutang + unsoldFood + underpaid + dpClaim;

  // d.3 Kelebihan Pembayaran
  const bayarDimuka = adjustments
    .filter((a) => a.category.toLowerCase().includes("bayar dimuka"))
    .reduce((s, a) => s + Math.abs(a.amount), 0);

  const pelunasanHutang = adjustments
    .filter((a) => a.category.toLowerCase().includes("pelunasan hutang"))
    .reduce((s, a) => s + Math.abs(a.amount), 0);

  const totalSurplus = bayarDimuka + pelunasanHutang;

  // d.4 Penerimaan Uang & Rekonsiliasi
  const totalGopay = adjustments
    .filter(
      (a) =>
        a.paymentMethod.toLowerCase().includes("qris") ||
        a.paymentMethod.toLowerCase().includes("gopay"),
    )
    .reduce((s, a) => s + a.amount, 0);

  const totalCash = adjustments
    .filter(
      (a) =>
        a.paymentMethod.toLowerCase().includes("tunai") ||
        a.paymentMethod.toLowerCase().includes("cash"),
    )
    .reduce((s, a) => s + a.amount, 0);

  const totalTransfer = adjustments
    .filter((a) => a.paymentMethod.toLowerCase().includes("transfer"))
    .reduce((s, a) => s + a.amount, 0);

  const totalReceived = totalGopay + totalCash + totalTransfer;
  const shouldReceived = omsetAktual + totalDeficit;
  const actualReceived = totalReceived - totalSurplus;
  const diffRaw = actualReceived - shouldReceived;
  const diffTotal = totalReceived - omsetPotensial;

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <span className="ml-2 text-sm font-semibold text-slate-600">
          Memuat data kalkulator harian dari Supabase...
        </span>
      </div>
    );
  }

  return (
    <section id="view-sales-calc" className="space-y-6">
      {notification && (
        <div
          className={`flex items-center gap-2 rounded-xl p-4 text-sm font-semibold border ${
            notification.type === "success"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-rose-50 text-rose-700 border-rose-200"
          }`}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Top Toolbar Date Selector */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase">
              Pilih Tanggal Penjualan
            </label>
            <input
              type="date"
              id="calc-date-picker"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-sm font-bold text-slate-900 bg-transparent border-none focus:outline-none cursor-pointer"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isSaving && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Menyimpan...
            </span>
          )}
          <span className="text-xs text-slate-500">
            Data terpilih dikalkulasi secara otomatis di matriks rangkuman.
          </span>
        </div>
      </div>

      {/* Grid Item Terjual Harian */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <Box className="w-5 h-5 text-emerald-500" /> Grid Item Terjual
              Harian
            </h3>
            <p className="text-[11px] text-slate-500">
              Item dengan Total Dibuat (Qty) terisi otomatis ditempatkan di
              urutan teratas.
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={() =>
              syncToDatabase(itemStates, adjustments, selectedDate)
            }
            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Save className="w-3.5 h-3.5" /> Simpan Grid Item
          </button>
        </div>

        {sortedProducts.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            Belum ada produk di database. Silakan isi terlebih dahulu di modul
            Settings.
          </p>
        ) : (
          <div
            id="calc-item-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {sortedProducts.map((product) => {
              const state = itemStates[product.id] || {
                productId: product.id,
                name: product.name,
                price: product.price,
                initialQty: 0,
                remainingQty: 0,
                soldQty: 0,
                potentialAmount: 0,
                actualAmount: 0,
              };

              const isActiveItem = state.initialQty > 0;
              const masterProduct = products.find((p) => p.id === product.id);
              const isDeletedProduct = !masterProduct;
              const hasDifferentPrice = Boolean(
                masterProduct && state.price !== masterProduct.price,
              );

              return (
                <div
                  key={product.id}
                  className={`p-4 rounded-xl border shadow-sm space-y-3 transition-all ${
                    isActiveItem
                      ? "bg-indigo-50/70 border-indigo-400 ring-1 ring-indigo-200"
                      : "bg-white border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  <div
                    className={`flex justify-between items-start border-b pb-2 ${
                      isActiveItem ? "border-indigo-200/70" : "border-slate-100"
                    }`}
                  >
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">
                        {state.name}
                      </h4>
                      <p className="text-xs font-semibold text-emerald-600">
                        Rp {state.price.toLocaleString("id-ID")}
                      </p>
                      {hasDifferentPrice && masterProduct && (
                        <p className="text-[10px] font-medium text-amber-600">
                          Harga historis (Master saat ini: Rp{" "}
                          {masterProduct.price.toLocaleString("id-ID")})
                        </p>
                      )}
                      {isDeletedProduct && (
                        <p className="text-[10px] font-medium text-amber-600">
                          Item historis (sudah dihapus dari Master)
                        </p>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                        isActiveItem
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      Terjual: {state.soldQty} Pcs
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Total Dibuat (Qty):
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={state.initialQty}
                        onChange={(e) =>
                          handleItemQtyChange(
                            product,
                            "initialQty",
                            parseInt(e.target.value) || 0,
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Sisa Qty:
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={state.remainingQty}
                        onChange={(e) =>
                          handleItemQtyChange(
                            product,
                            "remainingQty",
                            parseInt(e.target.value) || 0,
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-bold text-rose-600 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div
                    className={`pt-2 border-t space-y-1 text-xs ${
                      isActiveItem ? "border-indigo-200/70" : "border-slate-100"
                    }`}
                  >
                    <div className="flex justify-between text-slate-600">
                      <span>1. Nominal Jika Habis:</span>
                      <span className="font-bold text-slate-800">
                        Rp {state.potentialAmount.toLocaleString("id-ID")}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold text-emerald-600">
                      <span>2. Nominal Terjual:</span>
                      <span>
                        Rp {state.actualAmount.toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Form Catatan Mutasi Transaksi Khusus */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-3">
          <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <PenTool className="w-5 h-5 text-indigo-500" /> Form Catatan Mutasi
            Transaksi Khusus
          </h3>
          <div className="flex items-center gap-2">
            <label className="cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border border-slate-300 transition-all">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Import CSV Gopay</span>
              <input
                type="file"
                id="gopay-csv-input"
                accept=".csv"
                onChange={importGopayCSV}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <form onSubmit={saveMultipleSalesAdjustments} className="space-y-3">
          <div id="adj-rows-container" className="space-y-3">
            {adjRows.map((row, index) => (
              <div
                key={index}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center"
              >
                <select
                  value={row.category}
                  onChange={(e) =>
                    handleAdjRowChange(index, "category", e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                >
                  {dbCategories.length === 0 ? (
                    <option value="Penjualan Aktual">
                      Penjualan Aktual (Pemasukan)
                    </option>
                  ) : (
                    <>
                      {!dbCategories.some(
                        (c) => c.name.toLowerCase() === "penjualan aktual",
                      ) && (
                        <option value="Penjualan Aktual">
                          Penjualan Aktual (Pemasukan)
                        </option>
                      )}
                      {dbCategories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name} ({cat.type})
                        </option>
                      ))}
                    </>
                  )}
                </select>

                <input
                  type="text"
                  placeholder="Keterangan..."
                  value={row.description}
                  onChange={(e) =>
                    handleAdjRowChange(index, "description", e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs focus:border-indigo-500 focus:outline-none"
                />

                <select
                  value={row.paymentMethod}
                  onChange={(e) =>
                    handleAdjRowChange(index, "paymentMethod", e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                >
                  {dbPaymentMethods.length === 0 ? (
                    <option value="Tunai">Tunai</option>
                  ) : (
                    dbPaymentMethods.map((pm) => (
                      <option key={pm.id} value={pm.name}>
                        {pm.name}
                      </option>
                    ))
                  )}
                </select>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Nominal (Rp)..."
                    value={row.amount}
                    onChange={(e) =>
                      handleAdjRowChange(index, "amount", e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-300 p-2 text-xs font-bold focus:border-indigo-500 focus:outline-none"
                  />
                  {adjRows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAdjustmentInputRow(index)}
                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-2">
            <button
              type="button"
              onClick={addAdjustmentInputRow}
              className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-xl border border-indigo-200 flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-4 h-4" /> Tambah Baris Transaksi
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Simpan Semua Transaksi
            </button>
          </div>
        </form>

        {/* Tabel Riwayat Transaksi Khusus dengan Multiple Delete, Filter & Warna Pemasukan/Pengeluaran */}
        <div className="overflow-x-auto pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Riwayat Transaksi Khusus Hari Ini ({filteredAdjustments.length}{" "}
                dari {adjustments.length})
              </h4>

              {/* Legenda Warna Pemasukan vs Pengeluaran */}
              <div className="flex items-center gap-2 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>{" "}
                  Pemasukan
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>{" "}
                  Pengeluaran
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {/* Tombol Multiple Delete saat ada baris dicentang */}
              {selectedAdjIds.length > 0 && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleDeleteSelectedAdjustments}
                  className="px-3 py-1 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-400 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus Terpilih (
                  {selectedAdjIds.length})
                </button>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetTableFilters}
                  className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors"
                >
                  <FilterX className="w-3.5 h-3.5" /> Reset Filter
                </button>
              )}
            </div>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase border-b border-slate-200">
                <th className="py-2.5 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={handleToggleSelectAllFiltered}
                    disabled={filteredAdjustments.length === 0}
                    title="Pilih Semua Baris Terfilter"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-3">Kategori</th>
                <th className="py-2.5 px-3">Keterangan</th>
                <th className="py-2.5 px-3">Metode</th>
                <th className="py-2.5 px-3 text-right">Nominal</th>
                <th className="py-2.5 px-3 text-center">Aksi</th>
              </tr>
              {/* Baris Filter Kolom (Kecuali Checkbox, Nominal, dan Aksi) */}
              <tr className="bg-slate-50/70 border-b border-slate-200">
                <th className="py-2 px-3"></th>
                <th className="py-2 px-3">
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-normal text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Semua Kategori</option>
                    {Array.from(
                      new Set([
                        ...dbCategories.map((c) => c.name),
                        ...adjustments.map((a) => a.category),
                      ]),
                    ).map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
                  </select>
                </th>
                <th className="py-2 px-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={filterDescription}
                      onChange={(e) => setFilterDescription(e.target.value)}
                      placeholder="Cari keterangan..."
                      className="w-full rounded-lg border border-slate-300 bg-white pl-7 pr-2 py-1 text-xs font-normal text-slate-700 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </th>
                <th className="py-2 px-3">
                  <select
                    value={filterPaymentMethod}
                    onChange={(e) => setFilterPaymentMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-normal text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Semua Metode</option>
                    {Array.from(
                      new Set([
                        ...dbPaymentMethods.map((pm) => pm.name),
                        ...adjustments.map((a) => a.paymentMethod),
                      ]),
                    ).map((pmName) => (
                      <option key={pmName} value={pmName}>
                        {pmName}
                      </option>
                    ))}
                  </select>
                </th>
                <th className="py-2 px-3"></th>
                <th className="py-2 px-3"></th>
              </tr>
            </thead>
            <tbody
              id="adj-table-body"
              className="divide-y divide-slate-200/70 text-xs"
            >
              {filteredAdjustments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-slate-400">
                    {adjustments.length === 0
                      ? "Belum ada transaksi khusus untuk tanggal ini."
                      : "Tidak ada transaksi yang cocok dengan filter yang dipilih."}
                  </td>
                </tr>
              ) : (
                filteredAdjustments.map((adj) => {
                  const isEditing = editingAdjId === adj.id;
                  const isNegative = adj.amount < 0;
                  const isSelected = selectedAdjIds.includes(adj.id);

                  // Warna background baris dibedakan berdasarkan Pemasukan (Hijau) vs Pengeluaran (Merah)
                  const rowColorClass = isSelected
                    ? "bg-indigo-100/80"
                    : isNegative
                      ? "bg-rose-50/75 hover:bg-rose-100/70"
                      : "bg-emerald-50/65 hover:bg-emerald-100/60";

                  if (isEditing && editAdjForm) {
                    return (
                      <tr key={adj.id} className="bg-indigo-50">
                        <td className="py-2 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectRow(adj.id)}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <select
                            value={editAdjForm.category}
                            onChange={(e) =>
                              setEditAdjForm({
                                ...editAdjForm,
                                category: e.target.value,
                              })
                            }
                            className="w-full rounded border border-indigo-300 bg-white p-1 text-xs font-semibold"
                          >
                            {dbCategories.map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name} ({c.type})
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={editAdjForm.description}
                            onChange={(e) =>
                              setEditAdjForm({
                                ...editAdjForm,
                                description: e.target.value,
                              })
                            }
                            className="w-full rounded border border-indigo-300 bg-white p-1 text-xs"
                          />
                        </td>

                        <td className="py-2 px-2">
                          <select
                            value={editAdjForm.paymentMethod}
                            onChange={(e) =>
                              setEditAdjForm({
                                ...editAdjForm,
                                paymentMethod: e.target.value,
                              })
                            }
                            className="w-full rounded border border-indigo-300 bg-white p-1 text-xs font-semibold"
                          >
                            {dbPaymentMethods.map((pm) => (
                              <option key={pm.id} value={pm.name}>
                                {pm.name}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-2 px-2 text-right">
                          <input
                            type="number"
                            min="0"
                            value={editAdjForm.amount}
                            onChange={(e) =>
                              setEditAdjForm({
                                ...editAdjForm,
                                amount: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="w-full rounded border border-indigo-300 bg-white p-1 text-right text-xs font-bold"
                          />
                        </td>

                        <td className="py-2 px-2 text-center flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={handleSaveEditAdjustment}
                            className="p-1 text-emerald-600 hover:bg-emerald-100 rounded"
                            title="Simpan Perubahan"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelEditAdjustment}
                            className="p-1 text-slate-500 hover:bg-slate-200 rounded"
                            title="Batal"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={adj.id}
                      className={`${rowColorClass} transition-colors`}
                    >
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectRow(adj.id)}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">
                        {adj.category}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {adj.description || "-"}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {adj.paymentMethod}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold ${
                          isNegative ? "text-rose-700" : "text-emerald-700"
                        }`}
                      >
                        {formatRupiah(adj.amount)}
                      </td>
                      <td className="py-2.5 px-3 text-center flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStartEditAdjustment(adj)}
                          className="p-1 text-indigo-600 hover:bg-indigo-100/80 rounded transition-colors"
                          title="Edit Baris ini"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAdjustment(adj.id)}
                          className="p-1 text-rose-600 hover:bg-rose-100/80 rounded transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MATRIKS RANGKUMAN PENJUALAN & REKONSILIASI */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* d.1 & d.2 Omset & Kekurangan Pembayaran */}
        <div className="space-y-6">
          {/* d.1 Omset Penjualan */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
              <span>d.1 Omset Penjualan</span>
              <BarChart2 className="w-4 h-4 text-emerald-600" />
            </h4>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">
                Penjualan Jika Habis (Potensial):
              </span>
              <span id="m-omset-potential" className="font-bold text-slate-800">
                {formatRupiah(omsetPotensial)}
              </span>
            </div>
            <div className="flex justify-between text-sm pt-2 border-t border-slate-100">
              <span className="text-slate-900 font-bold">
                Penjualan Aktual:
              </span>
              <span
                id="m-omset-actual"
                className="font-bold text-emerald-600 text-base"
              >
                {formatRupiah(omsetAktual)}
              </span>
            </div>
          </div>

          {/* d.2 Kekurangan Pembayaran */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between text-rose-600">
              <span>d.2 Kekurangan Pembayaran</span>
              <AlertCircle className="w-4 h-4" />
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Total Makanan Hilang:</span>
                <span id="m-lost-food" className="font-semibold text-rose-600">
                  {formatRupiah(lostFood)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Piutang:</span>
                <span id="m-piutang" className="font-semibold text-rose-600">
                  {formatRupiah(piutang)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Makanan Tidak Laku:</span>
                <span
                  id="m-unsold-food"
                  className="font-semibold text-rose-600"
                >
                  {formatRupiah(unsoldFood)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Kurang Bayar:</span>
                <span id="m-underpaid" className="font-semibold text-rose-600">
                  {formatRupiah(underpaid)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Ambil Jatah DP:</span>
                <span id="m-dp-claim" className="font-semibold text-rose-600">
                  {formatRupiah(dpClaim)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-rose-600 pt-2 border-t border-slate-100">
                <span>Total Kekurangan Uang:</span>
                <span id="m-total-deficit">{formatRupiah(totalDeficit)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* d.3 & d.4 Kelebihan & Rekonsiliasi */}
        <div className="space-y-6">
          {/* d.3 Kelebihan Pembayaran */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between text-teal-600">
              <span>d.3 Kelebihan Pembayaran</span>
              <TrendingUp className="w-4 h-4" />
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Bayar Dimuka:</span>
                <span
                  id="m-advance-pay"
                  className="font-semibold text-slate-800"
                >
                  {formatRupiah(bayarDimuka)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Pelunasan Hutang:</span>
                <span
                  id="m-debt-repay"
                  className="font-semibold text-slate-800"
                >
                  {formatRupiah(pelunasanHutang)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-teal-600 pt-2 border-t border-slate-100">
                <span>Total Kelebihan Pembayaran:</span>
                <span id="m-total-surplus">{formatRupiah(totalSurplus)}</span>
              </div>
            </div>
          </div>

          {/* d.4 Penerimaan Uang & Rekonsiliasi */}
          <div className="p-6 border border-slate-800 shadow-sm space-y-3 bg-slate-900 text-white rounded-2xl">
            <h4 className="font-bold text-white border-b border-slate-800 pb-2 flex items-center justify-between">
              <span>d.4 Penerimaan Uang & Rekonsiliasi</span>
              <Scale className="w-4 h-4 text-emerald-400" />
            </h4>
            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Total Gopay / QRIS:</span>
                <span id="m-total-gopay" className="font-semibold text-white">
                  {formatRupiah(totalGopay)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total Cash (Tunai):</span>
                <span id="m-total-cash" className="font-semibold text-white">
                  {formatRupiah(totalCash)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total Transfer Rekening:</span>
                <span
                  id="m-total-transfer"
                  className="font-semibold text-white"
                >
                  {formatRupiah(totalTransfer)}
                </span>
              </div>
              <div className="flex justify-between font-medium text-emerald-400 pt-1 border-t border-slate-800">
                <span>Total Uang Diterima Hari Ini:</span>
                <span id="m-total-received" className="font-bold">
                  {formatRupiah(totalReceived)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total Uang Seharusnya Diterima:</span>
                <span
                  id="m-should-received"
                  className="font-semibold text-white"
                >
                  {formatRupiah(shouldReceived)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total Aktual Diterima:</span>
                <span
                  id="m-actual-received"
                  className="font-semibold text-white"
                >
                  {formatRupiah(actualReceived)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-800">
                <span>Selisih Tanpa Kurang Uang:</span>
                <span id="m-diff-raw" className="font-semibold text-slate-300">
                  {formatRupiah(diffRaw)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-white pt-1">
                <span>Selisih Uang Total:</span>
                <span
                  id="m-diff-total"
                  className={`font-extrabold ${
                    diffTotal < 0 ? "text-rose-400" : "text-emerald-400"
                  }`}
                >
                  {formatRupiah(diffTotal)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export { SalesCalculator as SalesCalculatorModule };
export default SalesCalculator;
