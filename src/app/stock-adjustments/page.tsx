import { getStockAdjustments } from "./actions";
import { getRawMaterials } from "../raw-materials/actions";
import StockAdjustmentsClient from "./StockAdjustmentsClient";

export const dynamic = "force-dynamic";

export default async function StockAdjustmentsPage() {
    const [adjustments, rawMaterials] = await Promise.all([
        getStockAdjustments(),
        getRawMaterials(),
    ]);
    return <StockAdjustmentsClient adjustments={adjustments} rawMaterials={rawMaterials} />;
}
