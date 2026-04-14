import { getVendors } from "./actions";
import VendorsClient from "./VendorsClient";

export const dynamic = "force-dynamic";

export default async function VendorsPage() {
    const vendors = await getVendors();
    return <VendorsClient vendors={vendors} />;
}
