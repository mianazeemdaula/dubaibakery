"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getLedgerEntries(vendorId?: number) {
    return prisma.ledgerEntry.findMany({
        where: vendorId ? { vendorId } : undefined,
        orderBy: [{ date: "desc" }, { id: "desc" }],
        include: { vendor: true },
    });
}

export async function createLedgerEntry(formData: FormData) {
    const vendorId = parseInt(formData.get("vendorId") as string);
    const type = formData.get("type") as string;
    const amount = parseFloat(formData.get("amount") as string);
    const description = formData.get("description") as string;
    const referenceType = formData.get("referenceType") as string;
    const date = formData.get("date") as string;

    if (!vendorId) throw new Error("Vendor is required");
    if (!amount || amount <= 0) throw new Error("Amount must be positive");
    if (!type) throw new Error("Type is required");

    await prisma.ledgerEntry.create({
        data: {
            vendorId,
            type,
            amount,
            description: description?.trim() || null,
            referenceType: referenceType || "PAYMENT",
            date: date ? new Date(date) : new Date(),
        },
    });
    revalidatePath("/ledger");
}

export async function deleteLedgerEntry(id: number) {
    await prisma.ledgerEntry.delete({ where: { id } });
    revalidatePath("/ledger");
}

export async function getVendorBalance(vendorId: number) {
    const entries = await prisma.ledgerEntry.findMany({
        where: { vendorId },
    });
    const debits = entries.filter((e) => e.type === "DEBIT").reduce((sum, e) => sum + e.amount, 0);
    const credits = entries.filter((e) => e.type === "CREDIT").reduce((sum, e) => sum + e.amount, 0);
    return { debits, credits, balance: debits - credits };
}

export async function getAllVendorBalances() {
    const vendors = await prisma.vendor.findMany({
        include: { ledgerEntries: true },
        orderBy: { name: "asc" },
    });

    return vendors.map((vendor) => {
        const debits = vendor.ledgerEntries.filter((e) => e.type === "DEBIT").reduce((sum, e) => sum + e.amount, 0);
        const credits = vendor.ledgerEntries.filter((e) => e.type === "CREDIT").reduce((sum, e) => sum + e.amount, 0);
        return {
            id: vendor.id,
            name: vendor.name,
            type: vendor.type,
            debits,
            credits,
            balance: debits - credits,
        };
    });
}
