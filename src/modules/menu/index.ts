// Menu Controller - HTTP routing and validation
import { Elysia } from "elysia";
import { MenuService } from "./service";
import { authMiddleware } from "../../middleware/auth";
import { MenuModel } from "./model";

export const menu = new Elysia({ prefix: "/menu" })
  .use(authMiddleware) // Protect all menu routes

  // Register models
  .model("Menu.createMenuItem", MenuModel.createMenuItem)
  .model("Menu.updateMenuItem", MenuModel.updateMenuItem)
  .model("Menu.createCategory", MenuModel.createCategory)
  .model("Menu.updateCategory", MenuModel.updateCategory)
  .model("Menu.createAddon", MenuModel.createAddon)
  .model("Menu.updateAddon", MenuModel.updateAddon)
  .model("Menu.menuItemResponse", MenuModel.menuItemResponse)
  .model("Menu.menuItemsResponse", MenuModel.menuItemsResponse)
  .model("Menu.menuCategoriesResponse", MenuModel.menuCategoriesResponse)
  .model("Menu.categoryResponse", MenuModel.categoryResponse)
  .model("Menu.errorResponse", MenuModel.errorResponse)

  // GET /menu - Get all available menu items
  .get(
    "/",
    async ({ set }) => {
      try {
        const items = await MenuService.getAvailableMenu();
        return {
          success: true,
          data: items,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch menu items",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get Available Menu",
        tags: ["Menu"],
        description:
          "Provides a list of all available menu items, grouped by category.",
      },
    }
  )

  // POST /menu - Create a new menu item
  .post(
    "/",
    async ({ body, set }) => {
      try {
        const newItem = await MenuService.createMenuItem(body);
        set.status = 201;
        return {
          success: true,
          data: newItem,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to create menu item",
          message: error.message,
        };
      }
    },
    {
      body: "Menu.createMenuItem",
      detail: {
        summary: "Create Menu Item",
        tags: ["Menu"],
      },
    }
  )

  // PUT /menu/:id - Update a menu item
  .put(
    "/:id",
    async ({ params: { id }, body, set }) => {
      try {
        const updatedItem = await MenuService.updateMenuItem(id, body);
        return {
          success: true,
          data: updatedItem,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to update menu item",
          message: error.message,
        };
      }
    },
    {
      body: "Menu.updateMenuItem",
      detail: {
        summary: "Update Menu Item",
        tags: ["Menu"],
      },
    }
  )

  // DELETE /menu/:id - Delete a menu item
  .delete(
    "/:id",
    async ({ params: { id }, set }) => {
      try {
        await MenuService.deleteMenuItem(id);
        return {
          success: true,
          message: "Menu item deleted successfully",
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to delete menu item",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Delete Menu Item",
        tags: ["Menu"],
      },
    }
  )

  // GET /menu/categories - Get all categories
  .get(
    "/categories",
    async ({ set }) => {
      try {
        const categories = await MenuService.getAllCategories();
        return {
          success: true,
          data: categories,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch categories",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get Categories",
        tags: ["Menu"],
      },
    }
  )

  // POST /menu/categories - Create a new category
  .post(
    "/categories",
    async ({ body, set }) => {
      try {
        const newCategory = await MenuService.createCategory(body.name);
        set.status = 201;
        return {
          success: true,
          data: newCategory,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to create category",
          message: error.message,
        };
      }
    },
    {
      body: "Menu.createCategory",
      detail: {
        summary: "Create Category",
        tags: ["Menu"],
      },
    }
  )

  // PUT /menu/categories/:id - Update a category
  .put(
    "/categories/:id",
    async ({ params: { id }, body, set }) => {
      try {
        const updatedCategory = await MenuService.updateCategory(id, body.name);
        return {
          success: true,
          data: updatedCategory,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to update category",
          message: error.message,
        };
      }
    },
    {
      body: "Menu.updateCategory",
      detail: {
        summary: "Update Category",
        tags: ["Menu"],
      },
    }
  )

  // DELETE /menu/categories/:id - Delete a category
  .delete(
    "/categories/:id",
    async ({ params: { id }, set }) => {
      try {
        await MenuService.deleteCategory(id);
        return {
          success: true,
          message: "Category deleted successfully",
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to delete category",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Delete Category",
        tags: ["Menu"],
      },
    }
  )

  // --- Addon Routes ---

  // GET /menu/addons - Get all addons
  .get(
    "/addons",
    async ({ query, set }) => {
      try {
        const onlyActive = query.active === "true";
        const addons = await MenuService.getAllAddons(onlyActive);
        return {
          success: true,
          data: addons,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch addons",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get Addons",
        tags: ["Menu"],
      },
    }
  )

  // POST /menu/addons - Create a new addon
  .post(
    "/addons",
    async ({ body, set }) => {
      try {
        const newAddon = await MenuService.createAddon(body as any);
        set.status = 201;
        return {
          success: true,
          data: newAddon,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to create addon",
          message: error.message,
        };
      }
    },
    {
      body: "Menu.createAddon",
      detail: {
        summary: "Create Addon",
        tags: ["Menu"],
      },
    }
  )

  // PUT /menu/addons/:id - Update an addon
  .put(
    "/addons/:id",
    async ({ params: { id }, body, set }) => {
      try {
        const updatedAddon = await MenuService.updateAddon(id, body as any);
        return {
          success: true,
          data: updatedAddon,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to update addon",
          message: error.message,
        };
      }
    },
    {
      body: "Menu.updateAddon",
      detail: {
        summary: "Update Addon",
        tags: ["Menu"],
      },
    }
  )

  // DELETE /menu/addons/:id - Delete an addon
  .delete(
    "/addons/:id",
    async ({ params: { id }, set }) => {
      try {
        await MenuService.deleteAddon(id);
        return {
          success: true,
          message: "Addon deleted successfully",
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to delete addon",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Delete Addon",
        tags: ["Menu"],
      },
    }
  );
