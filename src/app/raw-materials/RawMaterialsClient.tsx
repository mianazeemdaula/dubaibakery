"use client";

import { useState, useTransition } from "react";
import { createRawMaterial, updateRawMaterial, deleteRawMaterial } from "./actions";
import { formatCurrency } from "@/lib/utils";

type RawMaterial = {
    id: number;
    name: string;
    unit: string;
    currentStock: number;
    minStock: number;
    costPerUnit: number;
};

export default function RawMaterialsClient({ materials }: { materials: RawMaterial[] }) {
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState<RawMaterial | null>(null);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState("");

    const handleSubmit = (formData: FormData) => {
        setError("");
        startTransition(async () => {
            try {
                if (editing) {
                    await updateRawMaterial(editing.id, formData);
                } else {
                    await createRawMaterial(formData);
                }
                setShowForm(false);
                setEditing(null);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm("Delete this raw material?")) return;
        startTransition(async () => {
            try {
                await deleteRawMaterial(id);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Raw Materials</h1>
                <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true); setError(""); }}>
                    + Add Material
                </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">{editing ? "Edit Material" : "Add Material"}</h2>
                        <form action={handleSubmit}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Name *</label>
                                    <input name="name" className="form-input" required defaultValue={editing?.name || ""} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Unit *</label>
                                    <select name="unit" className="form-select" defaultValue={editing?.unit || "kg"}>
                                        <option value="kg">Kilogram (kg)</option>
                                        <option value="g">Gram (g)</option>
                                        <option value="litre">Litre</option>
                                        <option value="ml">Millilitre (ml)</option>
                                        <option value="piece">Piece</option>
                                        <option value="dozen">Dozen</option>
                                        <option value="bag">Bag</option>
                                        <option value="box">Box</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-row">
                                {!editing && (
                                    <div className="form-group">
                                        <label className="form-label">Initial Stock</label>
                                        <input name="currentStock" type="number" step="0.01" className="form-input" defaultValue="0" />
                                    </div>
                                )}
                                <div className="form-group">
                                    <label className="form-label">Minimum Stock Level</label>
                                    <input name="minStock" type="number" step="0.01" className="form-input" defaultValue={editing?.minStock || "0"} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Cost Per Unit</label>
                                    <input name="costPerUnit" type="number" step="0.01" className="form-input" defaultValue={editing?.costPerUnit || "0"} />
                                </div>
                            </div>
                            <div className="actions">
                                <button type="submit" className="btn btn-primary" disabled={isPending}>
                                    {isPending ? "Saving..." : editing ? "Update" : "Create"}
                                </button>
                                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="card">
                {materials.length === 0 ? (
                    <div className="empty-state"><p>No raw materials yet.</p></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Unit</th>
                                    <th>Current Stock</th>
                                    <th>Min Stock</th>
                                    <th>Cost/Unit</th>
                                    <th>Stock Value</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {materials.map((m) => (
                                    <tr key={m.id}>
                                        <td style={{ fontWeight: 500 }}>{m.name}</td>
                                        <td>{m.unit}</td>
                                        <td>{m.currentStock}</td>
                                        <td>{m.minStock}</td>
                                        <td>{formatCurrency(m.costPerUnit)}</td>
                                        <td>{formatCurrency(m.currentStock * m.costPerUnit)}</td>
                                        <td>
                                            {m.currentStock <= m.minStock ? (
                                                <span className="badge badge-danger">Low Stock</span>
                                            ) : (
                                                <span className="badge badge-success">OK</span>
                                            )}
                                        </td>
                                        <td>
                                            <div className="actions">
                                                <button className="btn btn-outline btn-sm" onClick={() => { setEditing(m); setShowForm(true); }}>Edit</button>
                                                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(m.id)} disabled={isPending}>Delete</button>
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
