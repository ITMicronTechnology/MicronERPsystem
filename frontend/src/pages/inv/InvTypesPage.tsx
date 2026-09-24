import CatalogCrud from './CatalogCrud';
export default function InvTypesPage() {
  return <CatalogCrud endpoint="/api/inv/types" nameField="typeName" title="Product types" itemNoun="Product type" />;
}
