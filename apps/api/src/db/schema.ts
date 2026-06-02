import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm/relations";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const todos = sqliteTable("todos", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  parentId: text("parent_id"),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  priority: text("priority", { enum: ["low", "medium", "high"] }).notNull().default("medium"),
  dueDate: integer("due_date", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const tags = sqliteTable("tags", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  color: text("color").notNull().default("#3b82f6"),
});

export const todosTags = sqliteTable("todos_tags", {
  todoId: text("todo_id").notNull().references(() => todos.id, { onDelete: "cascade" }),
  tagId: text("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
}, (t) => ({
  pk: primaryKey({ columns: [t.todoId, t.tagId] }),
}));

export const todosRelations = relations(todos, ({ many }) => ({
  todoTags: many(todosTags),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  todoTags: many(todosTags),
}));

export const todosTagsRelations = relations(todosTags, ({ one }) => ({
  todo: one(todos, { fields: [todosTags.todoId], references: [todos.id] }),
  tag: one(tags, { fields: [todosTags.tagId], references: [tags.id] }),
}));
