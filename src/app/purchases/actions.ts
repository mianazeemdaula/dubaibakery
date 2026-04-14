"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getPurchases() {
    return prisma.purchase.findMany({
        orderBy: { date: "desc" },
        include: {
            vendor: true,
            items: { include: { rawMaterial: true } },
        },
    });
}

export async function createPurchase(data: {
    vendorId: string;
    date: string;
    notes?: string;
    items: { rawMaterialId: string; quantity: number; pricePerUnit: number }[];
}) {
    if (!data.vendorId) throw new Error("Vendor is required");
    if (!data.items.length) throw new Error("At least one item is required");

    const vendorId = parseInt(data.vendorId);
    const total = data.items.reduce((sum, item) => sum + item.quantity * item.pricePerUnit, 0);

    await prisma.$transaction(async (tx) => {
        const purchase = await tx.purchase.create({
            data: {
                vendorId,
                date: new Date(data.date),
                notes: data.notes || null,
                total,
                items: {
                    create: data.items.map((item) => ({
                        rawMaterialId: parseInt(item.rawMaterialId),
                        quantity: item.quantity,
                        pricePerUnit: item.pricePerUnit,
                        total: item.quantity * item.pricePerUnit,
                    })),
                },
            },
        });

        // Update raw material stock
        for (const item of data.items) {
            await tx.rawMaterial.update({
                where: { id: parseInt(item.rawMaterialId) },
                data: { currentStock: { increment: item.quantity } },
            });
        }

        // Create ledger entry (CREDIT = we owe vendor)
        await tx.ledgerEntry.create({
            data: {
                vendorId,
                type: "CREDIT",
                amount: total,
                description: `Purchase #${purchase.id}`,
                referenceType: "PURCHASE",
                referenceId: purchase.id,
                date: new Date(data.date),
            },
        });
    });

    revalidatePath("/purchases");
    revalidatePath("/raw-materials");
    revalidatePath("/ledger");
}

export async function deletePurchase(id: number) {
    const purchase = await prisma.purchase.findUnique({
        where: { id },
        include: { items: true },
    });
    if (!purchase) throw new Error("Purchase not found");

    await prisma.$transaction(async (tx) => {
        for (const item of purchase.items) {
            await tx.rawMaterial.update({
                where: { id: item.rawMaterialId },
                data: { currentStock: { decrement: item.quantity } },
            });
        }
        await tx.ledgerEntry.deleteMany({
            where: { referenceType: "PURCHASE", referenceId: id },
        });
        await tx.purchase.delete({ where: { id } });
    });

    revalidatePath("/purchases");
    revalidatePath("/raw-materials");
    revalidatePath("/ledger");
}
