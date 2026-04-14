import { getSales } from "./actions";
import { getVendors } from "../vendors/actions";
import { prisma } from "@/lib/prisma";
import SalesClient from "./SalesClient";

export const dynamic = "force-dynamic";

export default async function SalesPage() {
    const [sales, vendors, products] = await Promise.all([
        getSales(),
        getVendors(),
        prisma.finishedProduct.findMany({ orderBy: { name: "asc" } }),
    ]);
    return <SalesClient sales={sales} vendors={vendors} products={products} />;
}
