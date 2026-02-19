// Inventory Controller - HTTP routing and validation
import { Elysia, t } from "elysia";
import { InventoryService } from "./service";
import { authMiddleware } from "../../middleware/auth";
import { InventoryModel } from "./model";

export const inventory = new Elysia({ prefix: "/inventory" })
  .use(authMiddleware)

  // Register models
  .model("Inventory.createItemBody", InventoryModel.createItemBody)
  .model("Inventory.updateItemBody", InventoryModel.updateItemBody)
  .model("Inventory.stockInOutBody", InventoryModel.stockInOutBody)
  .model("Inventory.adjustStockBody", InventoryModel.adjustStockBody)
  .model("Inventory.recordWasteBody", InventoryModel.recordWasteBody)
  .model("Inventory.createRecipeBody", InventoryModel.createRecipeBody)
  .model("Inventory.updateRecipeBody", InventoryModel.updateRecipeBody)
  .model("Inventory.itemParams", InventoryModel.itemParams)
  .model("Inventory.recipeParams", InventoryModel.recipeParams)
  .model("Inventory.menuItemParams", InventoryModel.menuItemParams)
  .model("Inventory.searchQuery", InventoryModel.searchQuery)
  .model("Inventory.inventoryItem", InventoryModel.inventoryItem)
  .model(
    "Inventory.inventoryItemsResponse",
    InventoryModel.inventoryItemsResponse,
  )
  .model("Inventory.inventoryValue", InventoryModel.inventoryValue)
  .model("Inventory.stockTransaction", InventoryModel.stockTransaction)
  .model(
    "Inventory.stockTransactionsResponse",
    InventoryModel.stockTransactionsResponse,
  )
  .model("Inventory.recipe", InventoryModel.recipe)
  .model("Inventory.recipesResponse", InventoryModel.recipesResponse)
  .model("Inventory.errorResponse", InventoryModel.errorResponse)

  // GET /inventory - Get all inventory items
  .get(
    "/",
    async ({ set }) => {
      try {
        const items = await InventoryService.getAllItems();
        return {
          success: true,
          items,
          count: items.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get inventory items",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get all inventory items",
        tags: ["Inventory"],
      },
    },
  )

  // GET /inventory/low-stock - Get low stock items
  .get(
    "/low-stock",
    async ({ set }) => {
      try {
        const items = await InventoryService.getLowStockItems();
        return {
          success: true,
          items,
          count: items.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get low stock items",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get low stock items",
        tags: ["Inventory"],
      },
    },
  )

  // GET /inventory/value - Get inventory value summary
  .get(
    "/value",
    async ({ set }) => {
      try {
        const value = await InventoryService.getInventoryValue();
        return {
          success: true,
          ...value,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get inventory value",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get inventory value summary",
        tags: ["Inventory"],
      },
    },
  )

  // GET /inventory/search - Search inventory items
  .get(
    "/search",
    async ({ query, set }) => {
      try {
        const items = await InventoryService.searchItems(query.q);
        return {
          success: true,
          items,
          count: items.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to search inventory items",
          message: error.message,
        };
      }
    },
    {
      query: InventoryModel.searchQuery,
      detail: {
        summary: "Search inventory items",
        tags: ["Inventory"],
      },
    },
  )

  // GET /inventory/:id - Get inventory item by ID
  .get(
    "/:id",
    async ({ params, set }) => {
      try {
        const item = await InventoryService.getItemById(params.id);
        if (!item) {
          set.status = 404;
          return { error: "Inventory item not found" };
        }
        return {
          success: true,
          item,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get inventory item",
          message: error.message,
        };
      }
    },
    {
      params: InventoryModel.itemParams,
      detail: {
        summary: "Get inventory item by ID",
        tags: ["Inventory"],
      },
    },
  )

  // POST /inventory - Create new inventory item
  .post(
    "/",
    async ({ body, set }) => {
      try {
        const item = await InventoryService.createItem(body);
        set.status = 201;
        return {
          success: true,
          item,
          message: "Inventory item created successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to create inventory item",
          message: error.message,
        };
      }
    },
    {
      body: InventoryModel.createItemBody,
      detail: {
        summary: "Create new inventory item",
        tags: ["Inventory"],
      },
    },
  )

  // PATCH /inventory/:id - Update inventory item
  .patch(
    "/:id",
    async ({ params, body, set }) => {
      try {
        const item = await InventoryService.updateItem(params.id, body);
        return {
          success: true,
          item,
          message: "Inventory item updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to update inventory item",
          message: error.message,
        };
      }
    },
    {
      params: InventoryModel.itemParams,
      body: InventoryModel.updateItemBody,
      detail: {
        summary: "Update inventory item",
        tags: ["Inventory"],
      },
    },
  )

  // DELETE /inventory/:id - Delete inventory item
  .delete(
    "/:id",
    async ({ params, set }) => {
      try {
        await InventoryService.deleteItem(params.id);
        return {
          success: true,
          message: "Inventory item deleted successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to delete inventory item",
          message: error.message,
        };
      }
    },
    {
      params: InventoryModel.itemParams,
      detail: {
        summary: "Delete inventory item",
        tags: ["Inventory"],
      },
    },
  )

  // POST /inventory/:id/stock-in - Add stock
  .post(
    "/:id/stock-in",
    async ({ params, body, set, employee_id }) => {
      try {
        const transaction = await InventoryService.addStock(
          params.id,
          body.quantity,
          body.unit_cost,
          body.notes,
          employee_id,
        );
        return {
          success: true,
          transaction,
          message: "Stock added successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to add stock",
          message: error.message,
        };
      }
    },
    {
      params: InventoryModel.itemParams,
      body: InventoryModel.stockInOutBody,
      detail: {
        summary: "Add stock (stock in)",
        tags: ["Inventory", "Stock"],
      },
    },
  )

  // POST /inventory/:id/stock-out - Remove stock
  .post(
    "/:id/stock-out",
    async ({ params, body, set, employee_id }) => {
      try {
        const transaction = await InventoryService.removeStock(
          params.id,
          body.quantity,
          body.notes,
          employee_id,
        );
        return {
          success: true,
          transaction,
          message: "Stock removed successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to remove stock",
          message: error.message,
        };
      }
    },
    {
      params: InventoryModel.itemParams,
      body: InventoryModel.stockInOutBody,
      detail: {
        summary: "Remove stock (stock out)",
        tags: ["Inventory", "Stock"],
      },
    },
  )

  // POST /inventory/:id/adjust - Adjust stock
  .post(
    "/:id/adjust",
    async ({ params, body, set, employee_id }) => {
      try {
        const transaction = await InventoryService.adjustStock(
          params.id,
          body.new_quantity,
          body.notes,
          employee_id,
        );
        return {
          success: true,
          transaction,
          message: "Stock adjusted successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to adjust stock",
          message: error.message,
        };
      }
    },
    {
      params: InventoryModel.itemParams,
      body: InventoryModel.adjustStockBody,
      detail: {
        summary: "Adjust stock",
        tags: ["Inventory", "Stock"],
      },
    },
  )

  // POST /inventory/:id/waste - Record waste
  .post(
    "/:id/waste",
    async ({ params, body, set, employee_id }) => {
      try {
        const transaction = await InventoryService.recordWaste(
          params.id,
          body.quantity,
          body.notes,
          employee_id,
        );
        return {
          success: true,
          transaction,
          message: "Waste recorded successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to record waste",
          message: error.message,
        };
      }
    },
    {
      params: InventoryModel.itemParams,
      body: InventoryModel.recordWasteBody,
      detail: {
        summary: "Record waste",
        tags: ["Inventory", "Stock"],
      },
    },
  )

  // GET /inventory/:id/transactions - Get stock transactions
  .get(
    "/:id/transactions",
    async ({ params, query, set }) => {
      try {
        const limit = parseInt(query.limit || "50");
        const transactions = await InventoryService.getTransactions(
          params.id,
          limit,
        );
        return {
          success: true,
          transactions,
          count: transactions.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get transactions",
          message: error.message,
        };
      }
    },
    {
      params: InventoryModel.recipeParams,
      query: t.Object({
        limit: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get stock transactions for an item",
        tags: ["Inventory", "Stock"],
      },
    },
  )

  // GET /inventory/transactions/all - Get all recent transactions
  .get(
    "/transactions/all",
    async ({ query, set }) => {
      try {
        const limit = parseInt(query.limit || "100");
        const transactions = await InventoryService.getAllTransactions(limit);
        return {
          success: true,
          transactions,
          count: transactions.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get all transactions",
          message: error.message,
        };
      }
    },
    {
      query: t.Object({
        limit: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get all recent stock transactions",
        tags: ["Inventory", "Stock"],
      },
    },
  )

  // Recipe Management
  // GET /inventory/recipes/:menu_item_id - Get recipes for menu item
  .get(
    "/recipes/:menu_item_id",
    async ({ params, set }) => {
      try {
        const recipes = await InventoryService.getRecipesByMenuItem(
          params.menu_item_id,
        );
        return {
          success: true,
          recipes,
          count: recipes.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get recipes",
          message: error.message,
        };
      }
    },
    {
      params: InventoryModel.menuItemParams,
      detail: {
        summary: "Get recipes for a menu item",
        tags: ["Inventory", "Recipes"],
      },
    },
  )

  // POST /inventory/recipes - Create recipe
  .post(
    "/recipes",
    async ({ body, set }) => {
      try {
        const recipe = await InventoryService.createRecipe(body);
        set.status = 201;
        return {
          success: true,
          recipe,
          message: "Recipe created successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to create recipe",
          message: error.message,
        };
      }
    },
    {
      body: InventoryModel.createRecipeBody,
      detail: {
        summary: "Create recipe",
        tags: ["Inventory", "Recipes"],
      },
    },
  )

  // PATCH /inventory/recipes/:id - Update recipe
  .patch(
    "/recipes/:id",
    async ({ params, body, set }) => {
      try {
        const recipe = await InventoryService.updateRecipe(params.id, body);
        return {
          success: true,
          recipe,
          message: "Recipe updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to update recipe",
          message: error.message,
        };
      }
    },
    {
      params: InventoryModel.recipeParams,
      body: InventoryModel.updateRecipeBody,
      detail: {
        summary: "Update recipe",
        tags: ["Inventory", "Recipes"],
      },
    },
  )

  // DELETE /inventory/recipes/:id - Delete recipe
  .delete(
    "/recipes/:id",
    async ({ params, set }) => {
      try {
        await InventoryService.deleteRecipe(params.id);
        return {
          success: true,
          message: "Recipe deleted successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to delete recipe",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        summary: "Delete recipe",
        tags: ["Inventory", "Recipes"],
      },
    },
  );
