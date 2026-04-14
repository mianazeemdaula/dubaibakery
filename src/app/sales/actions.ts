"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getSales() {
    return prisma.sale.findMany({
        orderBy: { date: "desc" },
        include: {
            vendor: true,
            items: { include: { finishedProduct: true } },
        },
    });
}

export async function createSale(data: {
    vendorId: string;
    date: string;
    notes?: string;
    items: { finishedProductId: string; quantity: number; pricePerUnit: number }[];
}) {
    if (!data.vendorId) throw new Error("Vendor is required");
    if (!data.items.length) throw new Error("At least one item is required");

    const vendorId = parseInt(data.vendorId);
    const total = data.items.reduce((sum, item) => sum + item.quantity * item.pricePerUnit, 0);

    await prisma.$transaction(async (tx) => {
        // Deduct estimated raw materials based on recipe
        for (const saleItem of data.items) {
            const product = await tx.finishedProduct.findUnique({
                where: { id: parseInt(saleItem.finishedProductId) },
                include: { recipeItems: true },
            });
            if (product) {
                for (const recipe of product.recipeItems) {
                    const deduction = recipe.quantity * saleItem.quantity;
                    await tx.rawMaterial.update({
                        where: { id: recipe.rawMaterialId },
                        data: { currentStock: { decrement: deduction } },
                    });
                }
            }
        }

        const sale = await tx.sale.create({
            data: {
                vendorId,
                date: new Date(data.date),
                notes: data.notes || null,
                total,
                items: {
                    create: data.items.map((item) => ({
                        finishedProductId: parseInt(item.finishedProductId),
                        quantity: item.quantity,
                        pricePerUnit: item.pricePerUnit,
                        total: item.quantity * item.pricePerUnit,
                    })),
                },
            },
        });

        // Create ledger entry (DEBIT = vendor owes us)
        await tx.ledgerEntry.create({
            data: {
                vendorId,
                type: "DEBIT",
                amount: total,
                description: `Sale #${sale.id}`,
                referenceType: "SALE",
                referenceId: sale.id,
                date: new Date(data.date),
            },
        });
    });

    revalidatePath("/sales");
    revalidatePath("/raw-materials");
    revalidatePath("/ledger");
}

export async function deleteSale(id: number) {
    const sale = await prisma.sale.findUnique({
        where: { id },
        include: {
            items: {
                include: {
                    finishedProduct: { include: { recipeItems: true } },
                },
            },
        },
    });
    if (!sale) throw new Error("Sale not found");

    await prisma.$transaction(async (tx) => {
        // Restore raw materials
        for (const saleItem of sale.items) {
            for (const recipe of saleItem.finishedProduct.recipeItems) {
                const restoration = recipe.quantity * saleItem.quantity;
                await tx.rawMaterial.update({
                    where: { id: recipe.rawMaterialId },
                    data: { currentStock: { increment: restoration } },
                });
            }
        }
        await tx.ledgerEntry.deleteMany({
            where: { referenceType: "SALE", referenceId: id },
        });
        await tx.sale.delete({ where: { id } });
    });

    revalidatePath("/sales");
    revalidatePath("/raw-materials");
    revalidatePath("/ledger");
}

export async function getVendorBalanceForSale(vendorId: number) {
    const entries = await prisma.ledgerEntry.findMany({
        where: { vendorId },
    });
    const debits = entries.filter((e) => e.type === "DEBIT").reduce((sum, e) => sum + e.amount, 0);
    const credits = entries.filter((e) => e.type === "CREDIT").reduce((sum, e) => sum + e.amount, 0);
    return { debits, credits, balance: debits - credits };
}
