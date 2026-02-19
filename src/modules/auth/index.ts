// Auth Controller - HTTP routing and validation
import { Elysia, t } from "elysia";
import { AuthService } from "./service";
import prisma from "../../lib/prisma";
import { authMiddleware, requireAdmin, jwtConfig } from "../../middleware/auth";
import { AuthModel } from "./model";

export const auth = new Elysia({ prefix: "/auth" })
  .use(jwtConfig)

  // Register models
  .model("Auth.loginBody", AuthModel.loginBody)
  .model("Auth.createEmployeeBody", AuthModel.createEmployeeBody)
  .model("Auth.updateEmployeeBody", AuthModel.updateEmployeeBody)
  .model("Auth.paramsEmployeeId", AuthModel.paramsEmployeeId)
  .model("Auth.employeeResponse", AuthModel.employeeResponse)
  .model("Auth.loginResponse", AuthModel.loginResponse)
  .model("Auth.employeesResponse", AuthModel.employeesResponse)
  .model("Auth.errorResponse", AuthModel.errorResponse)
  .model("Auth.createPermissionBody", AuthModel.createPermissionBody)

  // POST /auth/login - Login with username and password
  .post(
    "/login",
    async ({ body, jwt, set }) => {
      try {
        const { username, password } = body;

        // Find employee by username and verify password
        const employeeData = await AuthService.login(username, password);

        // Generate JWT token
        const token = await jwt.sign({
          employee_id: employeeData.id,
          name: employeeData.name,
          role: employeeData.role,
        });

        return {
          success: true,
          token,
          employee: employeeData,
        };
      } catch (error: any) {
        set.status = 401;
        return {
          success: false,
          error: "Authentication failed",
          message: error.message,
        };
      }
    },
    {
      body: AuthModel.loginBody,
      detail: {
        summary: "Login with username and password",
        tags: ["Auth"],
        description:
          "Authenticate employee using username and password and receive JWT token",
      },
    },
  )

  // GET /auth/me - Get current employee (Protected)
  .use(authMiddleware)
  .get(
    "/me",
    async ({ employee_id, set }) => {
      try {
        const employee = await AuthService.getEmployeeById(employee_id!);

        if (!employee) {
          set.status = 404;
          return {
            success: false,
            error: "Failed to get employee",
            message: "Employee not found",
          };
        }

        return {
          success: true,
          employee,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get employee",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        employee_id: t.String(),
      }),
      detail: {
        summary: "Get current employee",
        tags: ["Auth"],
        description: "Get currently authenticated employee information",
      },
    },
  )

  // GET /auth/my-permissions - Get current user's role permissions
  .get(
    "/my-permissions",
    async ({ employee_role }) => {
      if (!employee_role) {
        return { success: true, permissions: [], count: 0 };
      }

      // Handle common role string to UUID mapping for legacy admin
      let roleId: string = employee_role;
      if (employee_role === "admin") {
        roleId = "7006025d-8a90-4512-9c3e-6c317ce0c6f5"; // Admin role UUID
      }

      // Check if roleId is a valid UUID
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roleId);

      let allPermissions: any[] = [];

      try {
        // 1. Try to get legacy permissions
        let legacyRole = null;
        if (isUuid) {
          legacyRole = await prisma.roles.findUnique({ where: { id: roleId } });
        } else {
          legacyRole = await prisma.roles.findUnique({ where: { role_name: roleId } });
        }

        if (legacyRole) {
          const legacyPerms = await AuthService.getRolePermissions(legacyRole.role_name);
          allPermissions = [...allPermissions, ...legacyPerms];
        }

        // 2. Try to get dynamic permissions
        let dynamicRole = null;
        if (isUuid) {
          dynamicRole = await prisma.dynamic_roles.findUnique({ where: { id: roleId } });
        } else {
          dynamicRole = await prisma.dynamic_roles.findUnique({ where: { role_name: roleId } });
        }

        if (dynamicRole) {
          const dynamicPerms = await AuthService.getDynamicRolePermissions(dynamicRole.id);
          // Map dynamic permissions to common format if needed, or just append
          allPermissions = [...allPermissions, ...dynamicPerms];
        }
      } catch (error) {
        console.error("Error fetching permissions for role:", roleId, error);
      }

      // Remove duplicates by page_identifier / permission_identifier
      const seen = new Set();
      const uniquePermissions = allPermissions.filter(p => {
        const id = p.page_identifier || p.permission_identifier || p.id;
        if (!id || seen.has(id)) return false;
        seen.add(id);
        return true;
      });

      return {
        success: true,
        permissions: uniquePermissions,
        count: uniquePermissions.length,
      };
    },
    {
      detail: {
        summary: "Get current user's permissions",
        tags: ["Auth"],
        description: "Get permissions for current user's role from both legacy and dynamic systems",
      },
    },
  )

  // GET /auth/dynamic-roles - Get all dynamic roles
  .get(
    "/dynamic-roles",
    async ({ set }) => {
      try {
        const roles = await AuthService.getAllDynamicRoles();

        return {
          success: true,
          roles,
          count: roles.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get dynamic roles",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get all dynamic roles",
        tags: ["Auth"],
        description: "Get list of all dynamic roles",
      },
    },
  )

  // GET /auth/user-dynamic-roles/:userId - Get user's dynamic roles
  .get(
    "/user-dynamic-roles/:userId",
    async ({ params, set }) => {
      try {
        const roles = await AuthService.getUserRoles(params.userId);

        return {
          success: true,
          roles,
          count: roles.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get user dynamic roles",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        userId: t.String(),
      }),
      detail: {
        summary: "Get user's dynamic roles",
        tags: ["Auth"],
        description: "Get list of user's dynamic roles",
      },
    },
  )

  // GET /auth/permissions/:role - Get permissions for a specific role
  .get(
    "/permissions/:role",
    async ({ params, set }) => {
      try {
        const permissions = await AuthService.getRolePermissions(params.role);

        return {
          success: true,
          permissions,
          count: permissions.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get role permissions",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get role permissions",
        tags: ["Auth"],
        description: "Get permissions for a specific role",
      },
    },
  )

  // GET /auth/dynamic-roles/:id/permissions - Get permissions for a specific dynamic role
  .get(
    "/dynamic-roles/:id/permissions",
    async ({ params, set }) => {
      try {
        const permissions = await AuthService.getDynamicRolePermissions(
          params.id,
        );

        return {
          success: true,
          permissions,
          count: permissions.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get dynamic role permissions",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        summary: "Get permissions for a specific dynamic role",
        tags: ["Auth"],
        description: "Get permissions for a specific dynamic role",
      },
    },
  )

  // POST /auth/check-permission - Check if current user has permission for a page (Internal use)
  .post(
    "/check-permission",
    async ({ body, employee_role, set }) => {
      try {
        const hasPermission = await AuthService.hasPermission(
          employee_role!,
          body.page_identifier,
        );

        return {
          success: true,
          hasPermission,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to check permission",
          message: error.message,
        };
      }
    },
    {
      body: t.Object({
        page_identifier: t.String(),
      }),
      detail: {
        summary: "Check permission (Internal use)",
        tags: ["Auth"],
        description: "Check if current user has permission for a page",
      },
    },
  )

  // Admin Routes Block
  .group('', (admin) => admin
    .use(requireAdmin)

    // POST /auth/employees - Create new employee
    .post(
      "/employees",
      async ({ body, set }) => {
        try {
          const employee = await AuthService.createEmployee(body);

          set.status = 201;
          return {
            success: true,
            employee,
            message: "Employee created successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to create employee",
            message: error.message,
          };
        }
      },
      {
        body: AuthModel.createEmployeeBody,
        detail: {
          summary: "Create new employee",
          tags: ["Auth", "Admin"],
          description: "Create a new employee account (Admin only)",
        },
      },
    )

    // GET /auth/employees - Get all employees
    .get(
      "/employees",
      async ({ set }) => {
        try {
          const employees = await AuthService.getAllEmployees();

          return {
            success: true,
            employees,
            count: employees.length,
          };
        } catch (error: any) {
          set.status = 500;
          return {
            success: false,
            error: "Failed to get employees",
            message: error.message,
          };
        }
      },
      {
        detail: {
          summary: "Get all employees",
          tags: ["Auth", "Admin"],
          description: "Get list of all employees (Admin only)",
        },
      },
    )

    // PATCH /auth/employees/:id - Update employee
    .patch(
      "/employees/:id",
      async ({ params, body, set }) => {
        try {
          const employee = await AuthService.updateEmployee(params.id, body);

          return {
            success: true,
            employee,
            message: "Employee updated successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to update employee",
            message: error.message,
          };
        }
      },
      {
        params: AuthModel.paramsEmployeeId,
        body: AuthModel.updateEmployeeBody,
        detail: {
          summary: "Update employee",
          tags: ["Auth", "Admin"],
          description: "Update employee information (Admin only)",
        },
      },
    )

    // DELETE /auth/employees/:id - Delete employee
    .delete(
      "/employees/:id",
      async ({ params, set }) => {
        try {
          await AuthService.deleteEmployee(params.id);

          return {
            success: true,
            message: "Employee deleted successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to delete employee",
            message: error.message,
          };
        }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
        detail: {
          summary: "Delete employee",
          tags: ["Auth", "Admin"],
          description: "Delete (deactivate) employee (Admin only)",
        },
      },
    )

    // GET /auth/permissions - Get all permissions
    .get(
      "/permissions",
      async ({ set }) => {
        try {
          const permissions = await AuthService.getAllPermissions();

          return {
            success: true,
            permissions,
            count: permissions.length,
          };
        } catch (error: any) {
          set.status = 500;
          return {
            success: false,
            error: "Failed to get permissions",
            message: error.message,
          };
        }
      },
      {
        detail: {
          summary: "Get all permissions",
          tags: ["Auth", "Admin"],
          description: "Get list of all permissions (Admin only)",
        },
      },
    )

    // POST /auth/permissions/:role - Update permissions for a role
    .post(
      "/permissions/:role",
      async ({ params, body, set }) => {
        try {
          await AuthService.updateRolePermissions(
            params.role,
            body.permission_ids,
          );

          return {
            success: true,
            message: "Role permissions updated successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to update role permissions",
            message: error.message,
          };
        }
      },
      {
        body: t.Object({
          role: t.Union([
            t.Literal("admin"),
            t.Literal("cashier"),
            t.Literal("kitchen"),
            t.Literal("staff"),
          ]),
          permission_ids: t.Array(t.String()),
        }),
        detail: {
          summary: "Update role permissions",
          tags: ["Auth", "Admin"],
          description: "Update permissions for a role (Admin only)",
        },
      },
    )

    // POST /auth/permissions - Create new permission
    .post(
      "/permissions",
      async ({ body, set }) => {
        try {
          const permission = await AuthService.createPermission(body);

          set.status = 201;
          return {
            success: true,
            permission,
            message: "Permission created successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to create permission",
            message: error.message,
          };
        }
      },
      {
        body: AuthModel.createPermissionBody,
        detail: {
          summary: "Create new permission",
          tags: ["Auth", "Admin"],
          description: "Create a new permission (Admin only)",
        },
      },
    )

    // PUT /auth/permissions/:id - Update permission
    .put(
      "/permissions/:id",
      async ({ params, body, set }) => {
        try {
          const permission = await AuthService.updatePermission(params.id, body);

          return {
            success: true,
            permission,
            message: "Permission updated successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to update permission",
            message: error.message,
          };
        }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
        body: AuthModel.updatePermissionBody,
        detail: {
          summary: "Update permission",
          tags: ["Auth", "Admin"],
          description: "Update a permission (Admin only)",
        },
      },
    )

    // DELETE /auth/permissions/:id - Delete permission
    .delete(
      "/permissions/:id",
      async ({ params, set }) => {
        try {
          await AuthService.deletePermission(params.id);

          return {
            success: true,
            message: "Permission deleted successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to delete permission",
            message: error.message,
          };
        }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
        detail: {
          summary: "Delete permission",
          tags: ["Auth", "Admin"],
          description: "Delete a permission (Admin only)",
        },
      },
    )

    // POST /auth/dynamic-roles - Create new dynamic role
    .post(
      "/dynamic-roles",
      async ({ body, set }) => {
        try {
          const role = await AuthService.createDynamicRole(body);

          set.status = 201;
          return {
            success: true,
            role,
            message: "Dynamic role created successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to create dynamic role",
            message: error.message,
          };
        }
      },
      {
        body: t.Object({
          role_name: t.String(),
          description: t.String(),
        }),
        detail: {
          summary: "Create new dynamic role",
          tags: ["Auth", "Admin"],
          description: "Create a new dynamic role (Admin only)",
        },
      },
    )

    // PUT /auth/dynamic-roles/:id - Update dynamic role
    .put(
      "/dynamic-roles/:id",
      async ({ params, body, set }) => {
        try {
          const role = await AuthService.updateDynamicRole(params.id, body);

          return {
            success: true,
            role,
            message: "Dynamic role updated successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to update dynamic role",
            message: error.message,
          };
        }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
        body: t.Object({
          role_name: t.String(),
          description: t.String(),
        }),
        detail: {
          summary: "Update dynamic role",
          tags: ["Auth", "Admin"],
          description: "Update a dynamic role (Admin only)",
        },
      },
    )

    // DELETE /auth/dynamic-roles/:id - Delete dynamic role
    .delete(
      "/dynamic-roles/:id",
      async ({ params, set }) => {
        try {
          await AuthService.deleteDynamicRole(params.id);

          return {
            success: true,
            message: "Dynamic role deleted successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to delete dynamic role",
            message: error.message,
          };
        }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
        detail: {
          summary: "Delete dynamic role",
          tags: ["Auth", "Admin"],
          description: "Delete a dynamic role (Admin only)",
        },
      },
    )

    // GET /auth/dynamic-permissions - Get all dynamic permissions
    .get(
      "/dynamic-permissions",
      async ({ set }) => {
        try {
          const permissions = await AuthService.getAllDynamicPermissions();

          return {
            success: true,
            permissions,
            count: permissions.length,
          };
        } catch (error: any) {
          set.status = 500;
          return {
            success: false,
            error: "Failed to get dynamic permissions",
            message: error.message,
          };
        }
      },
      {
        detail: {
          summary: "Get all dynamic permissions",
          tags: ["Auth", "Admin"],
          description: "Get list of all dynamic permissions (Admin only)",
        },
      },
    )

    // POST /auth/dynamic-permissions - Create new dynamic permission
    .post(
      "/dynamic-permissions",
      async ({ body, set }) => {
        try {
          const permission = await AuthService.createDynamicPermission(body);

          set.status = 201;
          return {
            success: true,
            permission,
            message: "Dynamic permission created successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to create dynamic permission",
            message: error.message,
          };
        }
      },
      {
        body: t.Object({
          permission_name: t.String(),
          permission_identifier: t.String(),
          description: t.String(),
          category: t.String(),
        }),
        detail: {
          summary: "Create new dynamic permission",
          tags: ["Auth", "Admin"],
          description: "Create a new dynamic permission (Admin only)",
        },
      },
    )

    // PUT /auth/dynamic-permissions/:id - Update dynamic permission
    .put(
      "/dynamic-permissions/:id",
      async ({ params, body, set }) => {
        try {
          const permission = await AuthService.updateDynamicPermission(
            params.id,
            body,
          );

          return {
            success: true,
            permission,
            message: "Dynamic permission updated successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to update dynamic permission",
            message: error.message,
          };
        }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
        body: t.Object({
          permission_name: t.String(),
          permission_identifier: t.String(),
          description: t.String(),
          category: t.String(),
        }),
        detail: {
          summary: "Update dynamic permission",
          tags: ["Auth", "Admin"],
          description: "Update a dynamic permission (Admin only)",
        },
      },
    )

    // DELETE /auth/dynamic-permissions/:id - Delete dynamic permission
    .delete(
      "/dynamic-permissions/:id",
      async ({ params, set }) => {
        try {
          await AuthService.deleteDynamicPermission(params.id);

          return {
            success: true,
            message: "Dynamic permission deleted successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to delete dynamic permission",
            message: error.message,
          };
        }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
        detail: {
          summary: "Delete dynamic permission",
          tags: ["Auth", "Admin"],
          description: "Delete a dynamic permission (Admin only)",
        },
      },
    )

    // POST /auth/user-dynamic-roles/assign - Assign dynamic role to user
    .post(
      "/user-dynamic-roles/assign",
      async ({ body, set }) => {
        try {
          await AuthService.assignDynamicRole(body.user_id, body.role_id);

          return {
            success: true,
            message: "Dynamic role assigned successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to assign dynamic role",
            message: error.message,
          };
        }
      },
      {
        body: t.Object({
          user_id: t.String(),
          role_id: t.String(),
        }),
        detail: {
          summary: "Assign dynamic role to user",
          tags: ["Auth", "Admin"],
          description: "Assign a dynamic role to a user (Admin only)",
        },
      },
    )

    // POST /auth/user-dynamic-roles/remove - Remove dynamic role from user
    .post(
      "/user-dynamic-roles/remove",
      async ({ body, set }) => {
        try {
          await AuthService.removeDynamicRole(body.user_id, body.role_id);

          return {
            success: true,
            message: "Dynamic role removed successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to remove dynamic role",
            message: error.message,
          };
        }
      },
      {
        body: t.Object({
          user_id: t.String(),
          role_id: t.String(),
        }),
        detail: {
          summary: "Remove dynamic role from user",
          tags: ["Auth", "Admin"],
          description: "Remove a dynamic role from a user (Admin only)",
        },
      },
    )

    // PUT /auth/dynamic-roles/:id/permissions - Update permissions for a dynamic role
    .put(
      "/dynamic-roles/:id/permissions",
      async ({ params, body, set }) => {
        try {
          await AuthService.updateDynamicRolePermissions(
            params.id,
            body.permission_ids,
          );

          return {
            success: true,
            message: "Role permissions updated successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to update role permissions",
            message: error.message,
          };
        }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
        body: t.Object({
          permission_ids: t.Array(t.String()),
        }),
        detail: {
          summary: "Update permissions for a dynamic role",
          tags: ["Auth", "Admin"],
          description:
            "Update permissions for a specific dynamic role (Admin only)",
        },
      },
    )

    // POST /auth/dynamic-roles/:id/permissions - Add a permission to a dynamic role
    .post(
      "/dynamic-roles/:id/permissions",
      async ({ params, body, set }) => {
        try {
          await AuthService.addPermissionToRole(params.id, body.permission_id);

          return {
            success: true,
            message: "Permission added to role successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to add permission to role",
            message: error.message,
          };
        }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
        body: t.Object({
          permission_id: t.String(),
        }),
        detail: {
          summary: "Add permission to dynamic role",
          tags: ["Auth", "Admin"],
          description: "Add a permission to a specific dynamic role (Admin only)",
        },
      },
    )

    // DELETE /auth/dynamic-roles/:id/permissions/:permissionId - Remove a permission from a dynamic role
    .delete(
      "/dynamic-roles/:id/permissions/:permissionId",
      async ({ params, set }) => {
        try {
          await AuthService.removePermissionFromRole(
            params.id,
            params.permissionId,
          );

          return {
            success: true,
            message: "Permission removed from role successfully",
          };
        } catch (error: any) {
          set.status = 400;
          return {
            success: false,
            error: "Failed to remove permission from role",
            message: error.message,
          };
        }
      },
      {
        params: t.Object({
          id: t.String(),
          permissionId: t.String(),
        }),
        detail: {
          summary: "Remove permission from dynamic role",
          tags: ["Auth", "Admin"],
          description:
            "Remove a permission from a specific dynamic role (Admin only)",
        },
      },
    )

    // GET /auth/user-dynamic-roles/permissions - Get all role-permissions mappings
    .get(
      "/user-dynamic-roles/permissions",
      async ({ set }) => {
        try {
          const rolePermissions = await AuthService.getAllRolePermissions();

          return {
            success: true,
            rolePermissions,
            count: rolePermissions.length,
          };
        } catch (error: any) {
          set.status = 500;
          return {
            success: false,
            error: "Failed to get all role permissions",
            message: error.message,
          };
        }
      },
      {
        detail: {
          summary: "Get all dynamic role permissions",
          tags: ["Auth", "Admin"],
          description: "Get list of all role-permissions mappings (Admin only)",
        },
      },
    )
  );
