"use client";

import { useState, useTransition } from "react";
import { createPurchase, deletePurchase } from "./actions";
import { formatCurrency, formatDate, toInputDate } from "@/lib/utils";

type Vendor = { id: number; name: string; type: string };
type RawMaterial = { id: number; name: string; unit: string; costPerUnit: number };
type PurchaseItem = {
    id: number;
    rawMaterialId: number;
    quantity: number;
    pricePerUnit: number;
    total: number;
    rawMaterial: RawMaterial;
};
type Purchase = {
    id: number;
    vendorId: number;
    date: Date;
    total: number;
    notes: string | null;
    vendor: Vendor;
    items: PurchaseItem[];
};

type LineItem = { rawMaterialId: string; quantity: number; pricePerUnit: number };

function printInvoice(purchase: Purchase) {
    const w = window.open("", "_blank", "width=800,height=600");
    if (!w) return;
    const rows = purchase.items.map((item) =>
        `<tr><td>${item.rawMaterial.name}</td><td>${item.quantity} ${item.rawMaterial.unit}</td><td style="text-align:right">PKR ${item.pricePerUnit.toLocaleString()}</td><td style="text-align:right">PKR ${item.total.toLocaleString()}</td></tr>`
    ).join("");
    w.document.write(`<!DOCTYPE html><html><head><title>Purchase #${purchase.id}</title><style>
*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,sans-serif;padding:20px;color:#333;font-size:13px}
.header{text-align:center;margin-bottom:20px;border-bottom:2px solid #333;padding-bottom:10px}
.header h1{font-size:20px;margin-bottom:2px}.header p{color:#666;font-size:12px}
.info{display:flex;justify-content:space-between;margin-bottom:15px;font-size:12px}
table{width:100%;border-collapse:collapse;margin-bottom:15px}th,td{padding:6px 8px;border:1px solid #ddd;font-size:12px}
th{background:#f5f5f5;text-align:left}tfoot td{font-weight:bold;background:#f9f9f9}
.footer{text-align:center;margin-top:20px;font-size:11px;color:#888}
@media print{body{padding:10px}button{display:none!important}}
</style></head><body>
<div class="header"><h1>🧁 Dubai Bakery</h1><p>Purchase Invoice</p></div>
<div class="info"><div><strong>Purchase:</strong> #${purchase.id}<br><strong>Date:</strong> ${new Date(purchase.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div>
<div style="text-align:right"><strong>Vendor:</strong> ${purchase.vendor.name}</div></div>
<table><thead><tr><th>Material</th><th>Qty</th><th style="text-align:right">Price</th><th style="text-align:right">Total</th></tr></thead>
<tbody>${rows}</tbody>
<tfoot><tr><td colspan="3" style="text-align:right">Grand Total</td><td style="text-align:right">PKR ${purchase.total.toLocaleString()}</td></tr></tfoot></table>
${purchase.notes ? `<p><strong>Notes:</strong> ${purchase.notes}</p>` : ""}
<div class="footer">Purchase Record</div>
<button onclick="window.print()" style="margin-top:15px;padding:6px 16px;cursor:pointer;border:1px solid #ccc;border-radius:4px;background:#f5f5f5">Print</button>
</body></html>`);
    w.document.close();
}

