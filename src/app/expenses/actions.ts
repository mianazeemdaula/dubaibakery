"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getExpenses() {
    return prisma.expense.findMany({ orderBy: { date: "desc" } });
}

export async function createExpense(formData: FormData) {
    const workerName = formData.get("workerName") as string;
    const category = formData.get("category") as string;
    const amount = parseFloat(formData.get("amount") as string);
    const description = formData.get("description") as string;
    const date = formData.get("date") as string;

    if (!workerName?.trim()) throw new Error("Worker name is required");
    if (!amount || amount <= 0) throw new Error("Amount must be positive");

    await prisma.expense.create({
        data: {
            workerName: workerName.trim(),
            category: category || "OTHER",
            amount,
            description: description?.trim() || null,
            date: date ? new Date(date) : new Date(),
        },
    });
    revalidatePath("/expenses");
}

export async function updateExpense(id: number, formData: FormData) {
    const workerName = formData.get("workerName") as string;
    const category = formData.get("category") as string;
    const amount = parseFloat(formData.get("amount") as string);
    const description = formData.get("description") as string;
    const date = formData.get("date") as string;

    if (!workerName?.trim()) throw new Error("Worker name is required");
    if (!amount || amount <= 0) throw new Error("Amount must be positive");

    await prisma.expense.update({
        where: { id },
        data: {
            workerName: workerName.trim(),
            category: category || "OTHER",
            amount,
            description: description?.trim() || null,
            date: date ? new Date(date) : new Date(),
        },
    });
    revalidatePath("/expenses");
}

export async function deleteExpense(id: number) {
    await prisma.expense.delete({ where: { id } });
    revalidatePath("/expenses");
}
