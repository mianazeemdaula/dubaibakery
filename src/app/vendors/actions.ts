"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getVendors() {
    return prisma.vendor.findMany({ orderBy: { name: "asc" } });
}

export async function createVendor(formData: FormData) {
    const name = formData.get("name") as string;
    const phone = formData.get("phone") as string;
    const address = formData.get("address") as string;
    const type = formData.get("type") as string;

    if (!name?.trim()) throw new Error("Name is required");

    await prisma.vendor.create({
        data: { name: name.trim(), phone: phone?.trim() || null, address: address?.trim() || null, type },
    });
    revalidatePath("/vendors");
}

export async function updateVendor(id: number, formData: FormData) {
    const name = formData.get("name") as string;
    const phone = formData.get("phone") as string;
    const address = formData.get("address") as string;
    const type = formData.get("type") as string;

    if (!name?.trim()) throw new Error("Name is required");

    await prisma.vendor.update({
        where: { id },
        data: { name: name.trim(), phone: phone?.trim() || null, address: address?.trim() || null, type },
    });
    revalidatePath("/vendors");
}

export async function deleteVendor(id: number) {
    await prisma.vendor.delete({ where: { id } });
    revalidatePath("/vendors");
}
