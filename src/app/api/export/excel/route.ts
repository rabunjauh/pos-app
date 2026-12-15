import { NextResponse } from "next/server";
import { generateFullExcelBuffer } from "@/lib/excelBackup";

export async function GET() {
  try {
    const { buffer, filename } = await generateFullExcelBuffer();

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("Error Export Excel:", error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Gagal membuat file backup Excel",
      },
      { status: 500 },
    );
  }
}
