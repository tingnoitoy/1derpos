// Kitchen Model - Simplified validation schemas to avoid type recursion
import { t } from "elysia";

// Define basic object types once
const OrderItem = t.Object({
  id: t.String(),
  menu_item_name: t.String(),
  quantity: t.Number(),
  status: t.Union([
    t.Literal("pending"),
    t.Literal("preparing"),
    t.Literal("ready"),
    t.Literal("served"),
  ]),
  preparation_started_at: t.Nullable(t.String()),
  completed_at: t.Nullable(t.String()),
});

const KitchenOrder = t.Object({
  id: t.String(),
  order_number: t.String(),
  customer_name: t.Nullable(t.String()),
  table_number: t.Nullable(t.String()),
  items: t.Array(OrderItem),
  created_at: t.String(),
});

export const KitchenModel = {
  // Request models
  updateStatusBody: t.Object({
    status: t.Union([
      t.Literal("pending"),
      t.Literal("preparing"),
      t.Literal("ready"),
    ]),
  }),

  orderItemParams: t.Object({
    orderItemId: t.String(),
  }),

  // Response models
  kitchenOrderItem: OrderItem,

  kitchenOrdersResponse: t.Object({
    success: t.Boolean(),
    data: t.Array(KitchenOrder),
  }),

  // Error response model
  errorResponse: t.Object({
    success: t.Boolean(),
    error: t.String(),
    message: t.String(),
  }),
};

// Export TypeScript types from the models for use in services
export type UpdateStatusBody = typeof KitchenModel.updateStatusBody.static;
export type OrderItemParams = typeof KitchenModel.orderItemParams.static;
export type KitchenOrderItem = typeof KitchenModel.kitchenOrderItem.static;
export type KitchenOrdersResponse =
  typeof KitchenModel.kitchenOrdersResponse.static;
