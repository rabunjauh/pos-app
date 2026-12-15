import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Helper untuk mendapatkan batas awal dan akhir hari yang konsisten
function getDayRange(dateStr: string) {
  const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
  const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);
  return { startOfDay, endOfDay };
}

// 🔍 GET: Mengambil Data Master & Sales Record Berdasarkan Tanggal
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateStr =
      searchParams.get("date") || new Date().toISOString().split("T")[0];
    const { startOfDay, endOfDay } = getDayRange(dateStr);

    const products = await prisma.product.findMany({
      orderBy: { name: "asc" },
    });
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
    });
    const paymentMethods = await prisma.paymentMethod.findMany({
      orderBy: { name: "asc" },
    });

    const salesRecord = await prisma.salesRecord.findFirst({
      where: {
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        details: true,
        adjustments: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        date: dateStr,
        products: products || [],
        categories: categories || [],
        paymentMethods: paymentMethods || [],
        salesRecord: salesRecord || null,
      },
    });
  } catch (error: any) {
    console.error("Error GET Sales Data:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Gagal mengambil data dari database",
      },
      { status: 500 },
    );
  }
}

// 💾 POST: Menyimpan / Upsert Data Grid Item Terjual & Adjustments
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { date, items, adjustments } = body;

    const dateStr = date || new Date().toISOString().split("T")[0];
    const { startOfDay, endOfDay } = getDayRange(dateStr);
    const recordDate = new Date(`${dateStr}T12:00:00.000Z`);

    const totalRevenue = (items || []).reduce(
      (acc: number, item: any) => acc + (parseFloat(item.subtotal) || 0),
      0,
    );

    const existingRecord = await prisma.salesRecord.findFirst({
      where: {
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    let recordId = existingRecord?.id;

    // Mapping detail produk lengkap dengan initialQty dan remainingQty
    const detailsData = (items || []).map((item: any) => ({
      productId: item.id || null,
      productName: item.name,
      price: parseFloat(item.price) || 0,
      initialQty: parseInt(item.initialQty) || 0,
      remainingQty: parseInt(item.remainingQty) || 0,
      qty: parseInt(item.qty) || 0,
      subtotal: parseFloat(item.subtotal) || 0,
    }));

    if (existingRecord) {
      await prisma.salesRecord.update({
        where: { id: existingRecord.id },
        data: {
          totalRevenue,
          details: {
            deleteMany: {},
            create: detailsData,
          },
        },
      });
    } else {
      const created = await prisma.salesRecord.create({
        data: {
          date: recordDate,
          totalRevenue,
          details: {
            create: detailsData,
          },
        },
      });
      recordId = created.id;
    }

    if (adjustments && Array.isArray(adjustments) && recordId) {
      await prisma.salesAdjustment.deleteMany({
        where: { salesRecordId: recordId },
      });
      if (adjustments.length > 0) {
        await prisma.salesAdjustment.createMany({
          data: adjustments.map((adj: any) => ({
            salesRecordId: recordId!,
            category: adj.category,
            description: adj.description || "",
            paymentMethod: adj.paymentMethod || "Cash",
            amount: parseFloat(adj.amount) || 0,
          })),
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: "Data grid dan mutasi berhasil disimpan ke database!",
    });
  } catch (error: any) {
    console.error("Error POST Sales Record:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Gagal menyimpan data ke database",
      },
      { status: 500 },
    );
  }
}
