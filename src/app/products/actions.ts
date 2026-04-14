"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getProducts() {
    return prisma.finishedProduct.findMany({
        orderBy: { name: "asc" },
        include: {
            recipeItems: {
                include: { rawMaterial: true },
            },
        },
    });
}

export async function createProduct(formData: FormData) {
    const name = formData.get("name") as string;
    const unit = formData.get("unit") as string;
    const price = parseFloat(formData.get("price") as string) || 0;

    if (!name?.trim()) throw new Error("Name is required");
    if (!unit?.trim()) throw new Error("Unit is required");

    await prisma.finishedProduct.create({
        data: { name: name.trim(), unit: unit.trim(), price },
    });
    revalidatePath("/products");
}

export async function updateProduct(id: number, formData: FormData) {
    const name = formData.get("name") as string;
    const unit = formData.get("unit") as string;
    const price = parseFloat(formData.get("price") as string) || 0;

    if (!name?.trim()) throw new Error("Name is required");
    if (!unit?.trim()) throw new Error("Unit is required");

    await prisma.finishedProduct.update({
        where: { id },
        data: { name: name.trim(), unit: unit.trim(), price },
    });
    revalidatePath("/products");
}

export async function deleteProduct(id: number) {
    await prisma.finishedProduct.delete({ where: { id } });
    revalidatePath("/products");
}

export async function saveRecipe(productId: number, items: { rawMaterialId: string; quantity: number }[]) {
    await prisma.$transaction(async (tx) => {
        await tx.recipeItem.deleteMany({ where: { finishedProductId: productId } });
        if (items.length > 0) {
            await tx.recipeItem.createMany({
                data: items.map((item) => ({
                    finishedProductId: productId,
                    rawMaterialId: parseInt(item.rawMaterialId),
                    quantity: item.quantity,
                })),
            });
        }
    });
    revalidatePath("/products");
}
