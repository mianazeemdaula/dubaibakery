"use client";

import { useState, useTransition } from "react";
import { createSale, deleteSale, getVendorBalanceForSale } from "./actions";
import { formatCurrency, formatDate, toInputDate } from "@/lib/utils";

type Vendor = { id: number; name: string; type: string };
type Product = { id: number; name: string; unit: string; price: number };
type SaleItemType = {
    id: number;
    finishedProductId: number;
    quantity: number;
    pricePerUnit: number;
    total: number;
    finishedProduct: Product;
};
type Sale = {
    id: number;
    vendorId: number;
    date: Date;
    total: number;
    notes: string | null;
    vendor: Vendor;
    items: SaleItemType[];
};

type LineItem = { finishedProductId: string; quantity: number; pricePerUnit: number };

function printInvoice(sale: Sale, balance: { debits: number; credits: number; balance: number }) {
    const w = window.open("", "_blank", "width=800,height=600");
    if (!w) return;
    const rows = sale.items.map((item) =>
        `<tr><td>${item.finishedProduct.name}</td><td>${item.quantity} ${item.finishedProduct.unit}</td><td style="text-align:right">PKR ${item.pricePerUnit.toLocaleString()}</td><td style="text-align:right">PKR ${item.total.toLocaleString()}</td></tr>`
    ).join("");
    const bal = balance.balance;
    const balLabel = bal > 0 ? "Receivable" : bal < 0 ? "Payable" : "Settled";
    const balColor = bal > 0 ? "#dc2626" : bal < 0 ? "#059669" : "#666";
    w.document.write(`<!DOCTYPE html><html><head><title>Invoice #${sale.id}</title><style>
*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,sans-serif;padding:20px;color:#333;font-size:13px}
.header{text-align:center;margin-bottom:20px;border-bottom:2px solid #333;padding-bottom:10px}
.header h1{font-size:20px;margin-bottom:2px}.header p{color:#666;font-size:12px}
.info{display:flex;justify-content:space-between;margin-bottom:15px;font-size:12px}
table{width:100%;border-collapse:collapse;margin-bottom:15px}th,td{padding:6px 8px;border:1px solid #ddd;font-size:12px}
th{background:#f5f5f5;text-align:left}tfoot td{font-weight:bold;background:#f9f9f9}
.balance-box{margin-top:10px;padding:10px;border:2px solid ${balColor};border-radius:6px;text-align:center}
.balance-box .label{font-size:11px;color:#666;margin-bottom:2px}.balance-box .amount{font-size:16px;font-weight:bold;color:${balColor}}
.footer{text-align:center;margin-top:20px;font-size:11px;color:#888}
@media print{body{padding:10px}button{display:none!important}}
</style></head><body>
<div class="header"><h1>🧁 Dubai Bakery</h1><p>Sales Invoice</p></div>
<div class="info"><div><strong>Invoice:</strong> #${sale.id}<br><strong>Date:</strong> ${new Date(sale.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div>
<div style="text-align:right"><strong>Customer:</strong> ${sale.vendor.name}</div></div>
<table><thead><tr><th>Product</th><th>Qty</th><th style="text-align:right">Price</th><th style="text-align:right">Total</th></tr></thead>
<tbody>${rows}</tbody>
<tfoot><tr><td colspan="3" style="text-align:right">Grand Total</td><td style="text-align:right">PKR ${sale.total.toLocaleString()}</td></tr></tfoot></table>
${sale.notes ? `<p><strong>Notes:</strong> ${sale.notes}</p>` : ""}
<div class="balance-box">
<div class="label">Customer Balance (${balLabel})</div>
<div class="amount">PKR ${Math.abs(bal).toLocaleString()}</div>
<div style="font-size:10px;color:#888;margin-top:2px">Total Sales: PKR ${balance.debits.toLocaleString()} | Total Paid: PKR ${balance.credits.toLocaleString()}</div>
</div>
<div class="footer">Thank you for your business!</div>
<button onclick="window.print()" style="margin-top:15px;padding:6px 16px;cursor:pointer;border:1px solid #ccc;border-radius:4px;background:#f5f5f5">Print</button>
</body></html>`);
    w.document.close();
}

