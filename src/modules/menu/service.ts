// Menu Service - Business logic for menu operations
import prisma from "../../lib/prisma";

// Based on the available_menu_items view
export interface AvailableMenuItem {
  category_id: string;
  category_name: string;
  menu_item_id: string;
  menu_item_name: string;
  price: string; // Comes as string from DB/Prisma Decimal
  image_url: string | null;
  description: string | null;
}

export class MenuService {
  /**
   * Get all available menu items, grouped by category
   */
  static async getAvailableMenu(): Promise<AvailableMenuItem[]> {
    try {
      // Replicating available_menu_items view logic
      const items = await prisma.menu_items.findMany({
        where: { is_available: true },
        include: {
          categories: true
        },
        orderBy: [
          { categories: { name: 'asc' } },
          { name: 'asc' }
        ]
      });

      return items.map(item => ({
        category_id: item.category_id,
        category_name: item.categories.name,
        menu_item_id: item.id,
        menu_item_name: item.name,
        price: item.price.toString(),
        image_url: item.image_url,
        description: item.description
      }));
    } catch (error) {
      console.error('Error fetching available menu:', error);
      throw error;
    }
  }

  static async createMenuItem(data: {
    name: string;
    price: number;
    category_id: string;
    description?: string;
    is_available?: boolean;
    image_url?: string;
  }) {
    return prisma.menu_items.create({
      data: {
        name: data.name,
        price: data.price,
        category_id: data.category_id,
        description: data.description,
        is_available: data.is_available ?? true,
        image_url: data.image_url,
        updated_at: new Date(),
      },
    });
  }

  static async updateMenuItem(id: string, data: {
    name?: string;
    price?: number;
    category_id?: string;
    description?: string;
    is_available?: boolean;
    image_url?: string;
  }) {
    return prisma.menu_items.update({
      where: { id },
      data: {
        ...data,
        updated_at: new Date(),
      },
    });
  }

  static async deleteMenuItem(id: string) {
    return prisma.menu_items.delete({
      where: { id },
    });
  }

  static async createCategory(name: string) {
    return prisma.categories.create({
      data: {
        name,
        updated_at: new Date(),
      },
    });
  }

  static async getAllCategories() {
    return prisma.categories.findMany({
      orderBy: { name: 'asc' },
    });
  }

  static async updateCategory(id: string, name: string) {
    return prisma.categories.update({
      where: { id },
      data: {
        name,
        updated_at: new Date(),
      },
    });
  }

  static async deleteCategory(id: string) {
    // Check if category is used
    const menuItems = await prisma.menu_items.findFirst({
      where: { category_id: id }
    });

    if (menuItems) {
      throw new Error("Cannot delete category because it contains menu items");
    }

    return prisma.categories.delete({
      where: { id },
    });
  }

  // --- Addon Methods ---

  static async getAllAddons(onlyActive = false) {
    return prisma.menu_addons.findMany({
      where: onlyActive ? { is_active: true } : {},
      orderBy: { name: 'asc' },
    });
  }

  static async createAddon(data: { name: string; price: number; is_active?: boolean }) {
    return prisma.menu_addons.create({
      data: {
        ...data,
      },
    });
  }

  static async updateAddon(id: string, data: { name?: string; price?: number; is_active?: boolean }) {
    return prisma.menu_addons.update({
      where: { id },
      data: {
        ...data,
      },
    });
  }

  static async deleteAddon(id: string) {
    return prisma.menu_addons.delete({
      where: { id },
    });
  }
}

// Re-export all static methods
export const getAvailableMenu = MenuService.getAvailableMenu;
