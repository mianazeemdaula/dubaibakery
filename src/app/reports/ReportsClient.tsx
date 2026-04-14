"use client";

import { useState, useTransition } from "react";
import { getPurchaseReport, getSaleReport, getBalanceReport } from "./actions";
import { formatCurrency, formatDate } from "@/lib/utils";

type PurchaseReport = Awaited<ReturnType<typeof getPurchaseReport>>;
type SaleReport = Awaited<ReturnType<typeof getSaleReport>>;
type BalanceReport = Awaited<ReturnType<typeof getBalanceReport>>;

function downloadCSV(filename: string, rows: string[][]) {
    const csvContent = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}

export default function ReportsClient() {
    const [activeTab, setActiveTab] = useState<"purchases" | "sales" | "balances">("purchases");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [isPending, startTransition] = useTransition();

    const [purchaseData, setPurchaseData] = useState<PurchaseReport>([]);
    const [saleData, setSaleData] = useState<SaleReport>([]);
    const [balanceData, setBalanceData] = useState<BalanceReport>([]);
    const [loaded, setLoaded] = useState(false);

    const loadReport = () => {
        startTransition(async () => {
            if (activeTab === "purchases") {
                const data = await getPurchaseReport(startDate || undefined, endDate || undefined);
                setPurchaseData(data);
            } else if (activeTab === "sales") {
                const data = await getSaleReport(startDate || undefined, endDate || undefined);
                setSaleData(data);
            } else {
                const data = await getBalanceReport();
                setBalanceData(data);
            }
            setLoaded(true);
        });
    };

    const exportPurchases = () => {
        const header = ["Date", "Vendor", "Material", "Quantity", "Unit", "Price/Unit", "Total", "Notes"];
        const rows: string[][] = [header];
        purchaseData.forEach((p) => {
            p.items.forEach((item) => {
                rows.push([
                    formatDate(p.date),
                    p.vendor.name,
                    item.rawMaterial.name,
                    String(item.quantity),
                    item.rawMaterial.unit,
                    String(item.pricePerUnit),
                    String(item.total),
                    p.notes || "",
                ]);
            });
        });
        const totalRow = ["", "", "", "", "", "TOTAL", String(purchaseData.reduce((s, p) => s + p.total, 0)), ""];
        rows.push(totalRow);
        downloadCSV(`purchases_report_${new Date().toISOString().split("T")[0]}.csv`, rows);
    };

    const exportSales = () => {
        const header = ["Date", "Customer", "Product", "Quantity", "Unit", "Price/Unit", "Total", "Notes"];
        const rows: string[][] = [header];
        saleData.forEach((s) => {
            s.items.forEach((item) => {
                rows.push([
                    formatDate(s.date),
                    s.vendor.name,
                    item.finishedProduct.name,
                    String(item.quantity),
                    item.finishedProduct.unit,
                    String(item.pricePerUnit),
                    String(item.total),
                    s.notes || "",
                ]);
            });
        });
        const totalRow = ["", "", "", "", "", "TOTAL", String(saleData.reduce((s, r) => s + r.total, 0)), ""];
        rows.push(totalRow);
        downloadCSV(`sales_report_${new Date().toISOString().split("T")[0]}.csv`, rows);
    };

    const exportBalances = () => {
        const header = ["Vendor", "Type", "Total Purchases", "Total Sales", "Total Debit", "Total Credit", "Balance", "Status"];
        const rows: string[][] = [header];
        balanceData.forEach((b) => {
            rows.push([
                b.name,
                b.type,
                String(b.totalPurchases),
                String(b.totalSales),
                String(b.debits),
                String(b.credits),
                String(Math.abs(b.balance)),
                b.balance > 0 ? "Receivable" : b.balance < 0 ? "Payable" : "Settled",
            ]);
        });
        downloadCSV(`balance_report_${new Date().toISOString().split("T")[0]}.csv`, rows);
    };

    const tabs = [
        { key: "purchases" as const, label: "Purchase Report" },
        { key: "sales" as const, label: "Sale Report" },
        { key: "balances" as const, label: "Balance Report" },
    ];

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Reports</h1>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem" }}>
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        className={`btn ${activeTab === tab.key ? "btn-primary" : "btn-outline"}`}
                        onClick={() => { setActiveTab(tab.key); setLoaded(false); }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Filters */}
            <div className="card" style={{ marginBottom: "1.5rem" }}>
                <div className="filter-bar">
                    {activeTab !== "balances" && (
                        <>
                            <div className="form-group">
                                <label className="form-label">Start Date</label>
                                <input type="date" className="form-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">End Date</label>
                                <input type="date" className="form-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                            </div>
                        </>
                    )}
                    <button className="btn btn-primary" onClick={loadReport} disabled={isPending}>
                        {isPending ? "Loading..." : "Generate Report"}
                    </button>
                    {loaded && (
                        <button
                            className="btn btn-success"
                            onClick={() => {
                                if (activeTab === "purchases") exportPurchases();
                                else if (activeTab === "sales") exportSales();
                                else exportBalances();
                            }}
                        >
                            📥 Export CSV
                        </button>
                    )}
                </div>
            </div>

            {/* Report Data */}
            {loaded && (
                <div className="card">
                    {activeTab === "purchases" && (
                        <>
                            <h2 className="card-title" style={{ marginBottom: "1rem" }}>Purchase Report</h2>
                            {purchaseData.length === 0 ? (
                                <div className="empty-state"><p>No purchases found for the selected period.</p></div>
                            ) : (
                                <>
                                    <div className="stats-grid" style={{ marginBottom: "1rem" }}>
                                        <div className="stat-card">
                                            <div className="stat-label">Total Purchases</div>
                                            <div className="stat-value text-danger">{formatCurrency(purchaseData.reduce((s, p) => s + p.total, 0))}</div>
                                        </div>
                                        <div className="stat-card">
                                            <div className="stat-label">Transactions</div>
                                            <div className="stat-value text-primary">{purchaseData.length}</div>
                                        </div>
                                    </div>
                                    <div className="table-container">
                                        <table>
                                            <thead>
                                                <tr><th>Date</th><th>Vendor</th><th>Items</th><th>Total</th></tr>
                                            </thead>
                                            <tbody>
                                                {purchaseData.map((p) => (
                                                    <tr key={p.id}>
                                                        <td>{formatDate(p.date)}</td>
                                                        <td>{p.vendor.name}</td>
                                                        <td>{p.items.map((i) => `${i.rawMaterial.name} (${i.quantity})`).join(", ")}</td>
                                                        <td style={{ fontWeight: 500 }}>{formatCurrency(p.total)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </>
                    )}

                    {activeTab === "sales" && (
                        <>
                            <h2 className="card-title" style={{ marginBottom: "1rem" }}>Sale Report</h2>
                            {saleData.length === 0 ? (
                                <div className="empty-state"><p>No sales found for the selected period.</p></div>
                            ) : (
                                <>
                                    <div className="stats-grid" style={{ marginBottom: "1rem" }}>
                                        <div className="stat-card">
                                            <div className="stat-label">Total Sales</div>
                                            <div className="stat-value text-success">{formatCurrency(saleData.reduce((s, r) => s + r.total, 0))}</div>
                                        </div>
                                        <div className="stat-card">
                                            <div className="stat-label">Transactions</div>
                                            <div className="stat-value text-primary">{saleData.length}</div>
                                        </div>
                                    </div>
                                    <div className="table-container">
                                        <table>
                                            <thead>
                                                <tr><th>Date</th><th>Customer</th><th>Items</th><th>Total</th></tr>
                                            </thead>
                                            <tbody>
                                                {saleData.map((s) => (
                                                    <tr key={s.id}>
                                                        <td>{formatDate(s.date)}</td>
                                                        <td>{s.vendor.name}</td>
                                                        <td>{s.items.map((i) => `${i.finishedProduct.name} (${i.quantity})`).join(", ")}</td>
                                                        <td style={{ fontWeight: 500, color: "var(--success)" }}>{formatCurrency(s.total)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </>
                    )}

                    {activeTab === "balances" && (
                        <>
                            <h2 className="card-title" style={{ marginBottom: "1rem" }}>Vendor Balance Report</h2>
                            {balanceData.length === 0 ? (
                                <div className="empty-state"><p>No vendor data found.</p></div>
                            ) : (
                                <div className="table-container">
                                    <table>
                                        <thead>
                                            <tr><th>Vendor</th><th>Type</th><th>Total Purchases</th><th>Total Sales</th><th>Debit</th><th>Credit</th><th>Balance</th><th>Status</th></tr>
                                        </thead>
                                        <tbody>
                                            {balanceData.map((b) => (
                                                <tr key={b.name}>
                                                    <td style={{ fontWeight: 500 }}>{b.name}</td>
                                                    <td><span className="badge badge-info">{b.type}</span></td>
                                                    <td>{formatCurrency(b.totalPurchases)}</td>
                                                    <td>{formatCurrency(b.totalSales)}</td>
                                                    <td>{formatCurrency(b.debits)}</td>
                                                    <td>{formatCurrency(b.credits)}</td>
                                                    <td style={{ fontWeight: 700 }}>{formatCurrency(Math.abs(b.balance))}</td>
                                                    <td>
                                                        <span className={`badge ${b.balance > 0 ? "badge-success" : b.balance < 0 ? "badge-danger" : "badge-info"}`}>
                                                            {b.balance > 0 ? "Receivable" : b.balance < 0 ? "Payable" : "Settled"}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