export default function SalesClient({
    sales,
    vendors,
    products,
}: {
    sales: Sale[];
    vendors: Vendor[];
    products: Product[];
}) {
    const [showForm, setShowForm] = useState(false);
    const [showDetail, setShowDetail] = useState<Sale | null>(null);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState("");
    const [vendorId, setVendorId] = useState("");
    const [date, setDate] = useState(toInputDate(new Date()));
    const [notes, setNotes] = useState("");
    const [items, setItems] = useState<LineItem[]>([{ finishedProductId: "", quantity: 0, pricePerUnit: 0 }]);

    const customers = vendors.filter((v) => v.type === "CUSTOMER" || v.type === "BOTH");

    const resetForm = () => {
        setVendorId("");
        setDate(toInputDate(new Date()));
        setNotes("");
        setItems([{ finishedProductId: "", quantity: 0, pricePerUnit: 0 }]);
        setError("");
    };

    const addItem = () => setItems([...items, { finishedProductId: "", quantity: 0, pricePerUnit: 0 }]);
    const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
    const updateItem = (i: number, field: string, value: string | number) => {
        const updated = [...items];
        updated[i] = { ...updated[i], [field]: value };
        if (field === "finishedProductId") {
            const product = products.find((p) => String(p.id) === value);
            if (product) updated[i].pricePerUnit = product.price;
        }
        setItems(updated);
    };

    const lineTotal = (item: LineItem) => item.quantity * item.pricePerUnit;
    const grandTotal = items.reduce((sum, item) => sum + lineTotal(item), 0);

    const handleSubmit = () => {
        setError("");
        const validItems = items.filter((i) => i.finishedProductId && i.quantity > 0 && i.pricePerUnit > 0);
        if (!vendorId) { setError("Select a customer"); return; }
        if (validItems.length === 0) { setError("Add at least one item"); return; }

        startTransition(async () => {
            try {
                await createSale({ vendorId, date, notes, items: validItems });
                setShowForm(false);
                resetForm();
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm("Delete this sale? Stock will be restored.")) return;
        startTransition(async () => {
            try {
                await deleteSale(id);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const handlePrint = async (sale: Sale) => {
        const balance = await getVendorBalanceForSale(sale.vendorId);
        printInvoice(sale, balance);
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Sales</h1>
                <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
                    + New Sale
                </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">New Sale</h2>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Customer *</label>
                                <select className="form-select" value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
                                    <option value="">Select customer...</option>
                                    {customers.map((v) => (
                                        <option key={v.id} value={v.id}>{v.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Date</label>
                                <input type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} />
                            </div>
                        </div>

                        <table className="items-table">
                            <thead>
                                <tr><th>Product</th><th style={{ width: "70px" }}>Qty</th><th style={{ width: "90px" }}>Price/Unit</th><th style={{ width: "80px" }}>Total</th><th style={{ width: "30px" }}></th></tr>
                            </thead>
                            <tbody>
                                {items.map((item, i) => (
                                    <tr key={i}>
                                        <td>
                                            <select className="form-select" value={item.finishedProductId} onChange={(e) => updateItem(i, "finishedProductId", e.target.value)}>
                                                <option value="">Select...</option>
                                                {products.map((p) => (
                                                    <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td><input type="number" step="0.01" className="form-input" value={item.quantity || ""} onChange={(e) => updateItem(i, "quantity", parseFloat(e.target.value) || 0)} /></td>
                                        <td><input type="number" step="0.01" className="form-input" value={item.pricePerUnit || ""} onChange={(e) => updateItem(i, "pricePerUnit", parseFloat(e.target.value) || 0)} /></td>
                                        <td style={{ fontWeight: 500, fontSize: "0.8rem" }}>{formatCurrency(lineTotal(item))}</td>
                                        <td>{items.length > 1 && <button type="button" className="btn btn-danger btn-sm" onClick={() => removeItem(i)}>×</button>}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <button type="button" className="btn btn-outline btn-sm" onClick={addItem} style={{ marginTop: "0.25rem" }}>+ Add Item</button>

                        <div style={{ textAlign: "right", margin: "0.5rem 0", fontSize: "1rem", fontWeight: 700 }}>
                            Total: {formatCurrency(grandTotal)}
                        </div>

                        <div className="form-group">
                            <label className="form-label">Notes</label>
                            <textarea className="form-textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
                        </div>

                        <div className="actions">
                            <button className="btn btn-primary" onClick={handleSubmit} disabled={isPending}>
                                {isPending ? "Saving..." : "Save Sale"}
                            </button>
                            <button className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            {showDetail && (
                <div className="modal-overlay" onClick={() => setShowDetail(null)}>
                    <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                            <h2 className="modal-title" style={{ marginBottom: 0 }}>Sale #{showDetail.id}</h2>
                            <button className="btn btn-outline btn-sm" onClick={() => handlePrint(showDetail)}>🖨 Print</button>
                        </div>
                        <p style={{ fontSize: "0.8rem" }}><strong>Customer:</strong> {showDetail.vendor.name} &nbsp;|&nbsp; <strong>Date:</strong> {formatDate(showDetail.date)}</p>
                        {showDetail.notes && <p style={{ fontSize: "0.8rem", marginTop: "0.25rem" }}><strong>Notes:</strong> {showDetail.notes}</p>}
                        <table style={{ marginTop: "0.5rem" }}>
                            <thead>
                                <tr><th>Product</th><th>Qty</th><th>Price/Unit</th><th>Total</th></tr>
                            </thead>
                            <tbody>
                                {showDetail.items.map((item) => (
                                    <tr key={item.id}>
                                        <td>{item.finishedProduct.name}</td>
                                        <td>{item.quantity} {item.finishedProduct.unit}</td>
                                        <td>{formatCurrency(item.pricePerUnit)}</td>
                                        <td>{formatCurrency(item.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td colSpan={3} style={{ fontWeight: 700, textAlign: "right" }}>Grand Total</td>
                                    <td style={{ fontWeight: 700 }}>{formatCurrency(showDetail.total)}</td>
                                </tr>
                            </tfoot>
                        </table>
                        <div className="actions" style={{ marginTop: "0.5rem" }}>
                            <button className="btn btn-outline" onClick={() => setShowDetail(null)}>Close</button>
                        </div>
                    </div>
                </div>
            )}

            <div className="card">
                {sales.length === 0 ? (
                    <div className="empty-state"><p>No sales yet.</p></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr><th>#</th><th>Date</th><th>Customer</th><th>Items</th><th>Total</th><th>Actions</th></tr>
                            </thead>
                            <tbody>
                                {sales.map((s) => (
                                    <tr key={s.id}>
                                        <td>{s.id}</td>
                                        <td>{formatDate(s.date)}</td>
                                        <td style={{ fontWeight: 500 }}>{s.vendor.name}</td>
                                        <td>{s.items.length} items</td>
                                        <td style={{ fontWeight: 500, color: "var(--success)" }}>{formatCurrency(s.total)}</td>
                                        <td>
                                            <div className="actions">
                                                <button className="btn btn-outline btn-sm" onClick={() => setShowDetail(s)}>View</button>
                                                <button className="btn btn-outline btn-sm" onClick={() => handlePrint(s)}>🖨</button>
                                                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s.id)} disabled={isPending}>Del</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
