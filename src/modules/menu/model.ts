// Menu Model - Simplified validation schemas to avoid type recursion
import { t } from "elysia";

// Define the basic object type once
const MenuItem = t.Object({
  id: t.String(),
  name: t.String(),
  description: t.Nullable(t.String()),
  category: t.String(),
  price: t.Number(),
  is_available: t.Boolean(),
  image_url: t.Nullable(t.String()),
  created_at: t.String(),
  updated_at: t.String(),
});

export const MenuModel = {
  // Request models
  createMenuItem: t.Object({
    name: t.String(),
    price: t.Number(),
    category_id: t.String(),
    description: t.Optional(t.String()),
    is_available: t.Optional(t.Boolean()),
    image_url: t.Optional(t.String()),
  }),

  updateMenuItem: t.Object({
    name: t.Optional(t.String()),
    price: t.Optional(t.Number()),
    category_id: t.Optional(t.String()),
    description: t.Optional(t.String()),
    is_available: t.Optional(t.Boolean()),
    image_url: t.Optional(t.String()),
  }),

  createCategory: t.Object({
    name: t.String(),
  }),

  updateCategory: t.Object({
    name: t.String(),
  }),

  // Addon models
  createAddon: t.Object({
    name: t.String(),
    price: t.Number(),
    is_active: t.Optional(t.Boolean()),
  }),

  updateAddon: t.Object({
    name: t.Optional(t.String()),
    price: t.Optional(t.Number()),
    is_active: t.Optional(t.Boolean()),
  }),

  // Response models
  menuItemResponse: MenuItem,

  menuItemsResponse: t.Object({
    success: t.Boolean(),
    data: t.Array(MenuItem),
  }),

  categoryResponse: t.Object({
    id: t.String(),
    name: t.String(),
  }),

  menuCategoriesResponse: t.Object({
    success: t.Boolean(),
    data: t.Array(t.Object({
      id: t.String(),
      name: t.String(),
    })),
  }),

  // Error response model
  errorResponse: t.Object({
    success: t.Boolean(),
    error: t.String(),
    message: t.String(),
  }),
};

// Export TypeScript types from the models for use in services
export type MenuItemResponse = typeof MenuItem.static;
export type MenuItemsResponse = typeof MenuModel.menuItemsResponse.static;
export type MenuCategoriesResponse =
  typeof MenuModel.menuCategoriesResponse.static;
export type MenuAddon = {
  id: string;
  name: string;
  price: number;
  is_active: boolean;
  created_at: string | Date;
  updated_at: string | Date;
};
