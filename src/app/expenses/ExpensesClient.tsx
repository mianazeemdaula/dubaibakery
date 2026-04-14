"use client";

import { useState, useTransition } from "react";
import { createExpense, updateExpense, deleteExpense } from "./actions";
import { formatCurrency, formatDate, toInputDate } from "@/lib/utils";

type Expense = {
    id: number;
    workerName: string;
    category: string;
    amount: number;
    description: string | null;
    date: Date;
};

export default function ExpensesClient({ expenses }: { expenses: Expense[] }) {
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState<Expense | null>(null);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState("");

    const handleSubmit = (formData: FormData) => {
        setError("");
        startTransition(async () => {
            try {
                if (editing) {
                    await updateExpense(editing.id, formData);
                } else {
                    await createExpense(formData);
                }
                setShowForm(false);
                setEditing(null);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm("Delete this expense?")) return;
        startTransition(async () => {
            try {
                await deleteExpense(id);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const categoryTotals = expenses.reduce((acc, e) => {
        acc[e.category] = (acc[e.category] || 0) + e.amount;
        return acc;
    }, {} as Record<string, number>);

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Worker Expenses</h1>
                <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true); setError(""); }}>
                    + Add Expense
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-label">Total Expenses</div>
                    <div className="stat-value text-danger">{formatCurrency(totalExpenses)}</div>
                </div>
                {Object.entries(categoryTotals).map(([cat, total]) => (
                    <div key={cat} className="stat-card">
                        <div className="stat-label">{cat}</div>
                        <div className="stat-value text-warning">{formatCurrency(total)}</div>
                    </div>
                ))}
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">{editing ? "Edit Expense" : "Add Expense"}</h2>
                        <form action={handleSubmit}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Worker Name *</label>
                                    <input name="workerName" className="form-input" required defaultValue={editing?.workerName || ""} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Category</label>
                                    <select name="category" className="form-select" defaultValue={editing?.category || "SALARY"}>
                                        <option value="SALARY">Salary</option>
                                        <option value="BONUS">Bonus</option>
                                        <option value="OVERTIME">Overtime</option>
                                        <option value="TRANSPORT">Transport</option>
                                        <option value="FOOD">Food</option>
                                        <option value="OTHER">Other</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Amount *</label>
                                    <input name="amount" type="number" step="0.01" min="0.01" className="form-input" required defaultValue={editing?.amount || ""} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Date</label>
                                    <input name="date" type="date" className="form-input" defaultValue={editing ? toInputDate(editing.date) : toInputDate(new Date())} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Description</label>
                                <textarea name="description" className="form-textarea" defaultValue={editing?.description || ""} />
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
                {expenses.length === 0 ? (
                    <div className="empty-state"><p>No expenses yet.</p></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr><th>Date</th><th>Worker</th><th>Category</th><th>Amount</th><th>Description</th><th>Actions</th></tr>
                            </thead>
                            <tbody>
                                {expenses.map((e) => (
                                    <tr key={e.id}>
                                        <td>{formatDate(e.date)}</td>
                                        <td style={{ fontWeight: 500 }}>{e.workerName}</td>
                                        <td><span className="badge badge-info">{e.category}</span></td>
                                        <td style={{ fontWeight: 500 }}>{formatCurrency(e.amount)}</td>
                                        <td>{e.description || "-"}</td>
                                        <td>
                                            <div className="actions">
                                                <button className="btn btn-outline btn-sm" onClick={() => { setEditing(e); setShowForm(true); }}>Edit</button>
                                                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(e.id)} disabled={isPending}>Delete</button>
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
