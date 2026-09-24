/* ===== Accounts portal types (match /api/accounts backend) =================
 *
 * The Accounts section is read-only: the officer sees the company's stock
 * position, filters/searches it, opens a row as a pop-up and exports exactly
 * what is on screen. Nothing here writes stock.
 */

import { CsvColumn, csvDate, csvDateTime } from '../lib/csv';
import { StockTransaction } from './invTypes';

/** Re-exported so the Accounts pages need one import for their types. */
export type { StockTransaction };

/** One row of GET /api/accounts/stock — an item's position in one store. */
export interface AccountsStockRow {
  stockId: number;
  itemId: number;
  itemCode: string | null;
  itemName: string;
  brand: string | null;
  category: string | null;
  productType: string | null;
  modelNo: string | null;
  serial: string | null;
  description: string | null;
  warehouseId: number;
  warehouseName: string;
  quantity: number;
  reorderLevel: number | null;
  /** true when quantity is at or below the reorder level. */
  lowStock: boolean;
  costPrice: number | null;
  sellingPrice: number | null;
  /** quantity x costPrice, computed by the backend. */
  stockValue: number | null;
  supplierName: string | null;
  updatedAt: string | null;
  createdAt: string | null;
}

/**
 * The shared column set for every Accounts stock export, so the CSV the
 * officer downloads always has the same shape.
 */
export const ACCOUNTS_STOCK_CSV: CsvColumn<AccountsStockRow>[] = [
  { header: 'Item Code',     value: r => r.itemCode ?? '' },
  { header: 'Item',          value: r => r.itemName },
  { header: 'Brand',         value: r => r.brand ?? '' },
  { header: 'Category',      value: r => r.category ?? '' },
  { header: 'Product Type',  value: r => r.productType ?? '' },
  { header: 'Model',         value: r => r.modelNo ?? '' },
  { header: 'Serial',        value: r => r.serial ?? '' },
  { header: 'Store',         value: r => r.warehouseName },
  { header: 'Quantity',      value: r => r.quantity },
  { header: 'Reorder Level', value: r => r.reorderLevel ?? '' },
  { header: 'Low Stock',     value: r => (r.lowStock ? 'Yes' : 'No') },
  { header: 'Cost Price',    value: r => r.costPrice ?? '' },
  { header: 'Selling Price', value: r => r.sellingPrice ?? '' },
  { header: 'Stock Value',   value: r => r.stockValue ?? '' },
  { header: 'Supplier',      value: r => r.supplierName ?? '' },
  { header: 'Created',       value: r => csvDate(r.createdAt) },
  { header: 'Last Updated',  value: r => csvDateTime(r.updatedAt) },
];
