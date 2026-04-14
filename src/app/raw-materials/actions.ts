"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getRawMaterials() {
    return prisma.rawMaterial.findMany({ orderBy: { name: "asc" } });
}

export async function createRawMaterial(formData: FormData) {
    const name = formData.get("name") as string;
    const unit = formData.get("unit") as string;
    const currentStock = parseFloat(formData.get("currentStock") as string) || 0;
    const minStock = parseFloat(formData.get("minStock") as string) || 0;
    const costPerUnit = parseFloat(formData.get("costPerUnit") as string) || 0;

    if (!name?.trim()) throw new Error("Name is required");
    if (!unit?.trim()) throw new Error("Unit is required");

    await prisma.rawMaterial.create({
        data: { name: name.trim(), unit: unit.trim(), currentStock, minStock, costPerUnit },
    });
    revalidatePath("/raw-materials");
}

export async function updateRawMaterial(id: number, formData: FormData) {
    const name = formData.get("name") as string;
    const unit = formData.get("unit") as string;
    const minStock = parseFloat(formData.get("minStock") as string) || 0;
    const costPerUnit = parseFloat(formData.get("costPerUnit") as string) || 0;

    if (!name?.trim()) throw new Error("Name is required");
    if (!unit?.trim()) throw new Error("Unit is required");

    await prisma.rawMaterial.update({
        where: { id },
        data: { name: name.trim(), unit: unit.trim(), minStock, costPerUnit },
    });
    revalidatePath("/raw-materials");
}

export async function deleteRawMaterial(id: number) {
    await prisma.rawMaterial.delete({ where: { id } });
    revalidatePath("/raw-materials");
}
