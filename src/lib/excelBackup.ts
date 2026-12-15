import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";

function formatDateOnly(val: Date | string | null | undefined): string {
  if (!val) return "-";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "-";
  return d.toISOString().split("T")[0];
}

export async function generateFullExcelBuffer(): Promise<{
  buffer: Buffer;
  filename: string;
}> {
  // 1. Ambil seluruh data dari Supabase sesuai model pada prisma/schema.prisma
  const [
    salesRecords,
    dailySalesReports,
    operationalExpenses,
    products,
    categories,
    transactionCategories,
    paymentMethods,
    settings,
  ] = await Promise.all([
    prisma.salesRecord.findMany({
      include: {
        details: true,
        adjustments: true,
      },
      orderBy: { date: "desc" },
    }),
    prisma.dailySalesReport.findMany({
      orderBy: { date: "desc" },
    }),
    prisma.operationalExpense.findMany({
      orderBy: { date: "desc" },
    }),
    prisma.product.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.transactionCategory.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.paymentMethod.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.setting.findMany({
      orderBy: { key: "asc" },
    }),
  ]);

  const workbook = XLSX.utils.book_new();

  // SHEET 1: Rekap Penjualan Harian (SalesRecord)
  const salesRecordRows = salesRecords.map((rec, idx) => ({
    No: idx + 1,
    Tanggal: formatDateOnly(rec.date),
    "Modal Awal (Float)": rec.initialFloat,
    "Total Omzet (Revenue)": rec.totalRevenue,
    "Pendapatan Bersih (Net)": rec.netIncome,
    "Penerimaan Tunai": rec.cashAmount,
    "Penerimaan Non-Tunai (QRIS/Transfer)": rec.cashlessAmount,
    Catatan: rec.notes || "-",
  }));
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      salesRecordRows.length
        ? salesRecordRows
        : [{ Info: "Belum ada data SalesRecord" }],
    ),
    "Rekap Penjualan",
  );

  // SHEET 2: Detail Produk Terjual (SalesDetail)
  const salesDetailRows: any[] = [];
  salesRecords.forEach((rec) => {
    const tgl = formatDateOnly(rec.date);
    rec.details.forEach((det) => {
      salesDetailRows.push({
        Tanggal: tgl,
        "Nama Produk": det.productName,
        "Harga Satuan": det.price,
        "Stok Awal (Dibuat)": det.initialQty,
        "Sisa Stok": det.remainingQty,
        "Qty Terjual": det.qty,
        Subtotal: det.subtotal,
      });
    });
  });
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      salesDetailRows.length
        ? salesDetailRows
        : [{ Info: "Belum ada rincian produk terjual" }],
    ),
    "Detail Item Terjual",
  );

  // SHEET 3: Mutasi Khusus / Piutang / DP / Gopay (SalesAdjustment)
  const adjustmentRows: any[] = [];
  salesRecords.forEach((rec) => {
    const tgl = formatDateOnly(rec.date);
    rec.adjustments.forEach((adj) => {
      adjustmentRows.push({
        Tanggal: tgl,
        Kategori: adj.category,
        Keterangan: adj.description || "-",
        "Metode Pembayaran": adj.paymentMethod,
        Nominal: adj.amount,
      });
    });
  });
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      adjustmentRows.length
        ? adjustmentRows
        : [{ Info: "Belum ada data mutasi khusus" }],
    ),
    "Mutasi & Piutang",
  );

  // SHEET 4: Laporan Harian JSON (DailySalesReport)
  const dailyReportRows = dailySalesReports.map((rep, idx) => ({
    No: idx + 1,
    Tanggal: formatDateOnly(rep.date),
    Periode: rep.period,
    "Potensi Penjualan": rep.totalPotentialSales,
    "Penjualan Aktual": rep.totalActualSales,
    "Selisih (Potensi - Aktual)":
      rep.totalPotentialSales - rep.totalActualSales,
    "Data Item (JSON)": JSON.stringify(rep.itemsSold ?? []),
    "Data Mutasi (JSON)": JSON.stringify(rep.specialMutations ?? []),
  }));
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      dailyReportRows.length
        ? dailyReportRows
        : [{ Info: "Belum ada data DailySalesReport" }],
    ),
    "Daily Sales Report",
  );

  // SHEET 5: Biaya Operasional (OperationalExpense)
  const operationalRows = operationalExpenses.map((op, idx) => ({
    No: idx + 1,
    Tanggal: formatDateOnly(op.date),
    Kategori: op.category,
    Keterangan: op.description || "-",
    "Metode Pembayaran": op.paymentMethod,
    Nominal: op.amount,
  }));
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      operationalRows.length
        ? operationalRows
        : [{ Info: "Belum ada data biaya operasional" }],
    ),
    "Biaya Operasional",
  );

  // SHEET 6: Master Produk (Product)
  const productRows = products.map((p, idx) => ({
    No: idx + 1,
    "Nama Produk": p.name,
    Harga: p.price,
    "Dibuat Pada": formatDateOnly(p.createdAt),
  }));
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      productRows.length ? productRows : [{ Info: "Belum ada data produk" }],
    ),
    "Master Produk",
  );

  // SHEET 7: Master Kategori, Metode Bayar & Pengaturan
  const masterRows: any[] = [
    ...categories.map((c) => ({
      Grup: "Category",
      Nama: c.name,
      Tipe_atau_Nilai: c.type,
      Nominal_Float: "-",
    })),
    ...transactionCategories.map((tc) => ({
      Grup: "TransactionCategory",
      Nama: tc.name,
      Tipe_atau_Nilai: tc.type,
      Nominal_Float: "-",
    })),
    ...paymentMethods.map((pm) => ({
      Grup: "PaymentMethod",
      Nama: pm.name,
      Tipe_atau_Nilai: "-",
      Nominal_Float: "-",
    })),
    ...settings.map((s) => ({
      Grup: "Setting",
      Nama: s.key,
      Tipe_atau_Nilai: s.value,
      Nominal_Float: s.floatAmount ?? "-",
    })),
  ];
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      masterRows.length ? masterRows : [{ Info: "Belum ada data master" }],
    ),
    "Master & Pengaturan",
  );

  // Konversi workbook menjadi Node Buffer
  const buffer = XLSX.write(workbook, {
    type: "buffer",
    bookType: "xlsx",
  }) as Buffer;

  const todayWIB = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });
  const filename = `Backup-KasirPro-${todayWIB}.xlsx`;

  return { buffer, filename };
}