export default function PurchasesClient({
    purchases,
    vendors,
    rawMaterials,
}: {
    purchases: Purchase[];
    vendors: Vendor[];
    rawMaterials: RawMaterial[];
}) {
    const [showForm, setShowForm] = useState(false);
    const [showDetail, setShowDetail] = useState<Purchase | null>(null);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState("");
    const [vendorId, setVendorId] = useState("");
    const [date, setDate] = useState(toInputDate(new Date()));
    const [notes, setNotes] = useState("");
    const [items, setItems] = useState<LineItem[]>([{ rawMaterialId: "", quantity: 0, pricePerUnit: 0 }]);

    const suppliers = vendors.filter((v) => v.type === "SUPPLIER" || v.type === "BOTH");

    const resetForm = () => {
        setVendorId("");
        setDate(toInputDate(new Date()));
        setNotes("");
        setItems([{ rawMaterialId: "", quantity: 0, pricePerUnit: 0 }]);
        setError("");
    };

    const addItem = () => setItems([...items, { rawMaterialId: "", quantity: 0, pricePerUnit: 0 }]);
    const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
    const updateItem = (i: number, field: string, value: string | number) => {
        const updated = [...items];
        updated[i] = { ...updated[i], [field]: value };
        setItems(updated);
    };

    const lineTotal = (item: LineItem) => item.quantity * item.pricePerUnit;
    const grandTotal = items.reduce((sum, item) => sum + lineTotal(item), 0);

    const handleSubmit = () => {
        setError("");
        const validItems = items.filter((i) => i.rawMaterialId && i.quantity > 0 && i.pricePerUnit > 0);
        if (!vendorId) { setError("Select a vendor"); return; }
        if (validItems.length === 0) { setError("Add at least one item"); return; }

        startTransition(async () => {
            try {
                await createPurchase({ vendorId, date, notes, items: validItems });
                setShowForm(false);
                resetForm();
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm("Delete this purchase? Stock will be reversed.")) return;
        startTransition(async () => {
            try {
                await deletePurchase(id);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Purchases</h1>
                <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
                    + New Purchase
                </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">New Purchase</h2>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Vendor (Supplier) *</label>
                                <select className="form-select" value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
                                    <option value="">Select vendor...</option>
                                    {suppliers.map((v) => (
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
                                <tr><th>Material</th><th style={{ width: "70px" }}>Qty</th><th style={{ width: "90px" }}>Price/Unit</th><th style={{ width: "80px" }}>Total</th><th style={{ width: "30px" }}></th></tr>
                            </thead>
                            <tbody>
                                {items.map((item, i) => (
                                    <tr key={i}>
                                        <td>
                                            <select className="form-select" value={item.rawMaterialId} onChange={(e) => updateItem(i, "rawMaterialId", e.target.value)}>
                                                <option value="">Select...</option>
                                                {rawMaterials.map((m) => (
                                                    <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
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
                                {isPending ? "Saving..." : "Save Purchase"}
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
                            <h2 className="modal-title" style={{ marginBottom: 0 }}>Purchase #{showDetail.id}</h2>
                            <button className="btn btn-outline btn-sm" onClick={() => printInvoice(showDetail)}>🖨 Print</button>
                        </div>
                        <p style={{ fontSize: "0.8rem" }}><strong>Vendor:</strong> {showDetail.vendor.name} &nbsp;|&nbsp; <strong>Date:</strong> {formatDate(showDetail.date)}</p>
                        {showDetail.notes && <p style={{ fontSize: "0.8rem", marginTop: "0.25rem" }}><strong>Notes:</strong> {showDetail.notes}</p>}
                        <table style={{ marginTop: "0.5rem" }}>
                            <thead>
                                <tr><th>Material</th><th>Qty</th><th>Price/Unit</th><th>Total</th></tr>
                            </thead>
                            <tbody>
                                {showDetail.items.map((item) => (
                                    <tr key={item.id}>
                                        <td>{item.rawMaterial.name}</td>
                                        <td>{item.quantity} {item.rawMaterial.unit}</td>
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
                {purchases.length === 0 ? (
                    <div className="empty-state"><p>No purchases yet.</p></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr><th>#</th><th>Date</th><th>Vendor</th><th>Items</th><th>Total</th><th>Actions</th></tr>
                            </thead>
                            <tbody>
                                {purchases.map((p) => (
                                    <tr key={p.id}>
                                        <td>{p.id}</td>
                                        <td>{formatDate(p.date)}</td>
                                        <td style={{ fontWeight: 500 }}>{p.vendor.name}</td>
                                        <td>{p.items.length} items</td>
                                        <td style={{ fontWeight: 500 }}>{formatCurrency(p.total)}</td>
                                        <td>
                                            <div className="actions">
                                                <button className="btn btn-outline btn-sm" onClick={() => setShowDetail(p)}>View</button>
                                                <button className="btn btn-outline btn-sm" onClick={() => printInvoice(p)}>🖨</button>
                                                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)} disabled={isPending}>Del</button>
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
