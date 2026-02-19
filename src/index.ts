// 1derland POS System - Main Entry Point
import { app } from "./app";
import { env } from "./config/env";
import { websocketHandlers } from "./routes/websocket";
import prisma from "./lib/prisma";

// Start server
app.listen({
  port: env.PORT,
  websocket: {
    open: websocketHandlers.open,
    message: websocketHandlers.message,
    close: websocketHandlers.close,
  },
});

console.log("\n🚀 1derland POS System Starting...\n");
console.log(
  `📍 Server running at: http://${app.server?.hostname}:${app.server?.port}`,
);
console.log(
  `🎨 Frontend (React): http://${app.server?.hostname}:${app.server?.port}/`,
);
console.log(
  `🔌 API Endpoint: http://${app.server?.hostname}:${app.server?.port}/api`,
);
console.log(
  `📚 API Documentation: http://${app.server?.hostname}:${app.server?.port}/docs`,
);
console.log(`🌍 Environment: ${env.NODE_ENV}`);
console.log(`💾 Database: ${env.DATABASE_URL.split("@")[1] || "Connected"}\n`);

// Test database connection on startup
prisma.$connect().then(() => {
  console.log("✅ Database connected successfully");
}).catch((error) => {
  console.error("⚠️  WARNING: Database connection failed!", error);
  console.error("Please check your DATABASE_URL in .env file");
});

// Handle graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n\n👋 Shutting down gracefully...");
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n\n👋 Shutting down gracefully...");
  process.exit(0);
});

