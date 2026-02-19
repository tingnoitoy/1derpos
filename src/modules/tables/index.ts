// Tables Controller - HTTP routing and validation
import { Elysia, t } from "elysia";
import { TablesService } from "./service";
import { authMiddleware } from "../../middleware/auth";
import { TableModel } from "./model";

export const tables = new Elysia({ prefix: "/tables" })
  .use(authMiddleware) // Protect all table routes

  // GET /tables - Get all tables
  .get(
    "/",
    async ({ set }) => {
      try {
        const tables = await TablesService.getAllTables();
        return {
          success: true,
          data: tables,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch tables",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get All Tables",
        tags: ["Tables"],
        description: "Get all tables with their current status",
      },
    },
  )

  // GET /tables/available - Get only available tables
  .get(
    "/available",
    async ({ set }) => {
      try {
        const tables = await TablesService.getAvailableTables();
        return {
          success: true,
          data: tables,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch available tables",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get Available Tables",
        tags: ["Tables"],
        description: "Get all tables that are currently available",
      },
    },
  )

  // GET /tables/:id - Get table by ID
  .get(
    "/:id",
    async ({ params, set }) => {
      try {
        const table = await TablesService.getTableById(params.id as string);
        if (!table) {
          set.status = 404;
          return {
            success: false,
            error: "Table not found",
            message: "Table with specified ID does not exist",
          };
        }
        return {
          success: true,
          data: table,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch table",
          message: error.message,
        };
      }
    },
    {
      params: TableModel.idParam,
      detail: {
        summary: "Get Table by ID",
        tags: ["Tables"],
        description: "Get a specific table by its ID",
      },
    },
  )

  // POST /tables - Create a new table
  .post(
    "/",
    async ({ body, set }) => {
      try {
        const table = await TablesService.createTable(body as any);
        set.status = 201;
        return {
          success: true,
          data: table,
          message: "Table created successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to create table",
          message: error.message,
        };
      }
    },
    {
      body: TableModel.createTableBody,
      detail: {
        summary: "Create Table",
        tags: ["Tables"],
        description: "Create a new table",
      },
    },
  )

  // PATCH /tables/:id - Update a table
  .patch(
    "/:id",
    async ({ params, body, set }) => {
      try {
        const table = await TablesService.updateTable(
          params.id as string,
          body as any,
        );
        return {
          success: true,
          data: table,
          message: "Table updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to update table",
          message: error.message,
        };
      }
    },
    {
      params: TableModel.idParam,
      body: TableModel.updateTableBody,
      detail: {
        summary: "Update Table",
        tags: ["Tables"],
        description: "Update table information",
      },
    },
  )

  // DELETE /tables/:id - Delete a table
  .delete(
    "/:id",
    async ({ params, set }) => {
      try {
        await TablesService.deleteTable(params.id as string);
        return {
          success: true,
          message: "Table deleted successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to delete table",
          message: error.message,
        };
      }
    },
    {
      params: TableModel.idParam,
      detail: {
        summary: "Delete Table",
        tags: ["Tables"],
        description: "Delete a table",
      },
    },
  )

  // PATCH /tables/:id/status - Update table status
  .patch(
    "/:id/status",
    async ({ params, body, set }) => {
      try {
        const table = await TablesService.updateTableStatus(
          params.id as string,
          (body as any).status,
        );
        return {
          success: true,
          data: table,
          message: "Table status updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to update table status",
          message: error.message,
        };
      }
    },
    {
      params: TableModel.idParam,
      body: TableModel.updateTableStatusBody,
      detail: {
        summary: "Update Table Status",
        tags: ["Tables"],
        description: "Update only the status of a table",
      },
    },
  );
