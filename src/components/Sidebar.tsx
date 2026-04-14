"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

const navItems = [
    { href: "/", label: "Dashboard", icon: "📊" },
    { href: "/vendors", label: "Vendors", icon: "🏪" },
    { href: "/raw-materials", label: "Raw Materials", icon: "🧱" },
    { href: "/products", label: "Products", icon: "🍞" },
    { href: "/purchases", label: "Purchases", icon: "🛒" },
    { href: "/sales", label: "Sales", icon: "💰" },
    { href: "/stock-adjustments", label: "Stock Adjust", icon: "📦" },
    { href: "/expenses", label: "Expenses", icon: "👷" },
    { href: "/ledger", label: "Ledger", icon: "📒" },
    { href: "/reports", label: "Reports", icon: "📈" },
];

export default function Sidebar() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    useEffect(() => { setOpen(false); }, [pathname]);

    return (
        <>
            <button className="sidebar-toggle" onClick={() => setOpen(!open)}>☰</button>
            <div className={`sidebar-overlay ${open ? "open" : ""}`} onClick={() => setOpen(false)} />
            <aside className={`sidebar ${open ? "open" : ""}`}>
                <div className="sidebar-brand">🧁 Dubai Bakery</div>
                <nav className="sidebar-nav">
                    {navItems.map((item) => {
                        const isActive =
                            pathname === item.href ||
                            (item.href !== "/" && pathname.startsWith(item.href));
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`sidebar-link ${isActive ? "active" : ""}`}
                            >
                                <span>{item.icon}</span>
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>
            </aside>
        </>
    );
}
