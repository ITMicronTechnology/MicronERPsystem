import CatalogCrud from './CatalogCrud';
export default function InvCategoriesPage() {
  return <CatalogCrud endpoint="/api/inv/categories" nameField="categoryName" title="Categories" itemNoun="Category" />;
}
