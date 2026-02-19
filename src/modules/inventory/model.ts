// Inventory Model - Simplified validation schemas to avoid type recursion
import { t } from "elysia";

// Define basic object types once
const InventoryItem = t.Object({
  id: t.String(),
  name: t.String(),
  description: t.Nullable(t.String()),
  unit: t.String(),
  current_stock: t.Number(),
  minimum_stock: t.Number(),
  maximum_stock: t.Nullable(t.Number()),
  unit_cost: t.Nullable(t.Number()),
  supplier_name: t.Nullable(t.String()),
  supplier_contact: t.Nullable(t.String()),
  notes: t.Nullable(t.String()),
  created_at: t.String(),
  updated_at: t.String(),
});

const StockTransaction = t.Object({
  id: t.String(),
  inventory_item_id: t.String(),
  transaction_type: t.Union([
    t.Literal("stock_in"),
    t.Literal("stock_out"),
    t.Literal("adjustment"),
    t.Literal("waste"),
  ]),
  quantity: t.Number(),
  previous_quantity: t.Number(),
  new_quantity: t.Number(),
  unit_cost: t.Nullable(t.Number()),
  notes: t.Nullable(t.String()),
  employee_id: t.String(),
  employee_name: t.Nullable(t.String()),
  created_at: t.String(),
});

const Recipe = t.Object({
  id: t.String(),
  menu_item_id: t.String(),
  inventory_item_id: t.String(),
  quantity_used: t.Number(),
  notes: t.Nullable(t.String()),
  inventory_item_name: t.String(),
  created_at: t.String(),
  updated_at: t.String(),
});

export const InventoryModel = {
  // Request models
  createItemBody: t.Object({
    name: t.String({ minLength: 2 }),
    description: t.Optional(t.String()),
    unit: t.String(),
    current_stock: t.Number({ minimum: 0 }),
    minimum_stock: t.Number({ minimum: 0 }),
    maximum_stock: t.Optional(t.Number({ minimum: 0 })),
    unit_cost: t.Optional(t.Number({ minimum: 0 })),
    supplier_name: t.Optional(t.String()),
    supplier_contact: t.Optional(t.String()),
    notes: t.Optional(t.String()),
  }),

  updateItemBody: t.Object({
    name: t.Optional(t.String({ minLength: 2 })),
    description: t.Optional(t.String()),
    unit: t.Optional(t.String()),
    minimum_stock: t.Optional(t.Number({ minimum: 0 })),
    maximum_stock: t.Optional(t.Number({ minimum: 0 })),
    unit_cost: t.Optional(t.Number({ minimum: 0 })),
    supplier_name: t.Optional(t.String()),
    supplier_contact: t.Optional(t.String()),
    notes: t.Optional(t.String()),
  }),

  stockInOutBody: t.Object({
    quantity: t.Number({ minimum: 0 }),
    unit_cost: t.Optional(t.Number({ minimum: 0 })),
    notes: t.Optional(t.String()),
  }),

  adjustStockBody: t.Object({
    new_quantity: t.Number({ minimum: 0 }),
    notes: t.Optional(t.String()),
  }),

  recordWasteBody: t.Object({
    quantity: t.Number({ minimum: 0 }),
    notes: t.Optional(t.String()),
  }),

  createRecipeBody: t.Object({
    menu_item_id: t.String(),
    inventory_item_id: t.String(),
    quantity_used: t.Number({ minimum: 0 }),
    notes: t.Optional(t.String()),
  }),

  updateRecipeBody: t.Object({
    quantity_used: t.Optional(t.Number({ minimum: 0 })),
    notes: t.Optional(t.String()),
  }),

  itemParams: t.Object({
    id: t.String(),
  }),

  recipeParams: t.Object({
    id: t.String(),
  }),

  menuItemParams: t.Object({
    menu_item_id: t.String(),
  }),

  searchQuery: t.Object({
    q: t.String({ minLength: 1 }),
  }),

  // Response models - using predefined objects
  inventoryItem: InventoryItem,

  inventoryItemsResponse: t.Object({
    success: t.Boolean(),
    items: t.Array(InventoryItem),
    count: t.Number(),
  }),

  inventoryValue: t.Object({
    success: t.Boolean(),
    total_items: t.Number(),
    total_value: t.Number(),
    low_stock_items: t.Number(),
  }),

  stockTransaction: StockTransaction,

  stockTransactionsResponse: t.Object({
    success: t.Boolean(),
    transactions: t.Array(StockTransaction),
    count: t.Number(),
  }),

  recipe: Recipe,

  recipesResponse: t.Object({
    success: t.Boolean(),
    recipes: t.Array(Recipe),
    count: t.Number(),
  }),

  // Error response model
  errorResponse: t.Object({
    error: t.String(),
    message: t.String(),
  }),
};

// Export TypeScript types from the models for use in services
export type CreateItemBody = typeof InventoryModel.createItemBody.static;
export type UpdateItemBody = typeof InventoryModel.updateItemBody.static;
export type StockInOutBody = typeof InventoryModel.stockInOutBody.static;
export type AdjustStockBody = typeof InventoryModel.adjustStockBody.static;
export type RecordWasteBody = typeof InventoryModel.recordWasteBody.static;
export type CreateRecipeBody = typeof InventoryModel.createRecipeBody.static;
export type UpdateRecipeBody = typeof InventoryModel.updateRecipeBody.static;
export type ItemParams = typeof InventoryModel.itemParams.static;
export type RecipeParams = typeof InventoryModel.recipeParams.static;
export type MenuItemParams = typeof InventoryModel.menuItemParams.static;
export type SearchQuery = typeof InventoryModel.searchQuery.static;
export type InventoryItem = typeof InventoryModel.inventoryItem.static;
export type InventoryItemsResponse =
  typeof InventoryModel.inventoryItemsResponse.static;
export type InventoryValue = typeof InventoryModel.inventoryValue.static;
export type StockTransaction = typeof InventoryModel.stockTransaction.static;
export type StockTransactionsResponse =
  typeof InventoryModel.stockTransactionsResponse.static;
export type Recipe = typeof InventoryModel.recipe.static;
export type RecipesResponse = typeof InventoryModel.recipesResponse.static;
