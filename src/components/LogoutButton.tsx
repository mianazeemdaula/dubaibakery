"use client";

import { logout } from "@/app/login/actions";
import { useTransition } from "react";

export function LogoutButton() {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            className="btn btn-outline btn-sm"
            disabled={isPending}
            onClick={() => startTransition(() => logout())}
        >
            {isPending ? "..." : "Logout"}
        </button>
    );
}
