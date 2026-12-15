import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function parseUtcDateRange(dateStr: string) {
  const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
  const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);
  return { startOfDay, endOfDay };
}

function isValidDateString(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

// GET: Ambil daftar pengeluaran operasional khusus untuk tanggal yang diminta (?date=YYYY-MM-DD)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateParam = (searchParams.get("date") || "").trim();

    // Tolak/kembalikan array kosong jika parameter date kosong atau tidak valid
    // untuk mencegah seluruh baris database tampil saat modul baru dimuat
    if (!isValidDateString(dateParam)) {
      return NextResponse.json({
        success: true,
        data: [],
      });
    }

    const { startOfDay, endOfDay } = parseUtcDateRange(dateParam);

    const expenses = await prisma.operationalExpense.findMany({
      where: {
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: expenses,
    });
  } catch (error: any) {
    console.error("Error GET Operational:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Gagal mengambil data operasional",
      },
      { status: 500 },
    );
  }
}

// POST: Simpan catatan pengeluaran operasional baru
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const dateStr = String(body.date || "").trim();
    const category = String(body.category || "Operasional Lainnya").trim();
    const description = String(body.description || "").trim();
    const amount = Math.abs(Number(body.amount) || 0);

    if (!isValidDateString(dateStr)) {
      return NextResponse.json(
        { success: false, error: "Format tanggal tidak valid (YYYY-MM-DD)" },
        { status: 400 },
      );
    }

    if (!description || amount <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Keterangan dan nominal lebih dari Rp 0 wajib diisi",
        },
        { status: 400 },
      );
    }

    const parsedDate = new Date(`${dateStr}T00:00:00.000Z`);

    const created = await prisma.operationalExpense.create({
      data: {
        date: parsedDate,
        category,
        description,
        amount,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Pengeluaran operasional berhasil disimpan",
        data: created,
      },
      { status: 201 },
    );
  } catch (error: any) {
    console.error("Error POST Operational:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Gagal menyimpan pengeluaran operasional",
      },
      { status: 500 },
    );
  }
}

// PUT: Perbarui catatan pengeluaran operasional berdasarkan id
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    const category = String(body.category || "Operasional Lainnya").trim();
    const description = String(body.description || "").trim();
    const amount = Math.abs(Number(body.amount) || 0);
    const dateStr = String(body.date || "").trim();

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID catatan operasional wajib disertakan" },
        { status: 400 },
      );
    }

    if (!description || amount <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Keterangan dan nominal lebih dari Rp 0 wajib diisi",
        },
        { status: 400 },
      );
    }

    const updateData: any = {
      category,
      description,
      amount,
    };

    if (isValidDateString(dateStr)) {
      updateData.date = new Date(`${dateStr}T00:00:00.000Z`);
    }

    const updated = await prisma.operationalExpense.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      message: "Catatan operasional berhasil diperbarui",
      data: updated,
    });
  } catch (error: any) {
    console.error("Error PUT Operational:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Gagal memperbarui catatan operasional",
      },
      { status: 500 },
    );
  }
}

// DELETE: Hapus catatan pengeluaran operasional berdasarkan query ?id=... atau body { id }
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let id = (searchParams.get("id") || "").trim();

    if (!id) {
      try {
        const body = await request.json();
        id = String(body?.id || "").trim();
      } catch {
        // Abaikan jika request tidak memiliki JSON body
      }
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID catatan operasional tidak ditemukan" },
        { status: 400 },
      );
    }

    await prisma.operationalExpense.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Catatan operasional berhasil dihapus",
    });
  } catch (error: any) {
    console.error("Error DELETE Operational:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Gagal menghapus catatan operasional",
      },
      { status: 500 },
    );
  }
}
