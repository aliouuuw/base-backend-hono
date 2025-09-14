import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

// Middleware
import { authMiddleware } from "./middleware/auth.js";
import { requestLogger } from "./middleware/request-logger.js";
import { errorHandler } from "./middleware/error-handler.js";

// Routes
import { auth } from "./domains/auth/routes.js";
import { health } from "./domains/health/routes.js";

// Logger
import { Logger } from "./shared/utils/logger.js";

const app = new Hono();

// Global middleware
app.use("*", cors({
  origin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000", "http://localhost:5173"],
  credentials: true,
}));

app.use("*", logger());
app.use("*", requestLogger);
app.use("*", authMiddleware);

// Error handler
app.onError(errorHandler);

// Health checks (not behind /api/v1 for load balancer access)
app.route("/health", health);

// API v1 routes
const api = new Hono();
api.route("/auth", auth);

app.route("/api/v1", api);

// Root endpoint
app.get("/", (c) => {
  return c.json({
    success: true,
    data: {
      message: "Base Backend API",
      version: "1.0.0",
      timestamp: new Date().toISOString(),
      endpoints: {
        health: "/health",
        api: "/api/v1",
        auth: "/api/v1/auth",
      }
    }
  });
});

// 404 handler
app.notFound((c) => {
  return c.json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "The requested resource was not found",
    }
  }, 404);
});

// Start server
const port = process.env.PORT ? parseInt(process.env.PORT) : 3000;

Logger.info(`🚀 Server starting on port ${port}`);
Logger.info(`📚 API Documentation: http://localhost:${port}/`);
Logger.info(`❤️  Health Check: http://localhost:${port}/health`);

export default {
  port,
  fetch: app.fetch,
};
