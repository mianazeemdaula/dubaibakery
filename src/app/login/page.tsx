import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ensureDefaultUser } from "./actions";
import LoginClient from "./LoginClient";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
    await ensureDefaultUser();
    const user = await getSession();
    if (user) redirect("/");
    return <LoginClient />;
}
