"use server";

import { prisma } from "@/lib/prisma";

export async function getPurchaseReport(startDate?: string, endDate?: string) {
    const where: Record<string, unknown> = {};
    if (startDate || endDate) {
        where.date = {};
        if (startDate) (where.date as Record<string, unknown>).gte = new Date(startDate);
        if (endDate) (where.date as Record<string, unknown>).lte = new Date(endDate + "T23:59:59");
    }

    const purchases = await prisma.purchase.findMany({
        where,
        orderBy: { date: "desc" },
        include: {
            vendor: true,
            items: { include: { rawMaterial: true } },
        },
    });

    return purchases;
}

export async function getSaleReport(startDate?: string, endDate?: string) {
    const where: Record<string, unknown> = {};
    if (startDate || endDate) {
        where.date = {};
        if (startDate) (where.date as Record<string, unknown>).gte = new Date(startDate);
        if (endDate) (where.date as Record<string, unknown>).lte = new Date(endDate + "T23:59:59");
    }

    const sales = await prisma.sale.findMany({
        where,
        orderBy: { date: "desc" },
        include: {
            vendor: true,
            items: { include: { finishedProduct: true } },
        },
    });

    return sales;
}

export async function getBalanceReport() {
    const vendors = await prisma.vendor.findMany({
        include: {
            ledgerEntries: true,
            purchases: { select: { total: true } },
            sales: { select: { total: true } },
        },
        orderBy: { name: "asc" },
    });

    return vendors.map((vendor) => {
        const totalPurchases = vendor.purchases.reduce((sum, p) => sum + p.total, 0);
        const totalSales = vendor.sales.reduce((sum, s) => sum + s.total, 0);
        const debits = vendor.ledgerEntries.filter((e) => e.type === "DEBIT").reduce((sum, e) => sum + e.amount, 0);
        const credits = vendor.ledgerEntries.filter((e) => e.type === "CREDIT").reduce((sum, e) => sum + e.amount, 0);
        return {
            name: vendor.name,
            type: vendor.type,
            totalPurchases,
            totalSales,
            debits,
            credits,
            balance: debits - credits,
        };
    });
}
