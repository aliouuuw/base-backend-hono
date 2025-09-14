import { db } from "../config/database.js";
import { users, apiKeys, roles, userRoles } from "../shared/database/schema.js";
import bcrypt from "bcryptjs";
import { generateRandomString } from "../shared/utils/crypto.js";
import { RBACService } from "../shared/rbac/rbac-service.js";

async function seed() {
  console.log("Starting database seed...");

  try {
    // Ensure default roles exist
    console.log("Creating default roles...");
    await RBACService.ensureDefaultRoles();

    // Create admin user
    console.log("Creating admin user...");
    const adminPassword = await bcrypt.hash("admin123", 10);

    const [adminUser] = await db.insert(users).values({
      email: "admin@example.com",
      hashedPassword: adminPassword,
      name: "Admin User",
      emailVerified: true,
    }).returning();

    // Assign admin role
    const adminRole = await RBACService.getRoleByName("admin");
    if (adminRole) {
      await RBACService.assignRoleToUser(adminUser.id, adminRole.id);
    }

    console.log("Created admin user:", adminUser.email);
    console.log("Admin login: admin@example.com / admin123");

    // Create a test user
    const hashedPassword = await bcrypt.hash("password123", 10);

    const [testUser] = await db.insert(users).values({
      email: "test@example.com",
      hashedPassword,
      name: "Test User",
      emailVerified: true,
    }).returning();

    // Assign default user role
    await RBACService.assignDefaultRoleToUser(testUser.id);

    console.log("Created test user:", testUser.email);
    console.log("Test login: test@example.com / password123");

    // Create a test API key
    const apiKey = generateRandomString(32);
    await db.insert(apiKeys).values({
      userId: testUser.id,
      name: "Test API Key",
      key: apiKey,
    });

    console.log("Created test API key:", apiKey);
    console.log("Seed completed successfully!");

  } catch (error) {
    console.error("Seed failed:", error);
    process.exit(1);
  }
}

seed();


