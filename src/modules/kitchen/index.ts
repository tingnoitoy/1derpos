// Kitchen Controller - HTTP routing and validation
import { Elysia } from "elysia";
import { OrderService } from "./service";
import { authMiddleware } from "../../middleware/auth";
import { KitchenModel } from "./model";

export const kitchen = new Elysia({ prefix: "/kitchen" })
  .use(authMiddleware) // Protect all kitchen routes

  // Register models
  .model("Kitchen.updateStatusBody", KitchenModel.updateStatusBody)
  .model("Kitchen.orderItemParams", KitchenModel.orderItemParams)
  .model("Kitchen.kitchenOrderItem", KitchenModel.kitchenOrderItem)
  .model("Kitchen.kitchenOrdersResponse", KitchenModel.kitchenOrdersResponse)
  .model("Kitchen.errorResponse", KitchenModel.errorResponse)

  // GET /kitchen/orders - Get all active kitchen orders
  .get(
    "/orders",
    async ({ set }) => {
      try {
        const items = await OrderService.getActiveKitchenOrders();
        return {
          success: true,
          data: items,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch kitchen orders",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get Active Kitchen Orders",
        tags: ["Kitchen"],
        description:
          "Get all active order items for the Kitchen Display System (pending and preparing).",
      },
    },
  )

  // PATCH /kitchen/orders/:orderItemId/start - Start preparing an order item
  .patch(
    "/orders/:orderItemId/start",
    async ({ params, set }) => {
      try {
        await OrderService.startOrderItemPreparation(params.orderItemId);
        return {
          success: true,
          message: "Order item preparation started",
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to start preparation",
          message: error.message,
        };
      }
    },
    {
      params: KitchenModel.orderItemParams,
      detail: {
        summary: "Start Order Item Preparation",
        tags: ["Kitchen"],
        description:
          'Mark an order item as "preparing" and record the start time.',
      },
    },
  )

  // PATCH /kitchen/orders/:orderItemId/complete - Complete an order item
  .patch(
    "/orders/:orderItemId/complete",
    async ({ params, set }) => {
      try {
        await OrderService.completeOrderItemPreparation(params.orderItemId);
        return {
          success: true,
          message: "Order item completed",
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to complete order item",
          message: error.message,
        };
      }
    },
    {
      params: KitchenModel.orderItemParams,
      detail: {
        summary: "Complete Order Item",
        tags: ["Kitchen"],
        description:
          'Mark an order item as "ready" and record the completion time.',
      },
    },
  )

  // PATCH /kitchen/orders/:orderItemId/status - Update order item status
  .patch(
    "/orders/:orderItemId/status",
    async ({ params, body, set }) => {
      try {
        await OrderService.updateOrderItemKitchenStatus(
          params.orderItemId,
          body.status,
        );
        return {
          success: true,
          message: "Order item status updated",
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to update status",
          message: error.message,
        };
      }
    },
    {
      params: KitchenModel.orderItemParams,
      body: KitchenModel.updateStatusBody,
      detail: {
        summary: "Update Order Item Status",
        tags: ["Kitchen"],
        description:
          "Update the kitchen status of an order item (pending, preparing, or ready).",
      },
    },
  );
