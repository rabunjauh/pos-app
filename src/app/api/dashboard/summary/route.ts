import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getMonthDateRange(period: string) {
  const [yearStr, monthStr] = period.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  const startOfMonth = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  return { startOfMonth, endOfMonth };
}

// Mengekstrak nama customer dari kolom keterangan (contoh: "Srinu - Hutang Sandwich 1 porsi" -> "Srinu")
function extractCustomerName(description: string): string {
  const raw = (description || "").trim();
  if (!raw || raw.toLowerCase() === "unknown") return "Tanpa Nama";
  const parts = raw.split(/\s*[-–|:]\s*/);
  return parts[0].trim() || raw;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const period =
      searchParams.get("period") || new Date().toISOString().slice(0, 7);

    const { startOfMonth, endOfMonth } = getMonthDateRange(period);

    // 1. Ambil seluruh Sales Records (dengan details & adjustments) pada periode bulan terpilih
    const salesRecords = await prisma.salesRecord.findMany({
      where: {
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      include: {
        details: true,
        adjustments: true,
      },
      orderBy: { date: "asc" },
    });

    // 2. Ambil seluruh Pengeluaran Operasional pada periode bulan terpilih
    const expenses = await prisma.operationalExpense.findMany({
      where: {
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      orderBy: { date: "desc" },
    });

    // 3. Hitung Total Omset Aktual, Omset Potensial, Makanan Tidak Laku, dan Top Products
    let totalSales = 0;
    let totalPotentialSales = 0;
    let totalKurangBayar = 0;
    let totalLebihBayar = 0;

    const productMap: Record<
      string,
      {
        id: string;
        name: string;
        qty: number;
        totalQty: number;
        revenue: number;
        totalSales: number;
      }
    > = {};

    const dailyChart: { date: string; sales: number; potential: number }[] = [];

    salesRecords.forEach((rec) => {
      const dateStr =
        rec.date instanceof Date
          ? rec.date.toISOString().split("T")[0]
          : String(rec.date).split("T")[0];

      let dayPotential = 0;
      let dayActual = 0;

      (rec.details || []).forEach((d: any) => {
        const price = Number(d.price) || 0;
        const initialQty = Number(d.initialQty) || 0;
        const remainingQty = Number(d.remainingQty) || 0;
        const soldQty =
          initialQty > 0 || remainingQty > 0
            ? Math.max(0, initialQty - remainingQty)
            : Number(d.qty) || 0;

        const itemPotential = (initialQty > 0 ? initialQty : soldQty) * price;
        const itemActual = Number(d.subtotal) || soldQty * price;

        dayPotential += itemPotential;
        dayActual += itemActual;

        const prodName = d.productName || "Produk";
        if (soldQty > 0 || itemActual > 0) {
          if (!productMap[prodName]) {
            productMap[prodName] = {
              id: d.productId || d.id || prodName,
              name: prodName,
              qty: 0,
              totalQty: 0,
              revenue: 0,
              totalSales: 0,
            };
          }
          productMap[prodName].qty += soldQty;
          productMap[prodName].totalQty += soldQty;
          productMap[prodName].revenue += itemActual;
          productMap[prodName].totalSales += itemActual;
        }
      });

      // Fallback jika details kosong namun totalRevenue tercatat di header
      if ((rec.details || []).length === 0 && Number(rec.totalRevenue) > 0) {
        dayActual = Number(rec.totalRevenue);
        dayPotential = dayActual;
      }

      totalPotentialSales += dayPotential;
      totalSales += dayActual;

      dailyChart.push({
        date: dateStr,
        sales: dayActual,
        potential: dayPotential,
      });

      // Akumulasi Kurang Bayar & Lebih Bayar dari mutasi bulan terpilih
      (rec.adjustments || []).forEach((adj) => {
        const catLower = (adj.category || "").toLowerCase();
        const absAmt = Math.abs(Number(adj.amount) || 0);

        if (catLower.includes("kurang bayar")) {
          totalKurangBayar += absAmt;
        } else if (catLower.includes("lebih bayar")) {
          totalLebihBayar += absAmt;
        }
      });
    });

    // Total Makanan Tidak Laku = Selisih Potensial - Aktual
    const totalMakananTidakLaku = Math.max(0, totalPotentialSales - totalSales);

    // 4. Hitung Total Pengeluaran & Total Biaya Bahan Baku
    const totalExpenses = expenses.reduce(
      (sum, e) => sum + Math.abs(Number(e.amount) || 0),
      0,
    );

    const totalBiayaBahanBaku = expenses
      .filter((e) => (e.category || "").toLowerCase().includes("bahan baku"))
      .reduce((sum, e) => sum + Math.abs(Number(e.amount) || 0), 0);

    // 5. Net Profit & Persentase Net Profit terhadap Omset
    const netProfit = totalSales - totalExpenses;
    const netProfitPercentage =
      totalSales > 0 ? Number(((netProfit / totalSales) * 100).toFixed(1)) : 0;

    // 6. Agregasi Buku Pembantu Customer Terpadu (Unified Customer Ledger: Kompensasi Otomatis DP & Piutang)
    const allSalesRecords = await prisma.salesRecord.findMany({
      include: { adjustments: true },
      orderBy: { date: "asc" },
    });

    interface CustomerLedger {
      customerName: string;
      debtDate: string | null;
      paidDate: string | null;
      dpDate: string | null;
      claimDate: string | null;
      netBalance: number; // Positif (+) = Customer punya saldo DP | Negatif (-) = Customer punya hutang
      lastDetail: string;
    }

    const customerLedgerMap: Record<string, CustomerLedger> = {};

    allSalesRecords.forEach((rec) => {
      const dateStr =
        rec.date instanceof Date
          ? rec.date.toISOString().split("T")[0]
          : String(rec.date).split("T")[0];

      (rec.adjustments || []).forEach((adj) => {
        const catLower = (adj.category || "").toLowerCase();
        const absAmt = Math.abs(Number(adj.amount) || 0);
        if (absAmt <= 0) return;

        const isPiutang = catLower.includes("piutang");
        const isPelunasan = catLower.includes("pelunasan hutang");
        const isBayarDimuka = catLower.includes("bayar dimuka");
        const isAmbilDp = catLower.includes("dp") && catLower.includes("ambil");

        if (!isPiutang && !isPelunasan && !isBayarDimuka && !isAmbilDp) return;

        const custName = extractCustomerName(adj.description || "");
        const key = custName.toLowerCase();

        if (!customerLedgerMap[key]) {
          customerLedgerMap[key] = {
            customerName: custName,
            debtDate: null,
            paidDate: null,
            dpDate: null,
            claimDate: null,
            netBalance: 0,
            lastDetail: adj.description || "",
          };
        }

        const ledger = customerLedgerMap[key];
        if (adj.description) ledger.lastDetail = adj.description;

        if (isBayarDimuka) {
          ledger.dpDate = dateStr;
          ledger.netBalance += absAmt; // Tambah deposit / kurangi hutang
        } else if (isPelunasan) {
          ledger.paidDate = dateStr;
          ledger.netBalance += absAmt; // Kurangi hutang / tambah deposit
        } else if (isAmbilDp) {
          ledger.claimDate = dateStr;
          ledger.netBalance -= absAmt; // Potong deposit (jika minus otomatis jadi hutang)
          if (ledger.netBalance < 0 && !ledger.debtDate) {
            ledger.debtDate = dateStr;
          }
        } else if (isPiutang) {
          ledger.debtDate = dateStr;
          ledger.netBalance -= absAmt; // Potong sisa DP dulu, sisanya jadi hutang
        }
      });
    });

    // List Piutang: Customer dengan netBalance < 0 (atau pernah berhutang)
    const piutangList = Object.values(customerLedgerMap)
      .filter((c) => c.netBalance < 0 || c.debtDate !== null)
      .map((c) => ({
        customerName: c.customerName,
        debtDate: c.debtDate || c.claimDate || "-",
        paidDate: c.paidDate,
        totalDebt: c.netBalance < 0 ? Math.abs(c.netBalance) : 0,
        totalPaid: 0,
        unpaidAmount: c.netBalance < 0 ? Math.abs(c.netBalance) : 0,
        details: [c.lastDetail],
      }))
      .sort((a, b) => b.unpaidAmount - a.unpaidAmount);

    // List Bayar Dimuka: Customer dengan netBalance > 0 (atau pernah DP)
    const bayarDimukaList = Object.values(customerLedgerMap)
      .filter((c) => c.netBalance > 0 || c.dpDate !== null)
      .map((c) => ({
        customerName: c.customerName,
        dpDate: c.dpDate || "-",
        claimDate: c.claimDate,
        totalDp: c.netBalance > 0 ? c.netBalance : 0,
        totalClaimed: 0,
        remainingBalance: c.netBalance > 0 ? c.netBalance : 0,
        details: [c.lastDetail],
      }))
      .sort((a, b) => b.remainingBalance - a.remainingBalance);

    // 7. Agregasi Top Products & Expenses by Category
    const topProducts = Object.values(productMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    const categoryMap: Record<
      string,
      { category: string; amount: number; total: number }
    > = {};
    expenses.forEach((exp) => {
      const cat = exp.category || "Operasional";
      const amt = Math.abs(Number(exp.amount) || 0);
      if (!categoryMap[cat]) {
        categoryMap[cat] = { category: cat, amount: 0, total: 0 };
      }
      categoryMap[cat].amount += amt;
      categoryMap[cat].total += amt;
    });
    const expensesByCategory = Object.values(categoryMap).sort(
      (a, b) => b.amount - a.amount,
    );

    return NextResponse.json({
      success: true,
      data: {
        period,
        totalSales,
        totalPotentialSales,
        totalExpenses,
        totalOperational: totalExpenses,
        totalRevenue: totalSales,
        netProfit,
        netProfitPercentage,
        totalKurangBayar,
        totalLebihBayar,
        totalBiayaBahanBaku,
        totalMakananTidakLaku,
        totalTransactions: salesRecords.length,
        topProducts,
        expensesByCategory,
        dailyChart,
        piutangList,
        bayarDimukaList,
        recentExpenses: expenses.slice(0, 10),
        expenses,
      },
    });
  } catch (error: any) {
    console.error("Error GET Dashboard Summary:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Gagal mengambil ringkasan dashboard",
      },
      { status: 500 },
    );
  }
}
