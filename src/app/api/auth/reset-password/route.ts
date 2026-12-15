import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { username, currentPassword, newPassword } = await request.json();

    // 1. Validasi Input
    if (!username || !currentPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: "Semua kolom wajib diisi!" },
        { status: 400 },
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password baru minimal 6 karakter!" },
        { status: 400 },
      );
    }

    // 2. Cari User di Database Supabase
    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Username tidak ditemukan!" },
        { status: 404 },
      );
    }

    // 3. Verifikasi Password Lama
    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );
    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, error: "Password lama Anda salah!" },
        { status: 401 },
      );
    }

    // 4. Hash Password Baru
    const newHashedPassword = await bcrypt.hash(newPassword, 10);

    // 5. Update Password di Supabase
    await prisma.user.update({
      where: { username },
      data: { password: newHashedPassword },
    });

    return NextResponse.json({
      success: true,
      message: "Password berhasil diperbarui! Silakan login kembali.",
    });
  } catch (error) {
    console.error("Error Reset Password:", error);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan pada server" },
      { status: 500 },
    );
  }
}
