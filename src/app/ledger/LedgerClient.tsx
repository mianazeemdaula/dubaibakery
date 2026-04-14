"use client";

import { useState, useTransition } from "react";
import { createLedgerEntry, deleteLedgerEntry } from "./actions";
import { formatCurrency, formatDate, toInputDate } from "@/lib/utils";

type Vendor = { id: number; name: string };
type LedgerEntry = {
    id: number;
    vendorId: number;
    type: string;
    amount: number;
    description: string | null;
    referenceType: string | null;
    referenceId: number | null;
    date: Date;
    vendor: Vendor;
};

type VendorBalance = {
    id: number;
    name: string;
    type: string;
    debits: number;
    credits: number;
    balance: number;
};

export default function LedgerClient({
    entries,
    vendors,
    balances,
}: {
    entries: LedgerEntry[];
    vendors: Vendor[];
    balances: VendorBalance[];
}) {
    const [showForm, setShowForm] = useState(false);
    const [filterVendor, setFilterVendor] = useState("");
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState("");

    const filteredEntries = filterVendor
        ? entries.filter((e) => String(e.vendorId) === filterVendor)
        : entries;

    const handleSubmit = (formData: FormData) => {
        setError("");
        startTransition(async () => {
            try {
                await createLedgerEntry(formData);
                setShowForm(false);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm("Delete this ledger entry?")) return;
        startTransition(async () => {
            try {
                await deleteLedgerEntry(id);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    // Calculate running balance for filtered entries (sorted by date, then id)
    const sortedEntries = [...filteredEntries].sort(
        (a, b) => {
            const d = new Date(a.date).getTime() - new Date(b.date).getTime();
            return d !== 0 ? d : a.id - b.id;
        }
    );
    let runningBalance = 0;
    const entriesWithBalance = sortedEntries.map((entry) => {
        if (entry.type === "DEBIT") runningBalance += entry.amount;
        else runningBalance -= entry.amount;
        return { ...entry, runningBalance };
    });
    entriesWithBalance.reverse();

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Ledger</h1>
                <button className="btn btn-primary" onClick={() => { setShowForm(true); setError(""); }}>
                    + Add Entry (Payment/Receipt)
                </button>
            </div>

            {/* Vendor Balances Summary */}
            <div className="card" style={{ marginBottom: "1.5rem" }}>
                <h2 className="card-title" style={{ marginBottom: "1rem" }}>Vendor Balances</h2>
                {balances.length === 0 ? (
                    <p style={{ color: "var(--text-muted)" }}>No ledger entries yet.</p>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr><th>Vendor</th><th>Type</th><th>Total Debit</th><th>Total Credit</th><th>Balance</th></tr>
                            </thead>
                            <tbody>
                                {balances.filter((b) => b.debits > 0 || b.credits > 0).map((b) => (
                                    <tr key={b.id}>
                                        <td style={{ fontWeight: 500 }}>{b.name}</td>
                                        <td><span className="badge badge-info">{b.type}</span></td>
                                        <td>{formatCurrency(b.debits)}</td>
                                        <td>{formatCurrency(b.credits)}</td>
                                        <td>
                                            <span style={{ fontWeight: 700, color: b.balance >= 0 ? "var(--success)" : "var(--danger)" }}>
                                                {formatCurrency(Math.abs(b.balance))}
                                                {b.balance > 0 ? " (Receivable)" : b.balance < 0 ? " (Payable)" : ""}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">Add Ledger Entry</h2>
                        <form action={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Vendor *</label>
                                <select name="vendorId" className="form-select" required>
                                    <option value="">Select vendor...</option>
                                    {vendors.map((v) => (
                                        <option key={v.id} value={v.id}>{v.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Type *</label>
                                    <select name="type" className="form-select" required>
                                        <option value="DEBIT">Debit (Payment Received / They Owe Us)</option>
                                        <option value="CREDIT">Credit (Payment Made / We Owe Them)</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Reference Type</label>
                                    <select name="referenceType" className="form-select">
                                        <option value="PAYMENT">Payment</option>
                                        <option value="RECEIPT">Receipt</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Amount *</label>
                                    <input name="amount" type="number" step="0.01" min="0.01" className="form-input" required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Date</label>
                                    <input name="date" type="date" className="form-input" defaultValue={toInputDate(new Date())} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Description</label>
                                <textarea name="description" className="form-textarea" />
                            </div>
                            <div className="actions">
                                <button type="submit" className="btn btn-primary" disabled={isPending}>
                                    {isPending ? "Saving..." : "Save Entry"}
                                </button>
                                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Ledger Entries */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">Ledger Entries</h2>
                    <div>
                        <select
                            className="form-select"
                            value={filterVendor}
                            onChange={(e) => setFilterVendor(e.target.value)}
                            style={{ width: "200px" }}
                        >
                            <option value="">All Vendors</option>
                            {vendors.map((v) => (
                                <option key={v.id} value={v.id}>{v.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
                {entriesWithBalance.length === 0 ? (
                    <div className="empty-state"><p>No ledger entries found.</p></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr><th>Date</th><th>Vendor</th><th>Ref</th><th>Description</th><th>Debit</th><th>Credit</th><th>Balance</th><th>Actions</th></tr>
                            </thead>
                            <tbody>
                                {entriesWithBalance.map((entry) => (
                                    <tr key={entry.id}>
                                        <td>{formatDate(entry.date)}</td>
                                        <td style={{ fontWeight: 500 }}>{entry.vendor.name}</td>
                                        <td><span className="badge badge-info">{entry.referenceType || "-"}</span></td>
                                        <td>{entry.description || "-"}</td>
                                        <td style={{ color: "var(--success)" }}>
                                            {entry.type === "DEBIT" ? formatCurrency(entry.amount) : "-"}
                                        </td>
                                        <td style={{ color: "var(--danger)" }}>
                                            {entry.type === "CREDIT" ? formatCurrency(entry.amount) : "-"}
                                        </td>
                                        <td style={{ fontWeight: 500 }}>
                                            {formatCurrency(Math.abs(entry.runningBalance))}
                                            {entry.runningBalance > 0 ? " DR" : entry.runningBalance < 0 ? " CR" : ""}
                                        </td>
                                        <td>
                                            {!entry.referenceId && (
                                                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(entry.id)} disabled={isPending}>
                                                    Delete
                                                </button>
                                            )}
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
