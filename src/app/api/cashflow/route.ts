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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const period =
      searchParams.get("period") || new Date().toISOString().slice(0, 7);

    const { startOfMonth, endOfMonth } = getMonthDateRange(period);

    // 1. Ambil Master Kategori & Metode Pembayaran untuk referensi tipe arus kas
    const [categories, paymentMethods] = await Promise.all([
      prisma.category.findMany({ orderBy: { name: "asc" } }),
      prisma.paymentMethod.findMany({ orderBy: { name: "asc" } }),
    ]);

    // 2. Ambil Sales Records beserta Adjustments pada bulan terpilih
    const salesRecords = await prisma.salesRecord.findMany({
      where: {
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      include: {
        adjustments: true,
      },
      orderBy: { date: "desc" },
    });

    // 3. Ambil Pengeluaran Operasional pada bulan terpilih
    const operationalExpenses = await prisma.operationalExpense.findMany({
      where: {
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      orderBy: { date: "desc" },
    });

    // Helper menentukan tipe Debit (Masuk) vs Kredit (Keluar)
    const resolveFlowType = (
      categoryName: string,
      rawAmount: number,
    ): "DEBIT" | "KREDIT" => {
      if (rawAmount < 0) return "KREDIT";
      const matchedCat = categories.find(
        (c) => c.name.toLowerCase() === categoryName.toLowerCase(),
      );
      if (matchedCat?.type.toLowerCase() === "pengeluaran") return "KREDIT";
      return "DEBIT";
    };

    // 4. Gabungkan seluruh transaksi ke dalam format Jurnal Mutasi Kas Harian
    const journalEntries: {
      id: string;
      date: string;
      source: "Penjualan" | "Operasional";
      category: string;
      description: string;
      paymentMethod: string;
      type: "DEBIT" | "KREDIT";
      debit: number;
      credit: number;
    }[] = [];

    // Mapping dari Sales Adjustments
    salesRecords.forEach((rec) => {
      const dateStr =
        rec.date instanceof Date
          ? rec.date.toISOString().split("T")[0]
          : String(rec.date).split("T")[0];

      (rec.adjustments || []).forEach((adj) => {
        const rawAmt = Number(adj.amount) || 0;
        const absAmt = Math.abs(rawAmt);
        const flowType = resolveFlowType(adj.category, rawAmt);

        journalEntries.push({
          id: `adj-${adj.id}`,
          date: dateStr,
          source: "Penjualan",
          category: adj.category,
          description: adj.description || "Unknown",
          paymentMethod: adj.paymentMethod || "Tunai",
          type: flowType,
          debit: flowType === "DEBIT" ? absAmt : 0,
          credit: flowType === "KREDIT" ? absAmt : 0,
        });
      });
    });

    // Mapping dari Operational Expenses (selalu KREDIT / Uang Keluar)
    operationalExpenses.forEach((exp) => {
      const dateStr =
        exp.date instanceof Date
          ? exp.date.toISOString().split("T")[0]
          : String(exp.date).split("T")[0];
      const absAmt = Math.abs(Number(exp.amount) || 0);

      journalEntries.push({
        id: `op-${exp.id}`,
        date: dateStr,
        source: "Operasional",
        category: exp.category || "Operasional",
        description: exp.description || "-",
        paymentMethod: exp.paymentMethod || "Tunai",
        type: "KREDIT",
        debit: 0,
        credit: absAmt,
      });
    });

    // Urutkan terbaru ke terlama berdasarkan tanggal
    journalEntries.sort((a, b) => b.date.localeCompare(a.date));

    // 5. Hitung Ringkasan Total Debit & Kredit Bulanan
    const totalDebit = journalEntries.reduce(
      (sum, item) => sum + item.debit,
      0,
    );
    const totalCredit = journalEntries.reduce(
      (sum, item) => sum + item.credit,
      0,
    );
    const netBalance = totalDebit - totalCredit;

    // 6. Group By Debit & Kredit per Kategori untuk Periode Bulanan
    const debitGroupMap: Record<
      string,
      { category: string; count: number; total: number }
    > = {};
    const creditGroupMap: Record<
      string,
      { category: string; count: number; total: number }
    > = {};

    journalEntries.forEach((entry) => {
      if (entry.type === "DEBIT") {
        if (!debitGroupMap[entry.category]) {
          debitGroupMap[entry.category] = {
            category: entry.category,
            count: 0,
            total: 0,
          };
        }
        debitGroupMap[entry.category].count += 1;
        debitGroupMap[entry.category].total += entry.debit;
      } else {
        if (!creditGroupMap[entry.category]) {
          creditGroupMap[entry.category] = {
            category: entry.category,
            count: 0,
            total: 0,
          };
        }
        creditGroupMap[entry.category].count += 1;
        creditGroupMap[entry.category].total += entry.credit;
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        period,
        entries: journalEntries,
        categories,
        paymentMethods,
        summary: {
          totalDebit,
          totalCredit,
          netBalance,
          debitGroups: Object.values(debitGroupMap).sort(
            (a, b) => b.total - a.total,
          ),
          creditGroups: Object.values(creditGroupMap).sort(
            (a, b) => b.total - a.total,
          ),
        },
      },
    });
  } catch (error: any) {
    console.error("Error GET Cashflow:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Gagal memuat jurnal cashflow",
      },
      { status: 500 },
    );
  }
}
