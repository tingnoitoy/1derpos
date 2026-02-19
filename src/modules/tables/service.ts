// Tables Service - Database operations for tables management
import prisma from "../../lib/prisma";
import { nanoid } from "nanoid";
import { Prisma, OrderStatus } from "@prisma/client";

export const TablesService = {
  // Get all tables
  async getAllTables() {
    try {
      const tables = await prisma.tables.findMany({
        orderBy: { name: 'asc' }
      });
      return tables;
    } catch (error) {
      console.error("Get all tables error:", error);
      throw error;
    }
  },

  // Get only available tables
  async getAvailableTables() {
    try {
      const tables = await prisma.tables.findMany({
        where: { status: 'available' }, // Assuming string or enum match
        orderBy: { name: 'asc' }
      });
      return tables;
    } catch (error) {
      console.error("Get available tables error:", error);
      throw error;
    }
  },

  // Get table by ID
  async getTableById(id: string) {
    try {
      const table = await prisma.tables.findUnique({
        where: { id }
      });
      return table || null;
    } catch (error) {
      console.error("Get table by ID error:", error);
      throw error;
    }
  },

  // Create a new table
  async createTable(tableData: any) {
    try {
      const table = await prisma.tables.create({
        data: {
          name: tableData.name,
          seats: tableData.seats || 4,
          status: tableData.status || "available",
          qr_code_data: tableData.qr_code_data || null,
          created_at: new Date(),
          updated_at: new Date()
        }
      });
      return table;
    } catch (error) {
      console.error("Create table error:", error);
      throw error;
    }
  },

  // Update a table
  async updateTable(id: string, tableData: any) {
    try {
      // Check if table exists
      const existingTable = await prisma.tables.findUnique({
        where: { id }
      });

      if (!existingTable) {
        throw new Error("Table not found");
      }

      const table = await prisma.tables.update({
        where: { id },
        data: {
          name: tableData.name,
          seats: tableData.seats,
          status: tableData.status,
          qr_code_data: tableData.qr_code_data,
          updated_at: new Date()
        }
      });
      return table;
    } catch (error) {
      console.error("Update table error:", error);
      throw error;
    }
  },

  // Update table status
  async updateTableStatus(id: string, status: string) {
    try {
      // Check if table exists
      const existingTable = await prisma.tables.findUnique({
        where: { id }
      });

      if (!existingTable) {
        throw new Error("Table not found");
      }

      const table = await prisma.tables.update({
        where: { id },
        data: {
          status: status,
          updated_at: new Date()
        }
      });
      return table;
    } catch (error) {
      console.error("Update table status error:", error);
      throw error;
    }
  },

  // Delete a table
  async deleteTable(id: string) {
    try {
      // Check if table exists
      const existingTable = await prisma.tables.findUnique({
        where: { id }
      });

      if (!existingTable) {
        throw new Error("Table not found");
      }

      // Check if table has any active orders
      const activeOrder = await prisma.orders.findFirst({
        where: {
          table_id: id,
          status: {
            notIn: [OrderStatus.PAID, OrderStatus.CANCELLED]
          }
        }
      });

      if (activeOrder) {
        throw new Error("Cannot delete table with active orders");
      }

      await prisma.tables.delete({
        where: { id }
      });
    } catch (error) {
      console.error("Delete table error:", error);
      throw error;
    }
  },
};
