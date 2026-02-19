// Inventory Service - Business logic for inventory operations
import prisma from "../../lib/prisma";
import { Prisma, stock_transaction_type, inventory_unit } from "@prisma/client";

export class InventoryService {
  /**
   * Get all inventory items
   */
  static async getAllItems() {
    try {
      const items = await prisma.inventory_items.findMany({
        where: { is_active: true },
        orderBy: { name: 'asc' }
      });
      return items;
    } catch (error) {
      console.error("Get all inventory items error:", error);
      throw error;
    }
  }

  /**
   * Get inventory item by ID
   */
  static async getItemById(id: string) {
    try {
      const item = await prisma.inventory_items.findUnique({
        where: { id }
      });
      return item;
    } catch (error) {
      console.error("Get inventory item by ID error:", error);
      throw error;
    }
  }

  /**
   * Get low stock items
   */
  static async getLowStockItems() {
    try {
      // Use raw query for efficient comparison of two columns
      const items = await prisma.$queryRaw`
        SELECT * FROM inventory_items
        WHERE is_active = true
          AND current_stock <= minimum_stock
        ORDER BY current_stock ASC
      `;
      return items as any[];
    } catch (error) {
      console.error("Get low stock items error:", error);
      throw error;
    }
  }

  /**
   * Create new inventory item
   */
  static async createItem(data: {
    name: string;
    description?: string;
    unit: string;
    current_stock: number;
    minimum_stock: number;
    maximum_stock?: number;
    unit_cost?: number;
    supplier_name?: string;
    supplier_contact?: string;
    notes?: string;
  }) {
    try {
      const item = await prisma.inventory_items.create({
        data: {
          name: data.name,
          description: data.description,
          unit: data.unit as inventory_unit,
          current_stock: data.current_stock,
          minimum_stock: data.minimum_stock,
          maximum_stock: data.maximum_stock,
          unit_cost: data.unit_cost,
          supplier_name: data.supplier_name,
          supplier_contact: data.supplier_contact,
          notes: data.notes,
          is_active: true
        }
      });
      return item;
    } catch (error) {
      console.error("Create inventory item error:", error);
      throw error;
    }
  }

  /**
   * Update inventory item
   */
  static async updateItem(
    id: string,
    data: Partial<{
      name: string;
      description: string;
      unit: string;
      minimum_stock: number;
      maximum_stock: number;
      unit_cost: number;
      supplier_name: string;
      supplier_contact: string;
      notes: string;
    }>,
  ) {
    try {
      const item = await prisma.inventory_items.update({
        where: { id },
        data: {
          ...data,
          unit: data.unit ? (data.unit as inventory_unit) : undefined,
          updated_at: new Date()
        }
      });
      return item;
    } catch (error) {
      console.error("Update inventory item error:", error);
      throw error;
    }
  }

  /**
   * Delete inventory item (soft delete)
   */
  static async deleteItem(id: string) {
    try {
      await prisma.inventory_items.update({
        where: { id },
        data: { is_active: false }
      });
    } catch (error) {
      console.error("Delete inventory item error:", error);
      throw error;
    }
  }

  /**
   * Helper to record stock transaction and update stock
   */
  private static async handleStockTransaction(
    itemId: string,
    type: stock_transaction_type,
    quantityChange: number,
    unitCost: number | null | undefined,
    referenceId: string | null,
    referenceType: string | null,
    notes: string | null,
    employeeId: string | null
  ) {
    return await prisma.$transaction(async (tx) => {
      // Get current stock
      const item = await tx.inventory_items.findUnique({
        where: { id: itemId }
      });

      if (!item) throw new Error("Item not found");

      const previousStock = Number(item.current_stock);
      const newStock = previousStock + quantityChange;

      // Create transaction record
      const transaction = await tx.stock_transactions.create({
        data: {
          inventory_item_id: itemId,
          transaction_type: type,
          quantity: quantityChange,
          previous_stock: previousStock,
          new_stock: newStock,
          unit_cost: unitCost,
          total_cost: unitCost ? unitCost * Math.abs(quantityChange) : null,
          reference_id: referenceId,
          reference_type: referenceType,
          notes: notes,
          created_by: employeeId
        }
      });

      // Update item stock
      await tx.inventory_items.update({
        where: { id: itemId },
        data: { current_stock: newStock }
      });

      return transaction;
    });
  }

