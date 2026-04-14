"use server";

import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword, createSession, setSessionCookie, clearSessionCookie } from "@/lib/auth";
import { redirect } from "next/navigation";

export async function login(formData: FormData) {
    const username = (formData.get("username") as string)?.trim();
    const password = formData.get("password") as string;

    if (!username || !password) {
        return { error: "Username and password are required" };
    }

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user || !verifyPassword(password, user.password)) {
        return { error: "Invalid username or password" };
    }

    const sessionId = await createSession(user.id);
    await setSessionCookie(sessionId);
    redirect("/");
}

export async function logout() {
    await clearSessionCookie();
    redirect("/login");
}

export async function ensureDefaultUser() {
    const count = await prisma.user.count();
    if (count === 0) {
        await prisma.user.create({
            data: {
                username: "admin",
                password: hashPassword("admin"),
                name: "Administrator",
            },
        });
    }
}
