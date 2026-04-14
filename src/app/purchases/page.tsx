import { getPurchases } from "./actions";
import { getVendors } from "../vendors/actions";
import { getRawMaterials } from "../raw-materials/actions";
import PurchasesClient from "./PurchasesClient";

export const dynamic = "force-dynamic";

export default async function PurchasesPage() {
    const [purchases, vendors, rawMaterials] = await Promise.all([
        getPurchases(),
        getVendors(),
        getRawMaterials(),
    ]);
    return <PurchasesClient purchases={purchases} vendors={vendors} rawMaterials={rawMaterials} />;
}
