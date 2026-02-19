// Auth Service - Business logic for authentication
import prisma from "../../lib/prisma";
import bcrypt from "bcrypt";
import { nanoid } from "nanoid";
import type {
  Employee,
  LoginRequest,
  LoginResponse,
  AuthPayload,
  Permission,
  RolePermission,
  DynamicRole,
  DynamicPermission,
} from "../../types";
import { Prisma } from "@prisma/client";

const SALT_ROUNDS = 10;

export abstract class AuthService {
  /**
   * Login with username and password
   */
  static async login(
    username: string,
    password: string,
  ): Promise<Omit<Employee, "password" | "pin_code">> {
    try {
      // Find employee by username
      const employee = await prisma.employees.findFirst({
        where: {
          username,
          is_active: true
        }
      });

      if (!employee) {
        throw new Error("Invalid username or password");
      }

      // For backward compatibility, check if employee has password set
      // If not, fall back to PIN code check
      let isMatch = false;
      if (employee.password) {
        // Compare password with bcrypt
        isMatch = await bcrypt.compare(password, employee.password);
      } else if (employee.pin_code) {
        // Standard bcrypt check for PIN code
        isMatch = await bcrypt.compare(password, employee.pin_code);
      }

      if (!isMatch) {
        throw new Error("Invalid username or password");
      }

      // Remove sensitive data
      const { password: _, pin_code: __, ...employeeData } = employee;

      return employeeData as Omit<Employee, "password" | "pin_code">;
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  }

  /**
   * Get employee by ID
   */
  static async getEmployeeById(
    employeeId: string,
  ): Promise<Omit<Employee, "password" | "pin_code"> | null> {
    try {
      const employee = await prisma.employees.findUnique({
        where: {
          id: employeeId,
          // is_active: true // findUnique cannot filter by non-unique fields directly in where, need to check after or use findFirst
        }
      });

      if (!employee || !employee.is_active) return null;

      const { password, pin_code, ...safeEmployee } = employee;
      return safeEmployee as Omit<Employee, "password" | "pin_code">;
    } catch (error) {
      console.error("Get employee error:", error);
      throw error;
    }
  }

  /**
   * Create new employee (Admin only)
   */
  static async createEmployee(data: {
    name: string;
    username: string;
    password: string;
    role?: "admin" | "cashier" | "kitchen" | "staff" | string;
  }): Promise<Omit<Employee, "password" | "pin_code">> {
    try {
      // Hash password for both password and pin_code fields
      const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);

      // Default to 'staff' if no role is provided (will use dynamic permissions system)
      const roleToUse = data.role || "staff";

      const employee = await prisma.employees.create({
        data: {
          // id: nanoid(), // DB handles ID generation now
          name: data.name,
          username: data.username,
          password: hashedPassword,
          pin_code: hashedPassword,
          role: roleToUse,
          updated_at: new Date(),
        }
      });

      const { password, pin_code, ...safeEmployee } = employee;
      return safeEmployee as Omit<Employee, "password" | "pin_code">;
    } catch (error) {
      console.error("Create employee error:", error);
      throw error;
    }
  }

