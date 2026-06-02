import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";
import { authMiddleware } from "./middleware/auth";
import { db } from "./db";
import { todos, tags, todosTags } from "./db/schema";
import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";

const app = new Hono().basePath("/api");

app.use("*", cors());

app.get("/health", (c) => c.json({ status: "ok" }));

app.use("/*", authMiddleware);

app.get("/todos", async (c) => {
  const user = c.get("user");
  const allTodos = await db.query.todos.findMany({
    where: eq(todos.userId, user.id),
    with: { todoTags: { with: { tag: true } } },
  });
  return c.json(allTodos);
});

app.post("/todos", async (c) => {
  const user = c.get("user");
  const body = await c.req.json();
  const newTodoId = randomUUID();

  await db.insert(todos).values({
    id: newTodoId,
    userId: user.id,
    parentId: body.parentId || null,
    title: body.title,
    description: body.description || "",
    priority: body.priority || "medium",
    dueDate: body.dueDate ? new Date(body.dueDate) : null,
  });

  return c.json({ success: true, id: newTodoId });
});

app.get("/todos/:id", async (c) => {
  const user = c.get("user");
  const todoId = c.req.param("id");

  const todo = await db.query.todos.findFirst({
    where: and(eq(todos.id, todoId), eq(todos.userId, user.id)),
    with: { todoTags: { with: { tag: true } } },
  });

  if (!todo) return c.json({ error: "Not found" }, 404);
  return c.json(todo);
});

app.patch("/todos/:id", async (c) => {
  const user = c.get("user");
  const todoId = c.req.param("id");
  const body = await c.req.json();

  const target = await db.query.todos.findFirst({
    where: and(eq(todos.id, todoId), eq(todos.userId, user.id)),
  });
  if (!target) return c.json({ error: "Not found" }, 404);

  await db.update(todos)
    .set({
      title: body.title,
      description: body.description,
      completed: body.completed,
      priority: body.priority,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
    })
    .where(eq(todos.id, todoId));

  return c.json({ success: true });
});

app.delete("/todos/:id", async (c) => {
  const user = c.get("user");
  const todoId = c.req.param("id");

  const target = await db.query.todos.findFirst({
    where: and(eq(todos.id, todoId), eq(todos.userId, user.id)),
  });
  if (!target) return c.json({ error: "Not found" }, 404);

  await db.delete(todosTags).where(eq(todosTags.todoId, todoId));
  await db.delete(todos).where(eq(todos.id, todoId));

  return c.json({ success: true });
});

app.get("/tags", async (c) => {
  const user = c.get("user");
  const userTags = await db.query.tags.findMany({
    where: eq(tags.userId, user.id),
  });
  return c.json(userTags);
});

app.post("/tags", async (c) => {
  const user = c.get("user");
  const body = await c.req.json();
  const newTagId = randomUUID();

  await db.insert(tags).values({
    id: newTagId,
    userId: user.id,
    name: body.name,
    color: body.color || "#3b82f6",
  });

  return c.json({ success: true, id: newTagId });
});

app.delete("/tags/:id", async (c) => {
  const user = c.get("user");
  const tagId = c.req.param("id");

  const target = await db.query.tags.findFirst({
    where: and(eq(tags.id, tagId), eq(tags.userId, user.id)),
  });
  if (!target) return c.json({ error: "Not found" }, 404);

  await db.delete(todosTags).where(eq(todosTags.tagId, tagId));
  await db.delete(tags).where(eq(tags.id, tagId));

  return c.json({ success: true });
});

app.post("/todos/:id/tags/:tagId", async (c) => {
  const user = c.get("user");
  const todoId = c.req.param("id");
  const tagId = c.req.param("tagId");

  const todo = await db.query.todos.findFirst({
    where: and(eq(todos.id, todoId), eq(todos.userId, user.id)),
  });
  if (!todo) return c.json({ error: "Todo not found" }, 404);

  const tag = await db.query.tags.findFirst({
    where: and(eq(tags.id, tagId), eq(tags.userId, user.id)),
  });
  if (!tag) return c.json({ error: "Tag not found" }, 404);

  await db.insert(todosTags).values({ todoId, tagId }).onConflictDoNothing();
  return c.json({ success: true });
});

app.delete("/todos/:id/tags/:tagId", async (c) => {
  const todoId = c.req.param("id");
  const tagId = c.req.param("tagId");

  await db.delete(todosTags)
    .where(and(eq(todosTags.todoId, todoId), eq(todosTags.tagId, tagId)));

  return c.json({ success: true });
});

export type AppType = typeof app;

const port = Number(process.env.API_PORT || 3001);
serve({ fetch: app.fetch, port });
console.log(`API Server running on port ${port}...`);
