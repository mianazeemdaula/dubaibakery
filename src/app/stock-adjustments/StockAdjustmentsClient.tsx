"use client";

import { useState, useTransition } from "react";
import { createStockAdjustment } from "./actions";
import { formatDate, toInputDate } from "@/lib/utils";

type RawMaterial = { id: number; name: string; unit: string; currentStock: number };
type Adjustment = {
    id: number;
    rawMaterialId: number;
    quantity: number;
    type: string;
    reason: string | null;
    date: Date;
    rawMaterial: RawMaterial;
};

export default function StockAdjustmentsClient({
    adjustments,
    rawMaterials,
}: {
    adjustments: Adjustment[];
    rawMaterials: RawMaterial[];
}) {
    const [showForm, setShowForm] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState("");

    const handleSubmit = (formData: FormData) => {
        setError("");
        startTransition(async () => {
            try {
                await createStockAdjustment(formData);
                setShowForm(false);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Stock Adjustments</h1>
                <button className="btn btn-primary" onClick={() => { setShowForm(true); setError(""); }}>
                    + New Adjustment
                </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">New Stock Adjustment</h2>
                        <form action={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Raw Material *</label>
                                <select name="rawMaterialId" className="form-select" required>
                                    <option value="">Select material...</option>
                                    {rawMaterials.map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.name} (Current: {m.currentStock} {m.unit})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Type *</label>
                                    <select name="type" className="form-select" required>
                                        <option value="ADD">Add Stock</option>
                                        <option value="REMOVE">Remove Stock</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Quantity *</label>
                                    <input name="quantity" type="number" step="0.01" min="0.01" className="form-input" required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Date</label>
                                    <input name="date" type="date" className="form-input" defaultValue={toInputDate(new Date())} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Reason</label>
                                <textarea name="reason" className="form-textarea" placeholder="e.g., Damaged goods, Physical count correction, Wastage..." />
                            </div>
                            <div className="actions">
                                <button type="submit" className="btn btn-primary" disabled={isPending}>
                                    {isPending ? "Saving..." : "Save Adjustment"}
                                </button>
                                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="card">
                {adjustments.length === 0 ? (
                    <div className="empty-state"><p>No stock adjustments yet.</p></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr><th>Date</th><th>Material</th><th>Type</th><th>Quantity</th><th>Reason</th></tr>
                            </thead>
                            <tbody>
                                {adjustments.map((a) => (
                                    <tr key={a.id}>
                                        <td>{formatDate(a.date)}</td>
                                        <td style={{ fontWeight: 500 }}>{a.rawMaterial.name}</td>
                                        <td>
                                            <span className={`badge ${a.type === "ADD" ? "badge-success" : "badge-danger"}`}>
                                                {a.type}
                                            </span>
                                        </td>
                                        <td>
                                            {a.type === "ADD" ? "+" : "-"}{a.quantity} {a.rawMaterial.unit}
                                        </td>
                                        <td>{a.reason || "-"}</td>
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