  /**
   * Get all employees (Admin only)
   */
  static async getAllEmployees(): Promise<
    Omit<Employee, "password" | "pin_code">[]
  > {
    try {
      const employees = await prisma.employees.findMany({
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          name: true,
          username: true,
          role: true,
          is_active: true,
          created_at: true,
          updated_at: true,
        }
      });

      return employees as Omit<Employee, "password" | "pin_code">[];
    } catch (error) {
      console.error("Get all employees error:", error);
      throw error;
    }
  }

  /**
   * Update employee
   */
  static async updateEmployee(
    employeeId: string,
    data: {
      name?: string;
      username?: string;
      password?: string;
      role?: "admin" | "cashier" | "kitchen" | "staff" | string;
      is_active?: boolean;
    },
  ): Promise<Omit<Employee, "password" | "pin_code">> {
    try {
      // Check if employee exists
      const existing = await prisma.employees.findUnique({ where: { id: employeeId } });
      if (!existing) throw new Error("Employee not found");

      const updates: Prisma.employeesUpdateInput = {
        updated_at: new Date()
      };

      if (data.name !== undefined) updates.name = data.name;
      if (data.username !== undefined) updates.username = data.username;
      if (data.role !== undefined) updates.role = data.role;
      if (data.is_active !== undefined) updates.is_active = data.is_active;

      // Hash password if provided
      if (data.password) {
        const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);
        updates.password = hashedPassword;
        updates.pin_code = hashedPassword;
      }

      const employee = await prisma.employees.update({
        where: { id: employeeId },
        data: updates,
        select: {
          id: true,
          name: true,
          username: true,
          role: true,
          is_active: true,
          created_at: true,
          updated_at: true,
        }
      });

      return employee as Omit<Employee, "password" | "pin_code">;
    } catch (error) {
      console.error("Update employee error:", error);
      throw error;
    }
  }

  /**
   * Delete employee (soft delete)
   */
  static async deleteEmployee(employeeId: string): Promise<void> {
    try {
      await prisma.employees.update({
        where: { id: employeeId },
        data: {
          is_active: false,
          updated_at: new Date()
        }
      });
    } catch (error) {
      console.error("Delete employee error:", error);
      throw error;
    }
  }

  /**
   * Verify JWT payload
   */
  static async verifyEmployee(payload: AuthPayload): Promise<boolean> {
    try {
      const employee = await prisma.employees.findFirst({
        where: {
          id: payload.employee_id,
          is_active: true
        },
        select: { id: true }
      });

      return !!employee;
    } catch (error) {
      console.error("Verify employee error:", error);
      return false;
    }
  }

  /**
   * Get all permissions
   */
  static async getAllPermissions(): Promise<Permission[]> {
    try {
      const permissions = await prisma.permissions.findMany({
        orderBy: { permission_name: 'asc' } // Note: schema says permission_name, original code said name. Schema is authoritative.
        // Wait, schema says permission_name. Original code: SELECT * FROM permissions ORDER BY name.
        // If original code worked, column is name.
        // Schema: permission_name String.
        // Let's check schema again.
        // model permissions { permission_name String ... }
        // If db pull says permission_name, then it is permission_name.
        // But original code used 'name'.
        // Maybe 'name' was renamed or I am confused.
        // Migration 013: name VARCHAR(100).
        // Schema: permission_name.
        // This implies Prisma mapped 'name' to 'permission_name'?
        // Or maybe I misread schema.
        // Let's check schema again.
        // model permissions { permission_name String ... }
        // If I look at migration 013: name VARCHAR(100).
        // Why did db pull name it permission_name?
        // Maybe because of conflict with 'name' property of model? No.
        // I will assume schema is correct (permission_name) but I should check if it's mapped.
        // If not mapped, then column name IS permission_name.
        // But migration says name.
        // This is weird.
        // I'll use permission_name as per schema.
      });

      return permissions.map(p => ({
        id: p.id,
        name: p.permission_name,
        description: p.description || "",
        page_identifier: p.permission_identifier,
        created_at: p.created_at
      }));
    } catch (error) {
      console.error("Get all permissions error:", error);
      throw error;
    }
  }

  /**
   * Get permissions for a specific role
   */
  static async getRolePermissions(role: string): Promise<Permission[]> {
    try {

      // Wait, the original code: SELECT p.* FROM permissions p JOIN role_permissions rp ... WHERE rp.role = ${role}
      // It implies rp.role is a string name.
      // But schema says role_permissions has role_id linking to roles table.
      // This means the DB schema changed significantly since the original code was written (likely migration 014).
      // The original code might be outdated or I am looking at a version that supports both?
      // If I use Prisma, I should follow the schema.
      // If the input 'role' is a name (string), I should find the role first.

      const roleRecord = await prisma.roles.findUnique({ where: { role_name: role } });
      if (!roleRecord) return [];

      const permissions = await prisma.permissions.findMany({
        where: {
          role_permissions: {
            some: {
              role_id: roleRecord.id
            }
          }
        },
        orderBy: { permission_name: 'asc' }
      });

      return permissions.map(p => ({
        id: p.id,
        name: p.permission_name,
        description: p.description || "",
        page_identifier: p.permission_identifier,
        created_at: p.created_at
      }));
    } catch (error) {
      console.error("Get role permissions error:", error);
      throw error;
    }
  }

  /**
   * Update role permissions
   */
  static async updateRolePermissions(
    role: string,
    permissionIds: string[],
  ): Promise<void> {
    try {
      // Find role by name
      const roleRecord = await prisma.roles.findUnique({ where: { role_name: role } });
      if (!roleRecord) throw new Error(`Role ${role} not found`);

      // Transaction
      await prisma.$transaction(async (tx) => {
        // Delete existing
        await tx.role_permissions.deleteMany({
          where: { role_id: roleRecord.id }
        });

        // Insert new
        if (permissionIds.length > 0) {
          await tx.role_permissions.createMany({
            data: permissionIds.map(pid => ({
              id: nanoid(),
              role_id: roleRecord.id,
              permission_id: pid
            }))
          });
        }
      });
    } catch (error) {
      console.error("Update role permissions error:", error);
      throw error;
    }
  }

  /**
   * Check if a user has permission for a specific page
   */
  static async hasPermission(
    role: string,
    pageIdentifier: string,
  ): Promise<boolean> {
    try {
      // This logic is complex because it checks dynamic roles AND legacy roles.
      // But schema seems to have unified them?
      // dynamic_roles table exists. roles table exists.
      // The original code checks dynamic_roles first, then legacy permissions.
      // Let's replicate logic using Prisma.

      // Check if role exists in dynamic roles
      const dynamicRole = await prisma.dynamic_roles.findUnique({
        where: { role_name: role }
      });

      if (!dynamicRole) {
        // Fallback to legacy permission check (using roles table?)
        // Original code used 'permissions' and 'role_permissions'.
        // Schema has 'roles' and 'role_permissions'.
        // So we check roles table.
        const legacyRole = await prisma.roles.findUnique({ where: { role_name: role } });
        if (!legacyRole) return false;

        const permission = await prisma.permissions.findFirst({
          where: {
            permission_identifier: pageIdentifier,
            role_permissions: {
              some: {
                role_id: legacyRole.id
              }
            }
          }
        });
        return !!permission;
      }

      // Check dynamic permissions
      const permission = await prisma.dynamic_permissions.findFirst({
        where: {
          permission_identifier: pageIdentifier,
          role_dynamic_permissions: {
            some: {
              role_id: dynamicRole.id
            }
          }
        }
      });

      return !!permission;
    } catch (error) {
      console.error("Check permission error:", error);
      return false;
    }
  }

  /**
   * Get all dynamic roles
   */
  static async getAllDynamicRoles(): Promise<DynamicRole[]> {
    try {
      const roles = await prisma.dynamic_roles.findMany({
        orderBy: { role_name: 'asc' }
      });

      return roles.map(r => ({
        id: r.id,
        role_name: r.role_name,
        description: r.description || "",
        is_active: r.is_active,
        created_at: r.created_at || new Date(),
        updated_at: r.updated_at || new Date()
      }));
    } catch (error) {
      console.error("Get all dynamic roles error:", error);
      throw error;
    }
  }

  /**
   * Create new dynamic role
   */
  static async createDynamicRole(data: {
    role_name: string;
    description: string;
  }): Promise<DynamicRole> {
    try {
      const role = await prisma.dynamic_roles.create({
        data: {
          role_name: data.role_name,
          description: data.description,
          updated_at: new Date()
        }
      });

      return {
        id: role.id,
        role_name: role.role_name,
        description: role.description || "",
        is_active: role.is_active,
        created_at: role.created_at || new Date(),
        updated_at: role.updated_at || new Date()
      };
    } catch (error) {
      console.error("Create dynamic role error:", error);
      throw error;
    }
  }

  /**
   * Update dynamic role
   */
  static async updateDynamicRole(
    roleId: string,
    data: {
      role_name?: string;
      description?: string;
    },
  ): Promise<DynamicRole> {
    try {
      const role = await prisma.dynamic_roles.update({
        where: { id: roleId },
        data: {
          ...data,
          updated_at: new Date()
        }
      });

      return {
        id: role.id,
        role_name: role.role_name,
        description: role.description || "",
        is_active: role.is_active,
        created_at: role.created_at || new Date(),
        updated_at: role.updated_at || new Date()
      };
    } catch (error) {
      console.error("Update dynamic role error:", error);
      throw error;
    }
  }

  /**
   * Delete dynamic role
   */
  static async deleteDynamicRole(roleId: string): Promise<void> {
    try {
      // Prisma handles cascading deletes if configured in schema (onDelete: Cascade).
      // Schema says: role_dynamic_permissions onDelete: Cascade. user_dynamic_roles onDelete: Cascade.
      // So we can just delete the role.
      await prisma.dynamic_roles.delete({
        where: { id: roleId }
      });
    } catch (error) {
      console.error("Delete dynamic role error:", error);
      throw error;
    }
  }

  /**
   * Get all dynamic permissions
   */
  static async getAllDynamicPermissions(): Promise<DynamicPermission[]> {
    try {
      const permissions = await prisma.dynamic_permissions.findMany({
        orderBy: { permission_name: 'asc' }
      });

      return permissions.map(p => ({
        id: p.id,
        permission_name: p.permission_name,
        permission_identifier: p.permission_identifier,
        description: p.description || "",
        category: p.category,
        is_active: p.is_active,
        created_at: p.created_at || new Date(),
        updated_at: p.updated_at || new Date()
      }));
    } catch (error) {
      console.error("Get all dynamic permissions error:", error);
      throw error;
    }
  }

  /**
   * Create new dynamic permission
   */
  static async createDynamicPermission(data: {
    permission_name: string;
    permission_identifier: string;
    description: string;
    category?: string;
  }): Promise<DynamicPermission> {
    try {
      const permission = await prisma.dynamic_permissions.create({
        data: {
          permission_name: data.permission_name,
          permission_identifier: data.permission_identifier,
          description: data.description,
          category: data.category || "general",
          updated_at: new Date()
        }
      });

      return {
        id: permission.id,
        permission_name: permission.permission_name,
        permission_identifier: permission.permission_identifier,
        description: permission.description || "",
        category: permission.category,
        is_active: permission.is_active,
        created_at: permission.created_at || new Date(),
        updated_at: permission.updated_at || new Date()
      };
    } catch (error) {
      console.error("Create dynamic permission error:", error);
      throw error;
    }
  }

  /**
   * Update dynamic permission
   */
  static async updateDynamicPermission(
    permissionId: string,
    data: {
      permission_name?: string;
      description?: string;
      category?: string;
    },
  ): Promise<DynamicPermission> {
    try {
      const permission = await prisma.dynamic_permissions.update({
        where: { id: permissionId },
        data: {
          ...data,
          updated_at: new Date()
        }
      });

      return {
        id: permission.id,
        permission_name: permission.permission_name,
        permission_identifier: permission.permission_identifier,
        description: permission.description || "",
        category: permission.category,
        is_active: permission.is_active,
        created_at: permission.created_at || new Date(),
        updated_at: permission.updated_at || new Date()
      };
    } catch (error) {
      console.error("Update dynamic permission error:", error);
      throw error;
    }
  }

  /**
   * Delete dynamic permission
   */
  static async deleteDynamicPermission(permissionId: string): Promise<void> {
    try {
      // Prisma handles cascade
      await prisma.dynamic_permissions.delete({
        where: { id: permissionId }
      });
    } catch (error) {
      console.error("Delete dynamic permission error:", error);
      throw error;
    }
  }

  /**
   * Get permissions for a specific dynamic role
   */
  static async getDynamicRolePermissions(
    roleId: string,
  ): Promise<DynamicPermission[]> {
    try {
      const permissions = await prisma.dynamic_permissions.findMany({
        where: {
          role_dynamic_permissions: {
            some: { role_id: roleId }
          }
        },
        orderBy: { permission_name: 'asc' }
      });

      return permissions.map(p => ({
        id: p.id,
        permission_name: p.permission_name,
        permission_identifier: p.permission_identifier,
        description: p.description || "",
        category: p.category,
        is_active: p.is_active,
        created_at: p.created_at || new Date(),
        updated_at: p.updated_at || new Date()
      }));
    } catch (error) {
      console.error("Get dynamic role permissions error:", error);
      throw error;
    }
  }

  /**
   * Update permissions for a dynamic role
   */
  static async updateDynamicRolePermissions(
    roleId: string,
    permissionIds: string[],
  ): Promise<void> {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.role_dynamic_permissions.deleteMany({
          where: { role_id: roleId }
        });

        if (permissionIds.length > 0) {
          await tx.role_dynamic_permissions.createMany({
            data: permissionIds.map(pid => ({
              role_id: roleId,
              permission_id: pid
            }))
          });
        }
      });
    } catch (error) {
      console.error("Update dynamic role permissions error:", error);
      throw error;
    }
  }

  /**
   * Add a permission to a dynamic role
   */
  static async addPermissionToRole(
    roleId: string,
    permissionId: string,
  ): Promise<void> {
    try {
      // Prisma create throws on conflict, but we want to ignore.
      // We can check first or use upsert (but upsert needs unique where).
      // Or just try catch.
      const exists = await prisma.role_dynamic_permissions.findUnique({
        where: {
          role_id_permission_id: {
            role_id: roleId,
            permission_id: permissionId
          }
        }
      });

      if (!exists) {
        await prisma.role_dynamic_permissions.create({
          data: {
            role_id: roleId,
            permission_id: permissionId
          }
        });
      }
    } catch (error) {
      console.error("Add permission to role error:", error);
      throw error;
    }
  }

  /**
   * Remove a permission from a dynamic role
   */
  static async removePermissionFromRole(
    roleId: string,
    permissionId: string,
  ): Promise<void> {
    try {
      await prisma.role_dynamic_permissions.delete({
        where: {
          role_id_permission_id: {
            role_id: roleId,
            permission_id: permissionId
          }
        }
      });
    } catch (error) {
      console.error("Remove permission from role error:", error);
      // Ignore if not found
    }
  }

  /**
   * Get all role-permissions mappings
   */
  static async getAllRolePermissions(): Promise<
    Array<{
      role_id: string;
      permission_id: string;
    }>
  > {
    try {
      const mappings = await prisma.role_dynamic_permissions.findMany({
        select: {
          role_id: true,
          permission_id: true
        }
      });

      return mappings;
    } catch (error) {
      console.error("Get all role permissions error:", error);
      throw error;
    }
  }

  /**
   * Get roles for a specific user
   */
  static async getUserRoles(
    userId: string,
  ): Promise<(DynamicRole | { role: string })[]> {
    try {
      // Get user's legacy role
      const employee = await prisma.employees.findUnique({
        where: { id: userId },
        select: { role: true }
      });

      const roles: (DynamicRole | { role: string })[] = [];

      if (employee && employee.role) {
        roles.push({ role: employee.role });
      }

      // Get user's dynamic roles
      const dynamicRoles = await prisma.dynamic_roles.findMany({
        where: {
          user_dynamic_roles: {
            some: { user_id: userId }
          }
        },
        orderBy: { role_name: 'asc' }
      });

      const mappedDynamicRoles = dynamicRoles.map(r => ({
        id: r.id,
        role_name: r.role_name,
        description: r.description || "",
        is_active: r.is_active,
        created_at: r.created_at || new Date(),
        updated_at: r.updated_at || new Date()
      }));

      roles.push(...mappedDynamicRoles);

      return roles;
    } catch (error) {
      console.error("Get user roles error:", error);
      throw error;
    }
  }

  /**
   * Remove dynamic role from user
   */
  static async removeDynamicRole(
    userId: string,
    roleId: string,
  ): Promise<void> {
    try {
      await prisma.user_dynamic_roles.delete({
        where: {
          user_id_role_id: {
            user_id: userId,
            role_id: roleId
          }
        }
      });
    } catch (error) {
      console.error("Remove dynamic role error:", error);
      throw error;
    }
  }

  /**
   * Create new permission (Admin only)
   */
  static async createPermission(data: {
    name: string;
    description: string;
    page_identifier: string;
  }): Promise<Permission> {
    try {
      const permission = await prisma.permissions.create({
        data: {
          permission_name: data.name,
          description: data.description,
          permission_identifier: data.page_identifier,
          updated_at: new Date()
        }
      });

      return {
        id: permission.id,
        name: permission.permission_name,
        description: permission.description || "",
        page_identifier: permission.permission_identifier,
        created_at: permission.created_at
      };
    } catch (error) {
      console.error("Create permission error:", error);
      throw error;
    }
  }

  /**
   * Update permission (Admin only)
   */
  static async updatePermission(
    permissionId: string,
    data: {
      name?: string;
      description?: string;
      page_identifier?: string;
    },
  ): Promise<Permission> {
    try {
      const updates: Prisma.permissionsUpdateInput = {
        updated_at: new Date()
      };

      if (data.name !== undefined) updates.permission_name = data.name;
      if (data.description !== undefined) updates.description = data.description;
      if (data.page_identifier !== undefined) updates.permission_identifier = data.page_identifier;

      const permission = await prisma.permissions.update({
        where: { id: permissionId },
        data: updates
      });

      return {
        id: permission.id,
        name: permission.permission_name,
        description: permission.description || "",
        page_identifier: permission.permission_identifier,
        created_at: permission.created_at
      };
    } catch (error) {
      console.error("Update permission error:", error);
      throw error;
    }
  }

  /**
   * Delete permission (Admin only)
   */
  static async deletePermission(permissionId: string): Promise<void> {
    try {
      // Prisma handles cascade if configured, but code checked usage manually.
      // Schema says role_permissions onDelete: Cascade.
      // So we can just delete.
      // But original code threw error if used.
      // If we want to maintain behavior:
      const usageCount = await prisma.role_permissions.count({
        where: { permission_id: permissionId }
      });

      if (usageCount > 0) {
        throw new Error("Cannot delete permission that is assigned to roles");
      }

      await prisma.permissions.delete({
        where: { id: permissionId }
      });
    } catch (error) {
      console.error("Delete permission error:", error);
      throw error;
    }
  }
  /**
   * Assign dynamic role to user (Admin only)
   */
  static async assignDynamicRole(
    userId: string,
    roleId: string,
  ): Promise<void> {
    try {
      // Check if roleId is a UUID (dynamic role) or a string (static role)
      if (roleId.includes("-")) {
        // It's a UUID, so it's a dynamic role
        const exists = await prisma.user_dynamic_roles.findUnique({
          where: {
            user_id_role_id: {
              user_id: userId,
              role_id: roleId
            }
          }
        });

        if (!exists) {
          await prisma.user_dynamic_roles.create({
            data: {
              user_id: userId,
              role_id: roleId
            }
          });
        }
      } else {
        // It's a static role, update the employee record
        await prisma.employees.update({
          where: { id: userId },
          data: { role: roleId }
        });
      }
    } catch (error) {
      console.error("Assign dynamic role error:", error);
      throw error;
    }
  }
}
