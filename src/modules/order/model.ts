// Order Model - Validation schemas for order management
import { t } from "elysia";

export const OrderModel = {
  // Request models
  createOrderBody: t.Object({
    table_id: t.Optional(t.String()),
    customer_id: t.Optional(t.String()),
    notes: t.Optional(t.String()),
    items: t.Array(
      t.Object({
        menu_item_id: t.String(),
        quantity: t.Number({ minimum: 1 }),
        modifiers: t.Optional(t.Any()),
        special_instructions: t.Optional(t.String()),
      }),
    ),
  }),

  useCreditBody: t.Object({
    customer_id: t.String(),
    credit_amount: t.Number({ minimum: 0 }),
  }),

  orderIdParam: t.Object({
    orderId: t.String(),
  }),

  orderNumberParam: t.Object({
    orderNumber: t.String(),
  }),

  // Response models
  orderResponse: t.Object({
    success: t.Boolean(),
    message: t.String(),
    orderId: t.String(),
  }),

  creditResponse: t.Object({
    success: t.Boolean(),
    credits_used: t.Array(
      t.Object({
        id: t.String(),
        amount: t.Number(),
        remaining_amount: t.Number(),
      }),
    ),
    total_used: t.Number(),
    message: t.String(),
  }),

  kitchenOrderItem: t.Object({
    order_item_id: t.String(),
    order_number: t.String(),
    table_id: t.Union([t.String(), t.Null()]),
    table_name: t.Union([t.String(), t.Null()]),
    menu_item_id: t.String(),
    menu_item_name: t.String(),
    category_name: t.String(),
    quantity: t.Number(),
    modifiers: t.Any(),
    special_instructions: t.Union([t.String(), t.Null()]),
    kitchen_status: t.Union([t.Literal("pending"), t.Literal("preparing")]),
    created_at: t.String(),
    kitchen_started_at: t.Union([t.String(), t.Null()]),
    kitchen_ready_at: t.Union([t.String(), t.Null()]),
    preparation_time_minutes: t.Union([t.Number(), t.Null()]),
    minutes_since_ordered: t.Number(),
  }),

  kitchenOrdersResponse: t.Object({
    success: t.Boolean(),
    data: t.Array(
      t.Object({
        order_item_id: t.String(),
        order_number: t.String(),
        table_id: t.Union([t.String(), t.Null()]),
        table_name: t.Union([t.String(), t.Null()]),
        menu_item_id: t.String(),
        menu_item_name: t.String(),
        category_name: t.String(),
        quantity: t.Number(),
        modifiers: t.Any(),
        special_instructions: t.Union([t.String(), t.Null()]),
        kitchen_status: t.Union([t.Literal("pending"), t.Literal("preparing"), t.Literal("ready")]),
        created_at: t.String(),
        kitchen_started_at: t.Union([t.String(), t.Null()]),
        kitchen_ready_at: t.Union([t.String(), t.Null()]),
        preparation_time_minutes: t.Union([t.Number(), t.Null()]),
        minutes_since_ordered: t.Number(),
      }),
    ),
  }),

  orderDetailsResponse: t.Object({
    success: t.Boolean(),
    data: t.Object({
      order_id: t.String(),
      order_number: t.String(),
      table_name: t.Union([t.String(), t.Null()]),
      customer_name: t.Union([t.String(), t.Null()]),
      status: t.String(),
      sub_total: t.Number(),
      tax_amount: t.Number(),
      service_charge: t.Number(),
      discount_amount: t.Number(),
      final_total: t.Number(),
      notes: t.Union([t.String(), t.Null()]),
      created_at: t.String(),
      items: t.Array(
        t.Object({
          order_item_id: t.String(),
          menu_item_name: t.String(),
          category_name: t.String(),
          quantity: t.Number(),
          unit_price: t.Number(),
          subtotal: t.Number(),
          modifiers: t.Any(),
          special_instructions: t.Union([t.String(), t.Null()]),
        }),
      ),
    }),
  }),

  // Error response models
  errorResponse: t.Object({
    success: t.Boolean(),
    error: t.String(),
    message: t.String(),
  }),
};

// Export TypeScript types from the models for use in services
export type CreateOrderBody = typeof OrderModel.createOrderBody.static;
export type UseCreditBody = typeof OrderModel.useCreditBody.static;
export type OrderIdParam = typeof OrderModel.orderIdParam.static;
export type OrderNumberParam = typeof OrderModel.orderNumberParam.static;
export type KitchenOrderItem = typeof OrderModel.kitchenOrderItem.static;
export type OrderDetailsResponse =
  typeof OrderModel.orderDetailsResponse.static;
