import { Hono } from "hono";
import { AuthHandlers } from "./handlers.js";
import { requireAuth } from "../../middleware/auth.js";
import { requireAdmin } from "../../middleware/rbac.js";

const auth = new Hono();

// Public routes
auth.post("/signup", AuthHandlers.signUp);
auth.post("/signin", AuthHandlers.signIn);
auth.post("/signout", AuthHandlers.signOut);

// Email verification routes (public)
auth.post("/verify-email", AuthHandlers.verifyEmail);
auth.post("/resend-verification", AuthHandlers.resendVerificationEmail);

// Password reset routes (public)
auth.post("/request-password-reset", AuthHandlers.requestPasswordReset);
auth.post("/reset-password", AuthHandlers.resetPassword);

// Protected routes
auth.get("/profile", requireAuth, AuthHandlers.getProfile);
auth.put("/profile", requireAuth, AuthHandlers.updateProfile);
auth.put("/change-password", requireAuth, AuthHandlers.changePassword);

// API key routes
auth.post("/api-keys", requireAuth, AuthHandlers.createApiKey);
auth.delete("/api-keys", requireAuth, AuthHandlers.revokeApiKey);

// Admin-only routes (example - extend as needed)
auth.get("/admin/users", requireAdmin, async (c) => {
  // This would be implemented to list users for admin
  return c.json({ success: true, data: { message: "Admin users endpoint" } });
});

export { auth };


