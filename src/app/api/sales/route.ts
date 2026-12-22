import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getTodayWIB(): string {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });
}

// Rentang 1 hari penuh dalam zona waktu WIB (+07:00)
// Contoh 2026-12-08 -> 2026-12-07T17:00:00.000Z s.d. 2026-12-08T16:59:59.999Z
function getDayRange(dateStr: string) {
  const startOfDay = new Date(`${dateStr}T00:00:00.000+07:00`);
  const endOfDay = new Date(`${dateStr}T23:59:59.999+07:00`);
  return { startOfDay, endOfDay };
}

// Menentukan harga produk yang berlaku pada tanggal target
function getEffectivePrice(
  product: {
    price: number;
    priceHistories: { price: number; effectiveDate: Date; createdAt: Date }[];
  },
  endOfDay: Date,
): number {
  const histories = product.priceHistories || [];
  if (histories.length === 0) {
    return product.price;
  }

  const sorted = [...histories].sort((a, b) => {
    const diff =
      new Date(a.effectiveDate).getTime() - new Date(b.effectiveDate).getTime();
    if (diff !== 0) return diff;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  const applicable = sorted.filter(
    (h) => new Date(h.effectiveDate).getTime() <= endOfDay.getTime(),
  );

  if (applicable.length > 0) {
    return applicable[applicable.length - 1].price;
  }

  return sorted[0].price;
}

async function saveSalesRecord(
  dateStr: string,
  items: any[],
  adjustments: any[] | undefined,
) {
  const { startOfDay, endOfDay } = getDayRange(dateStr);
  const recordDate = new Date(`${dateStr}T12:00:00.000Z`);

  const totalRevenue = (items || []).reduce(
    (acc: number, item: any) => acc + (parseFloat(item.subtotal) || 0),
    0,
  );

  const detailsData = (items || []).map((item: any) => ({
    productId: item.id || null,
    productName: item.name,
    price: parseFloat(item.price) || 0,
    initialQty: parseInt(item.initialQty) || 0,
    remainingQty: parseInt(item.remainingQty) || 0,
    qty: parseInt(item.qty) || 0,
    subtotal: parseFloat(item.subtotal) || 0,
  }));

  await prisma.$transaction(
    async (tx) => {
      const existingRecord = await tx.salesRecord.findFirst({
        where: {
          date: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
        orderBy: { updatedAt: "desc" },
      });

      let recordId = existingRecord?.id;

      if (existingRecord) {
        await tx.salesRecord.update({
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
        const created = await tx.salesRecord.create({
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
        await tx.salesAdjustment.deleteMany({
          where: { salesRecordId: recordId },
        });
        if (adjustments.length > 0) {
          await tx.salesAdjustment.createMany({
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
    },
    { maxWait: 10000, timeout: 15000 },
  );
}

// GET: Mengambil Data Master (Harga Sesuai Tanggal) & Sales Record
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get("date") || getTodayWIB();
    const { startOfDay, endOfDay } = getDayRange(dateStr);

    const [productsRaw, categories, paymentMethods, salesRecord] =
      await Promise.all([
        prisma.product.findMany({
          include: {
            priceHistories: {
              orderBy: [{ effectiveDate: "asc" }, { createdAt: "asc" }],
            },
          },
          orderBy: { name: "asc" },
        }),
        prisma.category.findMany({
          orderBy: { name: "asc" },
        }),
        prisma.paymentMethod.findMany({
          orderBy: { name: "asc" },
        }),
        prisma.salesRecord.findFirst({
          where: {
            date: {
              gte: startOfDay,
              lte: endOfDay,
            },
          },
          orderBy: { updatedAt: "desc" },
          include: {
            details: true,
            adjustments: true,
          },
        }),
      ]);

    const products = productsRaw.map((prod) => ({
      id: prod.id,
      name: prod.name,
      price: getEffectivePrice(prod, endOfDay),
      currentPrice: prod.price,
      createdAt: prod.createdAt,
      updatedAt: prod.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      data: {
        date: dateStr,
        products,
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

// POST: Menyimpan / Upsert Data Grid Item Terjual & Adjustments
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { date, items, adjustments } = body;
    const dateStr = date || getTodayWIB();

    try {
      await saveSalesRecord(dateStr, items, adjustments);
    } catch (err: any) {
      if (err?.code === "P2002") {
        await saveSalesRecord(dateStr, items, adjustments);
      } else {
        throw err;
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
