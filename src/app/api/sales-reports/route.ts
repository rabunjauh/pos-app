import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// 🔍 1. GET: Ambil Rekap Penjualan Harian Berdasarkan Tanggal
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dateStr = searchParams.get("date");

  if (!dateStr) {
    return NextResponse.json(
      { success: false, error: "Parameter tanggal (date) wajib diisi" },
      { status: 400 },
    );
  }

  try {
    const report = await prisma.dailySalesReport.findUnique({
      where: {
        date: new Date(dateStr),
      },
    });

    return NextResponse.json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error("Error GET Sales Report:", error);
    return NextResponse.json(
      { success: false, error: "Gagal mengambil rekap penjualan harian" },
      { status: 500 },
    );
  }
}

// 💾 2. POST: Simpan atau Perbarui (Upsert) Rekap Penjualan Harian
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      date,
      period,
      totalPotentialSales,
      totalActualSales,
      itemsSold,
      specialMutations,
    } = body;

    if (!date) {
      return NextResponse.json(
        { success: false, error: "Tanggal laporan wajib diisi" },
        { status: 400 },
      );
    }

    const dateObj = new Date(date);

    // Gunakan upsert: jika data tanggal tersebut sudah ada maka di-update, jika belum maka dibuat baru
    const report = await prisma.dailySalesReport.upsert({
      where: {
        date: dateObj,
      },
      update: {
        period: period || date.substring(0, 7),
        totalPotentialSales: parseFloat(totalPotentialSales) || 0,
        totalActualSales: parseFloat(totalActualSales) || 0,
        itemsSold: itemsSold || [],
        specialMutations: specialMutations || [],
      },
      create: {
        date: dateObj,
        period: period || date.substring(0, 7),
        totalPotentialSales: parseFloat(totalPotentialSales) || 0,
        totalActualSales: parseFloat(totalActualSales) || 0,
        itemsSold: itemsSold || [],
        specialMutations: specialMutations || [],
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Rekap penjualan harian berhasil disimpan ke Supabase",
        data: report,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error POST Sales Report:", error);
    return NextResponse.json(
      { success: false, error: "Gagal menyimpan rekap penjualan harian" },
      { status: 500 },
    );
  }
}
