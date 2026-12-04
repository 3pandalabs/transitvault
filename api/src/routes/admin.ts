import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { requireAuth } from "../auth/plugin.js";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { env } from "../env.js";
import { adminStats } from "../lib/stats.js";

// Admin stats (api/ROUTES.md "Admin"). There are no roles in TransitVault; this
// is a thin email allowlist (ADMIN_EMAILS) checked against the signed-in user's
// own email, so only the operators see platform and paid-help numbers.

async function isAdmin(userId: string): Promise<boolean> {
  if (!env.ADMIN_EMAILS.length) return false;
  const [u] = await db.select({ email: users.email }).from(users).where(eq(users.id, userId)).limit(1);
  return Boolean(u) && env.ADMIN_EMAILS.includes(u.email.trim().toLowerCase());
}

export async function adminRoutes(app: FastifyInstance) {
  app.get("/admin/stats", { preHandler: requireAuth }, async (req, reply) => {
    if (!(await isAdmin(req.userId!))) return reply.code(403).send({ error: "forbidden" });
    return adminStats();
  });
}
