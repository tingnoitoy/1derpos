// Employees Controller - HTTP routing and validation
import { Elysia, t } from "elysia";
import { EmployeesService } from "./service";
import { authMiddleware } from "../../middleware/auth";
import { EmployeesModel } from "./model";

export const employees = new Elysia({ prefix: "/employees" })
  .use(authMiddleware) // Protect all employee routes

  // GET /employees - Get all employees
  .get(
    "/",
    async ({ query, set }) => {
      try {
        const { page, limit, role, isActive } = query as any;
        const pageNum = page ? parseInt(page) : 1;
        const limitNum = limit ? parseInt(limit) : 20;
        const roleFilter = role || undefined;
        const activeFilter = isActive !== undefined ? isActive === "true" : undefined;

        const result = await EmployeesService.getAllEmployees(
          pageNum,
          limitNum,
          roleFilter,
          activeFilter
        );

        return {
          success: true,
          data: result.employees,
          count: result.employees.length,
          total: result.total,
          page: pageNum,
          limit: limitNum,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch employees",
          message: error.message,
        };
      }
    },
    {
      query: t.Object({
        page: t.Optional(t.String()),
        limit: t.Optional(t.String()),
        role: t.Optional(t.Union([
          t.Literal("admin"),
          t.Literal("cashier"),
          t.Literal("staff")
        ])),
        isActive: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get All Employees",
        tags: ["Employees"],
        description: "Get all employees with pagination and filtering",
      },
    },
  )

  // GET /employees/active - Get only active employees
  .get(
    "/active",
    async ({ set }) => {
      try {
        const employees = await EmployeesService.getActiveEmployees();

        return {
          success: true,
          data: employees,
          count: employees.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch active employees",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get Active Employees",
        tags: ["Employees"],
        description: "Get only employees that are currently active",
      },
    },
  )

  // GET /employees/:id - Get employee by ID
  .get(
    "/:id",
    async ({ params, set }) => {
      try {
        const employee = await EmployeesService.getEmployeeById(params.id as string);

        if (!employee) {
          set.status = 404;
          return {
            success: false,
            error: "Employee not found",
            message: "Employee with specified ID does not exist",
          };
        }

        return {
          success: true,
          data: employee,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch employee",
          message: error.message,
        };
      }
    },
    {
      params: EmployeesModel.employeeIdParam,
      detail: {
        summary: "Get Employee by ID",
        tags: ["Employees"],
        description: "Get a specific employee by their ID",
      },
    },
  )

  // POST /employees - Create a new employee
  .post(
    "/",
    async ({ body, set }) => {
      try {
        const employee = await EmployeesService.createEmployee(body as any);

        set.status = 201;
        return {
          success: true,
          data: employee,
          message: "Employee created successfully",
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to create employee",
          message: error.message,
        };
      }
    },
    {
      body: EmployeesModel.createEmployeeBody,
      detail: {
        summary: "Create Employee",
        tags: ["Employees"],
        description: "Create a new employee",
      },
    },
  )

  // PATCH /employees/:id - Update employee
  .patch(
    "/:id",
    async ({ params, body, set }) => {
      try {
        const employee = await EmployeesService.updateEmployee(
          params.id as string,
          body as any
        );

        return {
          success: true,
          data: employee,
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
      params: EmployeesModel.employeeIdParam,
      body: EmployeesModel.updateEmployeeBody,
      detail: {
        summary: "Update Employee",
        tags: ["Employees"],
        description: "Update employee information",
      },
    },
  )

  // PATCH /employees/:id/status - Update employee status
  .patch(
    "/:id/status",
    async ({ params, body, set }) => {
      try {
        const employee = await EmployeesService.updateEmployeeStatus(
          params.id as string,
          (body as any).is_active
        );

        return {
          success: true,
          data: employee,
          message: "Employee status updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to update employee status",
          message: error.message,
        };
      }
    },
    {
      params: EmployeesModel.employeeIdParam,
      body: EmployeesModel.updateEmployeeStatusBody,
      detail: {
        summary: "Update Employee Status",
        tags: ["Employees"],
        description: "Update employee active status (activate/deactivate)",
      },
    },
  )

  // POST /employees/:id/reset-pin - Reset employee PIN
  .post(
    "/:id/reset-pin",
    async ({ params, body, set }) => {
      try {
        const { currentPin, newPin } = body as any;

        const employee = await EmployeesService.resetEmployeePin(
          params.id as string,
          newPin
        );

        return {
          success: true,
          data: employee,
          message: "PIN reset successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to reset PIN",
          message: error.message,
        };
      }
    },
    {
      params: EmployeesModel.employeeIdParam,
      body: EmployeesModel.resetPinBody,
      detail: {
        summary: "Reset Employee PIN",
        tags: ["Employees"],
        description: "Reset an employee's PIN code",
      },
    },
  )

  // DELETE /employees/:id - Delete employee (soft delete by deactivating)
  .delete(
    "/:id",
    async ({ params, set }) => {
      try {
        await EmployeesService.deactivateEmployee(params.id as string);

        return {
          success: true,
          message: "Employee deactivated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to deactivate employee",
          message: error.message,
        };
      }
    },
    {
      params: EmployeesModel.employeeIdParam,
      detail: {
        summary: "Deactivate Employee",
        tags: ["Employees"],
        description: "Deactivate an employee (soft delete)",
      },
    },
  );
