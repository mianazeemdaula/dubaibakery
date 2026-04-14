import { getLedgerEntries, getAllVendorBalances } from "./actions";
import { getVendors } from "../vendors/actions";
import LedgerClient from "./LedgerClient";

export const dynamic = "force-dynamic";

export default async function LedgerPage() {
    const [entries, vendors, balances] = await Promise.all([
        getLedgerEntries(),
        getVendors(),
        getAllVendorBalances(),
    ]);
    return <LedgerClient entries={entries} vendors={vendors} balances={balances} />;
}
