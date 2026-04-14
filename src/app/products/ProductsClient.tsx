"use client";

import { useState, useTransition } from "react";
import { createProduct, updateProduct, deleteProduct, saveRecipe } from "./actions";
import { formatCurrency } from "@/lib/utils";

type RecipeItem = {
    id: number;
    rawMaterialId: number;
    quantity: number;
    rawMaterial: { id: number; name: string; unit: string };
};

type Product = {
    id: number;
    name: string;
    unit: string;
    price: number;
    recipeItems: RecipeItem[];
};

type RawMaterial = {
    id: number;
    name: string;
    unit: string;
};

export default function ProductsClient({
    products,
    rawMaterials,
}: {
    products: Product[];
    rawMaterials: RawMaterial[];
}) {
    const [showForm, setShowForm] = useState(false);
    const [showRecipe, setShowRecipe] = useState<Product | null>(null);
    const [editing, setEditing] = useState<Product | null>(null);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState("");
    const [recipeItems, setRecipeItems] = useState<{ rawMaterialId: string; quantity: number }[]>([]);

    const handleSubmit = (formData: FormData) => {
        setError("");
        startTransition(async () => {
            try {
                if (editing) {
                    await updateProduct(editing.id, formData);
                } else {
                    await createProduct(formData);
                }
                setShowForm(false);
                setEditing(null);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const handleDelete = (id: number) => {
        if (!confirm("Delete this product?")) return;
        startTransition(async () => {
            try {
                await deleteProduct(id);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const openRecipe = (product: Product) => {
        setShowRecipe(product);
        setRecipeItems(
            product.recipeItems.map((r) => ({
                rawMaterialId: String(r.rawMaterialId),
                quantity: r.quantity,
            }))
        );
        setError("");
    };

    const handleSaveRecipe = () => {
        if (!showRecipe) return;
        const validItems = recipeItems.filter((r) => r.rawMaterialId && r.quantity > 0);
        startTransition(async () => {
            try {
                await saveRecipe(showRecipe.id, validItems);
                setShowRecipe(null);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Something went wrong");
            }
        });
    };

    const addRecipeItem = () => {
        setRecipeItems([...recipeItems, { rawMaterialId: "", quantity: 0 }]);
    };

    const removeRecipeItem = (index: number) => {
        setRecipeItems(recipeItems.filter((_, i) => i !== index));
    };

    const updateRecipeItem = (index: number, field: string, value: string | number) => {
        const updated = [...recipeItems];
        updated[index] = { ...updated[index], [field]: value };
        setRecipeItems(updated);
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Finished Products</h1>
                <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true); setError(""); }}>
                    + Add Product
                </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">{editing ? "Edit Product" : "Add Product"}</h2>
                        <form action={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Name *</label>
                                <input name="name" className="form-input" required defaultValue={editing?.name || ""} />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Unit *</label>
                                    <select name="unit" className="form-select" defaultValue={editing?.unit || "piece"}>
                                        <option value="piece">Piece</option>
                                        <option value="kg">Kilogram</option>
                                        <option value="box">Box</option>
                                        <option value="dozen">Dozen</option>
                                        <option value="pound">Pound</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Selling Price</label>
                                    <input name="price" type="number" step="0.01" className="form-input" defaultValue={editing?.price || "0"} />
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

            {showRecipe && (
                <div className="modal-overlay" onClick={() => setShowRecipe(null)}>
                    <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-title">Recipe for: {showRecipe.name}</h2>
                        <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
                            Define estimated raw materials needed per unit of this product.
                        </p>
                        {recipeItems.map((item, index) => (
                            <div key={index} className="form-row" style={{ marginBottom: "0.5rem", alignItems: "end" }}>
                                <div className="form-group">
                                    <label className="form-label">Raw Material</label>
                                    <select
                                        className="form-select"
                                        value={item.rawMaterialId}
                                        onChange={(e) => updateRecipeItem(index, "rawMaterialId", e.target.value)}
                                    >
                                        <option value="">Select...</option>
                                        {rawMaterials.map((m) => (
                                            <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Quantity per unit</label>
                                    <input
                                        type="number"
                                        step="0.001"
                                        className="form-input"
                                        value={item.quantity}
                                        onChange={(e) => updateRecipeItem(index, "quantity", parseFloat(e.target.value) || 0)}
                                    />
                                </div>
                                <div className="form-group">
                                    <button type="button" className="btn btn-danger btn-sm" onClick={() => removeRecipeItem(index)}>
                                        Remove
                                    </button>
                                </div>
                            </div>
                        ))}
                        <button type="button" className="btn btn-outline btn-sm" onClick={addRecipeItem} style={{ marginBottom: "1rem" }}>
                            + Add Ingredient
                        </button>
                        <div className="actions">
                            <button className="btn btn-primary" onClick={handleSaveRecipe} disabled={isPending}>
                                {isPending ? "Saving..." : "Save Recipe"}
                            </button>
                            <button className="btn btn-outline" onClick={() => setShowRecipe(null)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            <div className="card">
                {products.length === 0 ? (
                    <div className="empty-state"><p>No products yet.</p></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Unit</th>
                                    <th>Price</th>
                                    <th>Recipe</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((p) => (
                                    <tr key={p.id}>
                                        <td style={{ fontWeight: 500 }}>{p.name}</td>
                                        <td>{p.unit}</td>
                                        <td>{formatCurrency(p.price)}</td>
                                        <td>
                                            {p.recipeItems.length === 0 ? (
                                                <span className="badge badge-warning">No recipe</span>
                                            ) : (
                                                <span className="badge badge-success">{p.recipeItems.length} ingredients</span>
                                            )}
                                        </td>
                                        <td>
                                            <div className="actions">
                                                <button className="btn btn-outline btn-sm" onClick={() => openRecipe(p)}>Recipe</button>
                                                <button className="btn btn-outline btn-sm" onClick={() => { setEditing(p); setShowForm(true); }}>Edit</button>
                                                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)} disabled={isPending}>Delete</button>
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
