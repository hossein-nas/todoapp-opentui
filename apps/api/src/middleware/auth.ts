import { createMiddleware } from "hono/factory";
import { createClient } from "@openauthjs/openauth/client";
import { createSubjects } from "@openauthjs/openauth";
import { object, string } from "valibot";
import { db } from "../db";
import { users } from "../db/schema";
import { eq } from "drizzle-orm";

const subjects = createSubjects({
  user: object({
    id: string(),
    email: string(),
  }),
});

const client = createClient({
  clientID: "api-backend",
  issuer: process.env.OPENAUTH_ISSUER || "http://localhost:3002",
});

declare module "hono" {
  interface ContextVariableMap {
    user: { id: string; email: string };
  }
}

export const authMiddleware = createMiddleware(async (c, next) => {
  const authHeader = c.req.header("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized: Missing token" }, 401);
  }
  const token = authHeader.split(" ")[1];

  try {
    const verified = await client.verify(subjects, token);
    if (verified.err) {
      return c.json({ error: "Unauthorized: Invalid or expired token" }, 401);
    }

    if (verified.subject.type !== "user") {
      return c.json({ error: "Unauthorized: Invalid subject" }, 401);
    }

    const { id, email } = verified.subject.properties;

    let user = await db.query.users.findFirst({ where: eq(users.id, id) });
    if (!user) {
      await db.insert(users).values({ id, email });
      user = { id, email, createdAt: new Date() };
    }

    c.set("user", { id, email });
    await next();
  } catch {
    return c.json({ error: "Unauthorized: Invalid or expired token" }, 401);
  }
});
