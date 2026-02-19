// Kitchen Service - Business logic for kitchen operations
// This file imports from the existing order service to maintain consistency
import { OrderService } from "../order/service";

// Re-export the service class
export { OrderService };

// Re-export specific methods relevant to kitchen operations
export const getActiveKitchenOrders = OrderService.getActiveKitchenOrders;
export const startOrderItemPreparation = OrderService.startOrderItemPreparation;
export const completeOrderItemPreparation =
  OrderService.completeOrderItemPreparation;
export const updateOrderItemKitchenStatus =
  OrderService.updateOrderItemKitchenStatus;