  /**
   * Add stock (stock in)
   */
  static async addStock(
    itemId: string,
    quantity: number,
    unitCost?: number,
    notes?: string,
    employeeId?: string,
  ) {
    try {
      return await this.handleStockTransaction(
        itemId,
        stock_transaction_type.stock_in,
        quantity,
        unitCost,
        null,
        null,
        notes || null,
        employeeId || null
      );
    } catch (error) {
      console.error("Add stock error:", error);
      throw error;
    }
  }

  /**
   * Remove stock (stock out)
   */
  static async removeStock(
    itemId: string,
    quantity: number,
    notes?: string,
    employeeId?: string,
  ) {
    try {
      return await this.handleStockTransaction(
        itemId,
        stock_transaction_type.stock_out,
        -quantity,
        null,
        null,
        null,
        notes || null,
        employeeId || null
      );
    } catch (error) {
      console.error("Remove stock error:", error);
      throw error;
    }
  }

  /**
   * Adjust stock
   */
  static async adjustStock(
    itemId: string,
    newQuantity: number,
    notes?: string,
    employeeId?: string,
  ) {
    try {
      const item = await prisma.inventory_items.findUnique({ where: { id: itemId } });
      if (!item) throw new Error("Item not found");

      const difference = newQuantity - Number(item.current_stock);

      return await this.handleStockTransaction(
        itemId,
        stock_transaction_type.adjustment,
        difference,
        null,
        null,
        null,
        notes || null,
        employeeId || null
      );
    } catch (error) {
      console.error("Adjust stock error:", error);
      throw error;
    }
  }

  /**
   * Record waste
   */
  static async recordWaste(
    itemId: string,
    quantity: number,
    notes?: string,
    employeeId?: string,
  ) {
    try {
      return await this.handleStockTransaction(
        itemId,
        stock_transaction_type.waste,
        -quantity,
        null,
        null,
        null,
        notes || null,
        employeeId || null
      );
    } catch (error) {
      console.error("Record waste error:", error);
      throw error;
    }
  }

  /**
   * Get stock transactions for an item
   */
  static async getTransactions(
    itemId: string,
    limit: number = 50,
  ) {
    try {
      const transactions = await prisma.stock_transactions.findMany({
        where: { inventory_item_id: itemId },
        include: {
          employees: { select: { name: true } }
        },
        orderBy: { created_at: 'desc' },
        take: limit
      });

      return transactions.map(t => ({
        ...t,
        employee_name: t.employees?.name
      }));
    } catch (error) {
      console.error("Get transactions error:", error);
      throw error;
    }
  }

  /**
   * Get all recent transactions
   */
  static async getAllTransactions(limit: number = 100) {
    try {
      const transactions = await prisma.stock_transactions.findMany({
        include: {
          inventory_items: { select: { name: true } },
          employees: { select: { name: true } }
        },
        orderBy: { created_at: 'desc' },
        take: limit
      });

      return transactions.map(t => ({
        ...t,
        item_name: t.inventory_items.name,
        employee_name: t.employees?.name
      }));
    } catch (error) {
      console.error("Get all transactions error:", error);
      throw error;
    }
  }

  /**
   * Get recipes for a menu item
   */
  static async getRecipesByMenuItem(menuItemId: string) {
    try {
      const recipes = await prisma.recipes.findMany({
        where: { menu_item_id: menuItemId },
        include: {
          inventory_items: { select: { name: true, unit: true } }
        }
      });

      return recipes.map(r => ({
        ...r,
        inventory_item_name: r.inventory_items.name,
        inventory_item_unit: r.inventory_items.unit
      }));
    } catch (error) {
      console.error("Get recipes by menu item error:", error);
      throw error;
    }
  }

  /**
   * Create recipe
   */
  static async createRecipe(data: {
    menu_item_id: string;
    inventory_item_id: string;
    quantity_used: number;
    notes?: string;
  }) {
    try {
      const recipe = await prisma.recipes.create({
        data: {
          menu_item_id: data.menu_item_id,
          inventory_item_id: data.inventory_item_id,
          quantity_used: data.quantity_used,
          notes: data.notes
        }
      });
      return recipe;
    } catch (error) {
      console.error("Create recipe error:", error);
      throw error;
    }
  }

