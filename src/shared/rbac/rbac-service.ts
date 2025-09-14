import { db } from "../../config/database.js";
import { roles, userRoles, users } from "../database/schema.js";
import { eq, and, inArray } from "drizzle-orm";

export type Permission = string;
export type RoleName = "admin" | "user" | "moderator";

export class RBACService {
  // Predefined permissions
  static readonly PERMISSIONS = {
    // User management
    CREATE_USER: "create_user",
    READ_USER: "read_user",
    UPDATE_USER: "update_user",
    DELETE_USER: "delete_user",

    // Role management
    MANAGE_ROLES: "manage_roles",
    ASSIGN_ROLES: "assign_roles",

    // API key management
    MANAGE_API_KEYS: "manage_api_keys",

    // System
    VIEW_AUDIT_LOGS: "view_audit_logs",
    MANAGE_SYSTEM: "manage_system",
  } as const;

  // Predefined roles with their permissions
  static readonly ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
    admin: Object.values(RBACService.PERMISSIONS),
    moderator: [
      RBACService.PERMISSIONS.READ_USER,
      RBACService.PERMISSIONS.UPDATE_USER,
      RBACService.PERMISSIONS.VIEW_AUDIT_LOGS,
    ],
    user: [
      RBACService.PERMISSIONS.READ_USER,
      RBACService.PERMISSIONS.UPDATE_USER,
      RBACService.PERMISSIONS.MANAGE_API_KEYS,
    ],
  };

  static async createRole(name: RoleName, description?: string): Promise<string | null> {
    try {
      const permissions = JSON.stringify(this.ROLE_PERMISSIONS[name]);

      const [role] = await db.insert(roles).values({
        name,
        description,
        permissions,
      }).returning();

      return role.id;
    } catch (error) {
      console.error("Failed to create role:", error);
      return null;
    }
  }

  static async getUserRoles(userId: string): Promise<RoleName[]> {
    try {
      const userRoleRecords = await db
        .select({
          roleName: roles.name,
        })
        .from(userRoles)
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .where(eq(userRoles.userId, userId));

      return userRoleRecords.map(record => record.roleName as RoleName);
    } catch (error) {
      console.error("Failed to get user roles:", error);
      return [];
    }
  }

  static async getUserPermissions(userId: string): Promise<Permission[]> {
    try {
      const userRoleRecords = await db
        .select({
          permissions: roles.permissions,
        })
        .from(userRoles)
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .where(eq(userRoles.userId, userId));

      const allPermissions = new Set<Permission>();

      for (const record of userRoleRecords) {
        if (record.permissions) {
          const rolePermissions = JSON.parse(record.permissions) as Permission[];
          rolePermissions.forEach(permission => allPermissions.add(permission));
        }
      }

      return Array.from(allPermissions);
    } catch (error) {
      console.error("Failed to get user permissions:", error);
      return [];
    }
  }

  static async assignRoleToUser(userId: string, roleId: string, assignedBy?: string): Promise<boolean> {
    try {
      await db.insert(userRoles).values({
        userId,
        roleId,
        assignedBy,
      });

      return true;
    } catch (error) {
      console.error("Failed to assign role to user:", error);
      return false;
    }
  }

  static async removeRoleFromUser(userId: string, roleId: string): Promise<boolean> {
    try {
      await db
        .delete(userRoles)
        .where(
          and(
            eq(userRoles.userId, userId),
            eq(userRoles.roleId, roleId)
          )
        );

      return true;
    } catch (error) {
      console.error("Failed to remove role from user:", error);
      return false;
    }
  }

  static async hasPermission(userId: string, permission: Permission): Promise<boolean> {
    const userPermissions = await this.getUserPermissions(userId);
    return userPermissions.includes(permission);
  }

  static async hasRole(userId: string, roleName: RoleName): Promise<boolean> {
    const userRoles = await this.getUserRoles(userId);
    return userRoles.includes(roleName);
  }

  static async hasAnyRole(userId: string, roleNames: RoleName[]): Promise<boolean> {
    const userRoles = await this.getUserRoles(userId);
    return roleNames.some(role => userRoles.includes(role));
  }

  static async hasAllRoles(userId: string, roleNames: RoleName[]): Promise<boolean> {
    const userRoles = await this.getUserRoles(userId);
    return roleNames.every(role => userRoles.includes(role));
  }

  static async getRoleByName(name: RoleName) {
    try {
      const [role] = await db
        .select()
        .from(roles)
        .where(eq(roles.name, name))
        .limit(1);

      return role || null;
    } catch (error) {
      console.error("Failed to get role by name:", error);
      return null;
    }
  }

  static async ensureDefaultRoles(): Promise<void> {
    for (const roleName of Object.keys(this.ROLE_PERMISSIONS) as RoleName[]) {
      const existingRole = await this.getRoleByName(roleName);
      if (!existingRole) {
        await this.createRole(roleName, `${roleName.charAt(0).toUpperCase() + roleName.slice(1)} role`);
      }
    }
  }

  static async assignDefaultRoleToUser(userId: string): Promise<boolean> {
    const userRole = await this.getRoleByName("user");
    if (!userRole) {
      console.error("Default 'user' role not found");
      return false;
    }

    return this.assignRoleToUser(userId, userRole.id);
  }
}

