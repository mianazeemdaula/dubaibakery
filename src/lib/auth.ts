import { prisma } from "./prisma";
import { cookies } from "next/headers";
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

const SESSION_COOKIE = "session_id";
const SESSION_DAYS = 7;

export function hashPassword(password: string): string {
    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
    const [salt, hash] = stored.split(":");
    const hashBuffer = Buffer.from(hash, "hex");
    const suppliedBuffer = scryptSync(password, salt, 64);
    return timingSafeEqual(hashBuffer, suppliedBuffer);
}

export async function createSession(userId: number): Promise<string> {
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    const session = await prisma.session.create({
        data: { userId, expiresAt },
    });
    return session.id;
}

export async function getSession() {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get(SESSION_COOKIE)?.value;
    if (!sessionId) return null;

    const session = await prisma.session.findUnique({
        where: { id: sessionId },
        include: { user: { select: { id: true, username: true, name: true } } },
    });

    if (!session || session.expiresAt < new Date()) {
        if (session) {
            await prisma.session.delete({ where: { id: sessionId } }).catch(() => { });
        }
        return null;
    }

    return session.user;
}

export async function setSessionCookie(sessionId: string) {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: SESSION_DAYS * 24 * 60 * 60,
        path: "/",
    });
}

export async function clearSessionCookie() {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get(SESSION_COOKIE)?.value;
    if (sessionId) {
        await prisma.session.delete({ where: { id: sessionId } }).catch(() => { });
    }
    cookieStore.delete(SESSION_COOKIE);
}
