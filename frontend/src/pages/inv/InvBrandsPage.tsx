import CatalogCrud from './CatalogCrud';
export default function InvBrandsPage() {
  return <CatalogCrud endpoint="/api/inv/brands" nameField="brandName" title="Brands" itemNoun="Brand" />;
}
