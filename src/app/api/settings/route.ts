import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getTodayWIB(): string {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });
}

export async function GET() {
  try {
    const [settingFloat, products, categories, paymentMethods] =
      await Promise.all([
        prisma.setting.findUnique({ where: { key: "initialFloat" } }),
        prisma.product.findMany({ orderBy: { createdAt: "desc" } }),
        prisma.category.findMany({ orderBy: { createdAt: "desc" } }),
        prisma.paymentMethod.findMany({ orderBy: { createdAt: "desc" } }),
      ]);

    return NextResponse.json({
      success: true,
      data: {
        floatAmount: settingFloat?.floatAmount ?? 500000,
        products: products || [],
        categories: categories || [],
        paymentMethods: paymentMethods || [],
      },
    });
  } catch (error: any) {
    console.error("CRITICAL ERROR GET SETTINGS:", error?.message || error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Gagal mengambil data dari database",
      },
      { status: 500 },
    );
  }
}

// 💾 POST: Menyimpan Uang Kembalian (Float) atau Item Master Data Baru
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, payload } = body;

    if (action === "saveFloat") {
      const floatVal = parseFloat(payload.floatAmount) || 0;
      await prisma.setting.upsert({
        where: { key: "initialFloat" },
        update: { value: String(floatVal), floatAmount: floatVal },
        create: {
          key: "initialFloat",
          value: String(floatVal),
          floatAmount: floatVal,
        },
      });
      return NextResponse.json({
        success: true,
        message: "Float berhasil disimpan",
      });
    }

    if (action === "createProduct") {
      const newPrice = parseFloat(payload.price) || 0;
      const todayWIB = getTodayWIB();
      const effectiveDate = new Date(`${todayWIB}T00:00:00.000Z`);

      const item = await prisma.product.create({
        data: {
          name: payload.name,
          price: newPrice,
          priceHistories: {
            create: {
              price: newPrice,
              effectiveDate,
            },
          },
        },
      });
      return NextResponse.json({ success: true, data: item });
    }

    if (action === "createCategory") {
      const item = await prisma.category.create({
        data: {
          name: payload.name,
          type: payload.type,
        },
      });
      return NextResponse.json({ success: true, data: item });
    }

    if (action === "createPayment") {
      const item = await prisma.paymentMethod.create({
        data: {
          name: payload.name,
        },
      });
      return NextResponse.json({ success: true, data: item });
    }

    return NextResponse.json(
      { success: false, error: "Aksi tidak valid" },
      { status: 400 },
    );
  } catch (error: any) {
    console.error("Error POST Settings:", error?.message || error);
    return NextResponse.json(
      { success: false, error: "Gagal menyimpan data ke database" },
      { status: 500 },
    );
  }
}

// ✏️ PUT: Memperbarui Master Data (Produk, Kategori, Metode Pembayaran)
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { entity, id, payload } = body;

    if (!id || !entity) {
      return NextResponse.json(
        { success: false, error: "ID dan Entitas wajib diisi" },
        { status: 400 },
      );
    }

    if (entity === "product") {
      const newPrice = parseFloat(payload.price) || 0;
      const todayWIB = getTodayWIB();
      const effectiveDate = new Date(`${todayWIB}T00:00:00.000Z`);

      const result = await prisma.$transaction(
        async (tx) => {
          const existingProduct = await tx.product.findUnique({
            where: { id },
            include: { priceHistories: true },
          });

          if (!existingProduct) {
            return null;
          }

          const updated = await tx.product.update({
            where: { id },
            data: {
              name: payload.name,
              price: newPrice,
            },
          });

          if (existingProduct.price !== newPrice) {
            // Perubahan pertama kali: kunci harga lama agar berlaku untuk seluruh tanggal sebelumnya
            if (existingProduct.priceHistories.length === 0) {
              await tx.productPriceHistory.create({
                data: {
                  productId: id,
                  price: existingProduct.price,
                  effectiveDate: new Date("2000-01-01T00:00:00.000Z"),
                },
              });
            }

            // Jika harga sudah pernah diubah di tanggal hari ini (WIB), update baris hari ini agar tidak menumpuk
            const existingTodayHistory = existingProduct.priceHistories.find(
              (h) =>
                new Date(h.effectiveDate).getTime() === effectiveDate.getTime(),
            );

            if (existingTodayHistory) {
              await tx.productPriceHistory.update({
                where: { id: existingTodayHistory.id },
                data: { price: newPrice },
              });
            } else {
              await tx.productPriceHistory.create({
                data: {
                  productId: id,
                  price: newPrice,
                  effectiveDate,
                },
              });
            }
          }

          return updated;
        },
        { maxWait: 10000, timeout: 15000 },
      );

      if (!result) {
        return NextResponse.json(
          { success: false, error: "Produk tidak ditemukan" },
          { status: 404 },
        );
      }

      return NextResponse.json({ success: true, data: result });
    }

    if (entity === "category") {
      const item = await prisma.category.update({
        where: { id },
        data: {
          name: payload.name,
          type: payload.type,
        },
      });
      return NextResponse.json({ success: true, data: item });
    }

    if (entity === "payment") {
      const item = await prisma.paymentMethod.update({
        where: { id },
        data: {
          name: payload.name,
        },
      });
      return NextResponse.json({ success: true, data: item });
    }

    return NextResponse.json(
      { success: false, error: "Entitas tidak valid" },
      { status: 400 },
    );
  } catch (error: any) {
    console.error("Error PUT Settings:", error?.message || error);
    return NextResponse.json(
      { success: false, error: "Gagal memperbarui data" },
      { status: 500 },
    );
  }
}

// 🗑️ DELETE: Menghapus Item dari Database
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const entity = searchParams.get("entity");
    const id = searchParams.get("id");

    if (!id || !entity) {
      return NextResponse.json(
        { success: false, error: "ID dan Entitas wajib diisi" },
        { status: 400 },
      );
    }

    if (entity === "product") {
      await prisma.product.delete({ where: { id } });
    } else if (entity === "category") {
      await prisma.category.delete({ where: { id } });
    } else if (entity === "payment") {
      await prisma.paymentMethod.delete({ where: { id } });
    }

    return NextResponse.json({
      success: true,
      message: "Data berhasil dihapus",
    });
  } catch (error: any) {
    console.error("Error DELETE Settings:", error?.message || error);
    return NextResponse.json(
      { success: false, error: "Gagal menghapus data dari database" },
      { status: 500 },
    );
  }
}