  /**
   * Update recipe
   */
  static async updateRecipe(
    id: string,
    data: { quantity_used?: number; notes?: string },
  ) {
    try {
      const recipe = await prisma.recipes.update({
        where: { id },
        data: {
          ...data,
          updated_at: new Date()
        }
      });
      return recipe;
    } catch (error) {
      console.error("Update recipe error:", error);
      throw error;
    }
  }

  /**
   * Delete recipe
   */
  static async deleteRecipe(id: string) {
    try {
      await prisma.recipes.delete({
        where: { id }
      });
    } catch (error) {
      console.error("Delete recipe error:", error);
      throw error;
    }
  }

  /**
   * Deduct stock based on order items (called after payment)
   */
  static async deductStockForOrder(
    orderId: string,
    orderItems: Array<{
      menu_item_id: string;
      quantity: number;
    }>,
    employeeId?: string,
  ) {
    try {
      // We can iterate and process each item
      for (const item of orderItems) {
        const recipes = await this.getRecipesByMenuItem(item.menu_item_id);

        for (const recipe of recipes) {
          const totalQuantity = Number(recipe.quantity_used) * item.quantity;

          await this.handleStockTransaction(
            recipe.inventory_item_id,
            stock_transaction_type.order_deduction,
            -totalQuantity,
            null,
            orderId,
            'order',
            `Auto deduction from order ${orderId}`,
            employeeId || null
          );
        }
      }
    } catch (error) {
      console.error("Deduct stock for order error:", error);
      throw error;
    }
  }

  /**
   * Get inventory value
   */
  static async getInventoryValue() {
    try {
      // Prisma aggregation
      const aggregate = await prisma.inventory_items.aggregate({
        _count: {
          id: true
        },
        where: { is_active: true }
      });

      // For total value (sum of current_stock * unit_cost), Prisma doesn't support multiplication in aggregate directly.
      // We need raw query or fetch all.
      // Fetching all might be heavy if many items.
      // Use raw query for efficiency.
      const [valueResult] = await prisma.$queryRaw<any[]>`
        SELECT
          COALESCE(SUM(current_stock * unit_cost), 0) as total_value,
          COUNT(*) FILTER (WHERE current_stock <= minimum_stock) as low_stock_count
        FROM inventory_items
        WHERE is_active = true
      `;

      return {
        total_items: aggregate._count.id,
        total_value: Number(valueResult.total_value),
        low_stock_count: Number(valueResult.low_stock_count)
      };
    } catch (error) {
      console.error("Get inventory value error:", error);
      throw error;
    }
  }

  /**
   * Search inventory items
   */
  static async searchItems(query: string) {
    try {
      const items = await prisma.inventory_items.findMany({
        where: {
          is_active: true,
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { supplier_name: { contains: query, mode: 'insensitive' } }
          ]
        },
        orderBy: { name: 'asc' }
      });
      return items;
    } catch (error) {
      console.error("Search inventory items error:", error);
      throw error;
    }
  }
}

// Export individual methods to maintain compatibility if needed, though class usage is preferred
export const getAllItems = InventoryService.getAllItems;
export const getItemById = InventoryService.getItemById;
export const createItem = InventoryService.createItem;
export const updateItem = InventoryService.updateItem;
export const deleteItem = InventoryService.deleteItem;
export const getLowStockItems = InventoryService.getLowStockItems;
export const getInventoryValue = InventoryService.getInventoryValue;
export const searchItems = InventoryService.searchItems;
export const addStock = InventoryService.addStock;
export const removeStock = InventoryService.removeStock;
export const adjustStock = InventoryService.adjustStock;
export const recordWaste = InventoryService.recordWaste;
export const getTransactions = InventoryService.getTransactions;
export const getAllTransactions = InventoryService.getAllTransactions;
export const getRecipesByMenuItem = InventoryService.getRecipesByMenuItem;
export const createRecipe = InventoryService.createRecipe;
export const updateRecipe = InventoryService.updateRecipe;
export const deleteRecipe = InventoryService.deleteRecipe;
