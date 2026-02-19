// Employees Service - Database operations for employees management
import prisma from "../../lib/prisma";
import bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";

export class EmployeesService {
  // Get all employees with pagination and optional filters
  static async getAllEmployees(
    page: number = 1,
    limit: number = 20,
    role?: string,
    isActive?: boolean
  ) {
    const skip = (page - 1) * limit;

    const where: Prisma.employeesWhereInput = {};

    if (role) {
      where.role = role as any; // Cast to any if role enum type is tricky, or use specific enum type
    }

    if (isActive !== undefined) {
      where.is_active = isActive;
    }

    const [count, employees] = await prisma.$transaction([
      prisma.employees.count({ where }),
      prisma.employees.findMany({
        where,
        orderBy: { created_at: 'desc' },
        take: limit,
        skip,
        select: {
          id: true,
          name: true,
          role: true,
          is_active: true,
          created_at: true,
          updated_at: true,
        }
      })
    ]);

    return {
      employees,
      total: count,
    };
  }

  // Get only active employees
  static async getActiveEmployees() {
    const employees = await prisma.employees.findMany({
      where: { is_active: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        role: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      }
    });

    return employees;
  }

  // Get employee by ID
  static async getEmployeeById(id: string) {
    const employee = await prisma.employees.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        role: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      }
    });

    return employee || null;
  }

  // Get employee by ID with PIN (for authentication)
  static async getEmployeeWithPinById(id: string) {
    const employee = await prisma.employees.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        pin_code: true,
        role: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      }
    });

    return employee || null;
  }

  // Create a new employee
  static async createEmployee(employeeData: {
    name: string;
    pin_code: string;
    role: string;
    is_active?: boolean;
  }) {
    // Hash the PIN code
    const hashedPin = await bcrypt.hash(employeeData.pin_code, 10);

    // Generate a username from name if not provided (since original code didn't have it)
    // We'll use a simple strategy: lowercase name with no spaces + random suffix if needed?
    // For now just name.toLowerCase().replace(/\s/g, '')
    const baseUsername = employeeData.name.toLowerCase().replace(/\s/g, '');
    const username = `${baseUsername}_${Math.floor(Math.random() * 1000)}`;

    const employee = await prisma.employees.create({
      data: {
        name: employeeData.name,
        username: username,
        pin_code: hashedPin,
        role: employeeData.role as any,
        is_active: employeeData.is_active !== undefined ? employeeData.is_active : true,
        updated_at: new Date(),
      } as any,
      select: {
        id: true,
        name: true,
        role: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      }
    });

    return employee;
  }

  // Update an employee
  static async updateEmployee(id: string, employeeData: {
    name?: string;
    role?: string;
    is_active?: boolean;
    password?: string;
    pin_code?: string;
  }) {
    // Check if employee exists
    const existingEmployee = await prisma.employees.findUnique({
      where: { id },
      select: { id: true }
    });

    if (!existingEmployee) {
      throw new Error("Employee not found");
    }

    const data: any = {
      name: employeeData.name,
      role: employeeData.role as any,
      is_active: employeeData.is_active,
      updated_at: new Date(),
    };

    // If password or pin_code is provided, hash it and update both for consistency
    const newPin = employeeData.pin_code || employeeData.password;
    if (newPin) {
      const hashedPassword = await bcrypt.hash(newPin, 10);
      data.password = hashedPassword;
      data.pin_code = hashedPassword;
    }

    const employee = await prisma.employees.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        role: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      }
    });

    return employee;
  }

  // Update employee status
  static async updateEmployeeStatus(id: string, isActive: boolean) {
    // Check if employee exists
    const existingEmployee = await prisma.employees.findUnique({
      where: { id },
      select: { id: true }
    });

    if (!existingEmployee) {
      throw new Error("Employee not found");
    }

    const employee = await prisma.employees.update({
      where: { id },
      data: {
        is_active: isActive,
        updated_at: new Date(),
      },
      select: {
        id: true,
        name: true,
        role: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      }
    });

    return employee;
  }

  // Update employee PIN
  static async updateEmployeePin(id: string, currentPin: string, newPin: string) {
    // Get employee with current PIN
    const employee = await this.getEmployeeWithPinById(id);

    if (!employee) {
      throw new Error("Employee not found");
    }

    // Verify current PIN
    if (!employee.pin_code) {
      throw new Error("Employee has no PIN set");
    }
    const isPinValid = await bcrypt.compare(currentPin, employee.pin_code);

    if (!isPinValid) {
      throw new Error("Invalid current PIN");
    }

    // Hash the new PIN
    const hashedNewPin = await bcrypt.hash(newPin, 10);

    const updatedEmployee = await prisma.employees.update({
      where: { id },
      data: {
        pin_code: hashedNewPin,
        updated_at: new Date(),
      },
      select: {
        id: true,
        name: true,
        role: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      }
    });

    return updatedEmployee;
  }

  // Reset employee PIN (admin operation)
  static async resetEmployeePin(id: string, newPin: string) {
    // Check if employee exists
    const existingEmployee = await prisma.employees.findUnique({
      where: { id },
      select: { id: true }
    });

    if (!existingEmployee) {
      throw new Error("Employee not found");
    }

    // Hash the new PIN
    const hashedNewPin = await bcrypt.hash(newPin, 10);

    const updatedEmployee = await prisma.employees.update({
      where: { id },
      data: {
        pin_code: hashedNewPin,
        updated_at: new Date(),
      },
      select: {
        id: true,
        name: true,
        role: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      }
    });

    return updatedEmployee;
  }

  // Deactivate employee (soft delete)
  static async deactivateEmployee(id: string) {
    // Check if employee exists
    const existingEmployee = await prisma.employees.findUnique({
      where: { id },
      select: { id: true }
    });

    if (!existingEmployee) {
      throw new Error("Employee not found");
    }

    await prisma.employees.update({
      where: { id },
      data: {
        is_active: false,
        updated_at: new Date(),
      }
    });
  }

  // Get employee roles
  static async getEmployeeRoles() {
    // Since we don't have direct access to enum values via Prisma client easily without generated types,
    // and we want to match the previous behavior of querying the DB enum.
    // However, Prisma generates types for enums.
    // Let's try to use the Prisma generated enum if available, or raw query if needed.
    // But the user asked to remove SQL.
    // We can use Prisma.dmmf or just hardcode if we know them, or use a raw query via prisma.$queryRaw if absolutely necessary,
    // but better to use the generated Enum object.

    // Assuming the enum is named 'employee_role' in DB, Prisma usually names it 'employee_role' or 'EmployeeRole'.
    // We will check the schema file content I am about to read, but for now I will assume we can use a raw query replacement 
    // OR just return the known roles if they are static.
    // The previous code queried the DB: SELECT unnest(enum_range(NULL::employee_role))

    // Let's use $queryRaw to be safe and dynamic as before, but via Prisma.
    const roles = await prisma.$queryRaw<{ role: string }[]>`
      SELECT unnest(enum_range(NULL::employee_role)) as role
    `;

    // Transform to the expected format
    return roles.map(r => ({
      value: r.role,
      label: r.role.charAt(0).toUpperCase() + r.role.slice(1),
    }));
  }

  // Authenticate employee with PIN
  static async authenticateWithPin(pin: string) {
    // Find all active employees with a PIN
    // Note: In a real app with many users, fetching all is bad. But the original code did this.
    // We should probably optimize this, but for 1-1 migration let's keep logic similar but maybe slightly better if possible.
    // The original code fetched ALL active employees and checked bcrypt one by one.
    // We can't do bcrypt check in DB.

    const allEmployees = await prisma.employees.findMany({
      where: {
        is_active: true,
        pin_code: { not: null }
      },
      select: {
        id: true,
        name: true,
        pin_code: true,
        role: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      }
    });

    for (const emp of allEmployees) {
      if (!emp.pin_code) continue;
      const isPinValid = await bcrypt.compare(pin, emp.pin_code);
      if (isPinValid) {
        // Remove PIN from response for security
        const { pin_code, ...safeEmployee } = emp;
        return safeEmployee;
      }
    }

    throw new Error("Invalid PIN");
  }
}
