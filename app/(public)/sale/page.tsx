import EmptyState from "@/components/ui/shared/EmptyState";
import { EMPTY_STATE } from "@/constants/empty-state";
import Catalog from "../components/Catalog/Catalog";
import FlashSaleTimer from "../components/Catalog/FlashSaleTimer";
import { getSaleProducts } from "@/lib/api/products";
import { cmsMetadata } from "@/lib/cms-metadata";

export const generateMetadata = () => cmsMetadata("/sale");

export default async function SalePage() {
  const products = await getSaleProducts();
  const saleName = products[0]?.sale?.name;

  return (
    <Catalog
      title={saleName || "Sale"}
      description={products.length > 0 ? <>Flash sale prices, while the sale is running.<FlashSaleTimer endsAt={products[0]?.sale?.endsAt} /></> : undefined}
      products={products}
      basePath="/sale"
      controls={false}
      empty={<EmptyState {...EMPTY_STATE.SALE} actionLabel="Shop the catalog" actionHref="/shop" />}
    />
  );
}
