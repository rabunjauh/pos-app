import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret-key-pos";

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: "Username dan password wajib diisi" },
        { status: 400 },
      );
    }

    // 1. Cari user di Supabase
    let user = await prisma.user.findUnique({
      where: { username },
    });

    // 2. Auto-create user admin jika database masih kosong
    if (!user && username === "admin") {
      const hashedPassword = await bcrypt.hash("admin123", 10);
      user = await prisma.user.create({
        data: {
          username: "admin",
          name: "Administrator POS",
          password: hashedPassword,
          role: "admin",
        },
      });
      console.log("✅ Akun Admin Default Otomatis Dibuat di Supabase");
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Username atau password salah" },
        { status: 401 },
      );
    }

    // 3. Verifikasi Password Bcrypt
    const isPasswordValid = await bcrypt.compare(password, user.password);

    // Fallback jika hash SQL manual tidak cocok dengan bcrypt
    if (!isPasswordValid && username === "admin" && password === "admin123") {
      const newHashedPassword = await bcrypt.hash("admin123", 10);
      user = await prisma.user.update({
        where: { username: "admin" },
        data: { password: newHashedPassword },
      });
    } else if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, error: "Username atau password salah" },
        { status: 401 },
      );
    }

    // 4. Generate Token JWT
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: "1d" },
    );

    const response = NextResponse.json(
      {
        success: true,
        message: "Login berhasil",
        user: { name: user.name, username: user.username, role: user.role },
      },
      { status: 200 },
    );

    response.cookies.set("pos_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("Error Auth Login:", error?.message || error);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan koneksi ke database" },
      { status: 500 },
    );
  }
}
