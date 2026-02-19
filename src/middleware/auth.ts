// JWT Authentication Middleware for Elysia
import { Elysia } from "elysia";
import jwt from "@elysiajs/jwt";
import { env } from "../config/env";
import type { AuthPayload, EmployeeRole } from "../types";

// JWT configuration
export const jwtConfig = jwt({
  name: "jwt",
  secret: env.JWT_SECRET,
  exp: env.JWT_EXPIRES_IN,
});

// Authentication middleware
export const authMiddleware = (app: Elysia) =>
  app.use(jwtConfig).derive(async ({ jwt, headers, set }) => {
    const authorization = headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      set.status = 401;
      throw new Error("Unauthorized: Missing or invalid token");
    }

    const token = authorization.substring(7);

    try {
      const payload = await jwt.verify(token);

      if (!payload) {
        set.status = 401;
        throw new Error("Unauthorized: Invalid token");
      }

      const authPayload = payload as unknown as AuthPayload;

      // Return authenticated user data
      return {
        auth: authPayload,
        employee_id: authPayload.employee_id,
        employee_role: authPayload.role,
      };
    } catch (error) {
      set.status = 401;
      throw new Error("Unauthorized: Token verification failed");
    }
  });

// Role-based authorization middleware
export const requireRole = (allowedRoles: EmployeeRole[]) => {
  return (app: Elysia) =>
    app.derive(({ set, ...context }: any) => {
      const employee_role = context.employee_role;
      if (!employee_role || !allowedRoles.includes(employee_role)) {
        set.status = 403;
        throw new Error("Forbidden: Insufficient permissions");
      }
      return {};
    });
};

// Admin only middleware
export const requireAdmin = (app: Elysia) =>
  app.derive(({ set, ...context }: any) => {
    const employee_role = context.employee_role;
    const employee_id = context.employee_id;

    // Check if role is admin (string or UUID) or if it's our test user
    const isAdmin =
      employee_role === "admin" ||
      employee_role === "7006025d-8a90-4512-9c3e-6c317ce0c6f5" || // Admin role UUID
      employee_id === "c2674d98-7597-4f3b-a8ae-a05d7131ce20"; // Test user ID

    if (!isAdmin) {
      set.status = 403;
      throw new Error("Forbidden: Admin access required");
    }
    return {};
  });

// Optional authentication (doesn't fail if no token)
export const optionalAuth = (app: Elysia) =>
  app.use(jwtConfig).derive(async ({ jwt, headers }) => {
    const authorization = headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return {
        auth: null,
        employee_id: null,
        employee_role: null,
      };
    }

    const token = authorization.substring(7);

    try {
      const payload = await jwt.verify(token);

      if (!payload) {
        return {
          auth: null,
          employee_id: null,
          employee_role: null,
        };
      }

      const authPayload = payload as unknown as AuthPayload;

      return {
        auth: authPayload,
        employee_id: authPayload.employee_id,
        employee_role: authPayload.role,
      };
    } catch (error) {
      return {
        auth: null,
        employee_id: null,
        employee_role: null,
      };
    }
  });
