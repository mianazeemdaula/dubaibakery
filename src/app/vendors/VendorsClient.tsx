"use client";

import { useState, useTransition } from "react";
import { createVendor, updateVendor, deleteVendor } from "./actions";
import { formatDate } from "@/lib/utils";

type Vendor = {
    id: number;
    name: string;
    phone: string | null;
    address: string | null;
    type: string;
    createdAt: Date;
};

export default function VendorsClient({ vendors }: { vendors: Vendor[] }) {
    const [showForm, setShowForm] = useState(false);
    const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState("");

    const handleSubmit = (formData: FormData) => {
        setError("");
        startTransition(async () => {
            try {
                if (editingVendor) {
                    await updateVendor(editingVendor.id, formData);
                } else {
                    await createVendor(formData);
                }
                setShowForm(false);
                setEditingVendor(null);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm("Are you sure you want to delete this vendor?")) return;
        startTransition(async () => {
            try {
                await deleteVendor(id);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const openEdit = (vendor: Vendor) => {
        setEditingVendor(vendor);
        setShowForm(true);
        setError("");
    };

    const openCreate = () => {
        setEditingVendor(null);
        setShowForm(true);
        setError("");
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Vendors</h1>
                <button className="btn btn-primary" onClick={openCreate}>
                    + Add Vendor
                </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">
                            {editingVendor ? "Edit Vendor" : "Add Vendor"}
                        </h2>
                        <form action={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Name *</label>
                                <input
                                    name="name"
                                    className="form-input"
                                    defaultValue={editingVendor?.name || ""}
                                    required
                                />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Phone</label>
                                    <input
                                        name="phone"
                                        className="form-input"
                                        defaultValue={editingVendor?.phone || ""}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Type</label>
                                    <select
                                        name="type"
                                        className="form-select"
                                        defaultValue={editingVendor?.type || "BOTH"}
                                    >
                                        <option value="SUPPLIER">Supplier (buy from)</option>
                                        <option value="CUSTOMER">Customer (sell to)</option>
                                        <option value="BOTH">Both</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Address</label>
                                <textarea
                                    name="address"
                                    className="form-textarea"
                                    defaultValue={editingVendor?.address || ""}
                                />
                            </div>
                            <div className="actions">
                                <button type="submit" className="btn btn-primary" disabled={isPending}>
                                    {isPending ? "Saving..." : editingVendor ? "Update" : "Create"}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-outline"
                                    onClick={() => setShowForm(false)}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="card">
                {vendors.length === 0 ? (
                    <div className="empty-state">
                        <p>No vendors yet. Add your first vendor to get started!</p>
                    </div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Phone</th>
                                    <th>Type</th>
                                    <th>Address</th>
                                    <th>Created</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {vendors.map((vendor) => (
                                    <tr key={vendor.id}>
                                        <td style={{ fontWeight: 500 }}>{vendor.name}</td>
                                        <td>{vendor.phone || "-"}</td>
                                        <td>
                                            <span
                                                className={`badge ${vendor.type === "SUPPLIER"
                                                    ? "badge-info"
                                                    : vendor.type === "CUSTOMER"
                                                        ? "badge-success"
                                                        : "badge-warning"
                                                    }`}
                                            >
                                                {vendor.type}
                                            </span>
                                        </td>
                                        <td>{vendor.address || "-"}</td>
                                        <td>{formatDate(vendor.createdAt)}</td>
                                        <td>
                                            <div className="actions">
                                                <button
                                                    className="btn btn-outline btn-sm"
                                                    onClick={() => openEdit(vendor)}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    className="btn btn-danger btn-sm"
                                                    onClick={() => handleDelete(vendor.id)}
                                                    disabled={isPending}
                                                >
                                                    Delete
                                                </button>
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
