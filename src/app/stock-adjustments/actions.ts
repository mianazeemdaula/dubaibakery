"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getStockAdjustments() {
    return prisma.stockAdjustment.findMany({
        orderBy: { date: "desc" },
        include: { rawMaterial: true },
    });
}

export async function createStockAdjustment(formData: FormData) {
    const rawMaterialId = parseInt(formData.get("rawMaterialId") as string);
    const quantity = parseFloat(formData.get("quantity") as string);
    const type = formData.get("type") as string;
    const reason = formData.get("reason") as string;
    const date = formData.get("date") as string;

    if (!rawMaterialId) throw new Error("Raw material is required");
    if (!quantity || quantity <= 0) throw new Error("Quantity must be positive");
    if (!type) throw new Error("Type is required");

    await prisma.$transaction(async (tx) => {
        await tx.stockAdjustment.create({
            data: {
                rawMaterialId,
                quantity,
                type,
                reason: reason?.trim() || null,
                date: date ? new Date(date) : new Date(),
            },
        });

        if (type === "ADD") {
            await tx.rawMaterial.update({
                where: { id: rawMaterialId },
                data: { currentStock: { increment: quantity } },
            });
        } else {
            await tx.rawMaterial.update({
                where: { id: rawMaterialId },
                data: { currentStock: { decrement: quantity } },
            });
        }
    });

    revalidatePath("/stock-adjustments");
    revalidatePath("/raw-materials");
}
