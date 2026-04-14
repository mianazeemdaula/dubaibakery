import { getRawMaterials } from "./actions";
import RawMaterialsClient from "./RawMaterialsClient";

export const dynamic = "force-dynamic";

export default async function RawMaterialsPage() {
    const materials = await getRawMaterials();
    return <RawMaterialsClient materials={materials} />;
}
