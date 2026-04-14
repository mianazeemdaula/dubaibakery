import { getProducts } from "./actions";
import { getRawMaterials } from "../raw-materials/actions";
import ProductsClient from "./ProductsClient";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
    const [products, rawMaterials] = await Promise.all([
        getProducts(),
        getRawMaterials(),
    ]);
    return <ProductsClient products={products} rawMaterials={rawMaterials} />;
}
