import { useState, useEffect, useCallback } from "react";
import { useKeyboard, useTerminalDimensions } from "@opentui/react";
import type { StoredTokens } from "./utils/auth";

interface Todo {
  id: string;
  parentId: string | null;
  title: string;
  description: string;
  completed: boolean;
  priority: "low" | "medium" | "high";
  dueDate: number | null;
  createdAt: number;
}

interface Tag {
  id: string;
  name: string;
  color: string;
}

const API_BASE = "http://localhost:3001/api";
const PRIORITY_CYCLE: Array<"low" | "medium" | "high"> = ["low", "medium", "high"];

export function App({ tokens }: { tokens: StoredTokens }) {
  const { width, height } = useTerminalDimensions();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [focusedPane, setFocusedPane] = useState<"sidebar" | "todos">("todos");
  const [sidebarIndex, setSidebarIndex] = useState(0);
  const [view, setView] = useState<"inbox" | "today" | "completed">("inbox");
  const [detailTodo, setDetailTodo] = useState<Todo | null>(null);
  const [loading, setLoading] = useState(true);

  const [formMode, setFormMode] = useState<"closed" | "add" | "edit">("closed");
  const [formEditId, setFormEditId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formPriority, setFormPriority] = useState<"low" | "medium" | "high">("medium");
  const [formDueDate, setFormDueDate] = useState("");
  const [formField, setFormField] = useState(0);
  const [formTyping, setFormTyping] = useState<number | null>(null);

  const headers = {
    Authorization: `Bearer ${tokens.access}`,
    "Content-Type": "application/json",
  };

  const fetchTodos = useCallback(async () => {
    const h = { Authorization: `Bearer ${tokens.access}`, "Content-Type": "application/json" };
    try {
      const res = await fetch(`${API_BASE}/todos`, { headers: h });
      if (res.ok) setTodos(await res.json());
    } catch (e) {
      console.error("Failed to fetch todos", e);
    }
  }, [tokens.access]);

  const fetchTags = useCallback(async () => {
    const h = { Authorization: `Bearer ${tokens.access}`, "Content-Type": "application/json" };
    try {
      const res = await fetch(`${API_BASE}/tags`, { headers: h });
      if (res.ok) setTags(await res.json());
    } catch (e) {
      console.error("Failed to fetch tags", e);
    }
  }, [tokens.access]);

  useEffect(() => {
    Promise.all([fetchTodos(), fetchTags()]).then(() => setLoading(false));
  }, [fetchTodos, fetchTags]);

  const toggleTodo = useCallback(async (id: string) => {
    const h = { Authorization: `Bearer ${tokens.access}`, "Content-Type": "application/json" };
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    await fetch(`${API_BASE}/todos/${id}`, {
      method: "PATCH",
      headers: h,
      body: JSON.stringify({ completed: !todo.completed }),
    });
    fetchTodos();
  }, [todos, tokens.access, fetchTodos]);

  const deleteTodo = useCallback(async (id: string) => {
    const h = { Authorization: `Bearer ${tokens.access}`, "Content-Type": "application/json" };
    await fetch(`${API_BASE}/todos/${id}`, { method: "DELETE", headers: h });
    fetchTodos();
  }, [tokens.access, fetchTodos]);

  const openAddForm = useCallback(() => {
    setFormMode("add");
    setFormEditId(null);
    setFormTitle("");
    setFormDescription("");
    setFormPriority("medium");
    setFormDueDate("");
    setFormField(0);
    setFormTyping(0);
  }, []);

  const openEditForm = useCallback((todo: Todo) => {
    setFormMode("edit");
    setFormEditId(todo.id);
    setFormTitle(todo.title);
    setFormDescription(todo.description);
    setFormPriority(todo.priority);
    setFormDueDate(todo.dueDate ? new Date(todo.dueDate).toISOString().split('T')[0] : "");
    setFormField(0);
    setFormTyping(null);
  }, []);

  const filteredTodos = todos.filter((t) => {
    if (view === "completed") return t.completed;
    if (view === "today") {
      if (!t.dueDate) return false;
      const today = new Date();
      const due = new Date(t.dueDate);
      return due.toDateString() === today.toDateString();
    }
    return !t.completed;
  });

  const sidebarItems = [
    { label: "Inbox", id: "inbox" },
    { label: "Today", id: "today" },
    { label: "Completed", id: "completed" },
    ...tags.map((t) => ({ label: t.name, id: t.id })),
  ];

  useKeyboard((key) => {
    if (detailTodo) {
      if (key.name === "q" || key.name === "escape") setDetailTodo(null);
      return;
    }

    if (formMode !== "closed") {
      if (formTyping !== null) {
        if (key.name === "enter" || key.name === "escape") {
          setFormTyping(null);
        } else if (key.name === "tab" || key.name === "down") {
          setFormTyping(null);
          setFormField(v => Math.min(v + 1, 4));
        } else if (key.name === "backspace") {
          if (formField === 0) setFormTitle(v => v.slice(0, -1));
          if (formField === 1) setFormDescription(v => v.slice(0, -1));
          if (formField === 3) setFormDueDate(v => v.slice(0, -1));
        } else if (key.name === "space") {
          if (formField === 0) setFormTitle(v => v + " ");
          if (formField === 1) setFormDescription(v => v + " ");
          if (formField === 3) setFormDueDate(v => v + " ");
        } else if (key.name.length === 1) {
          if (formField === 0) setFormTitle(v => v + key.name);
          if (formField === 1) setFormDescription(v => v + key.name);
          if (formField === 3) setFormDueDate(v => v + key.name);
        }
      } else {
        if (key.name === "escape") { setFormMode("closed"); return; }
        if (key.name === "tab" || key.name === "down") {
          setFormField(v => Math.min(v + 1, 4));
        } else if (key.name === "up") {
          setFormField(v => Math.max(v - 1, 0));
        } else if (key.name === "enter" || key.name === "space") {
          if (formField === 0 || formField === 1 || formField === 3) {
            setFormTyping(formField);
          } else if (formField === 2) {
            setFormPriority(p => PRIORITY_CYCLE[(PRIORITY_CYCLE.indexOf(p) + 1) % 3]);
          } else if (formField === 4) {
            if (!formTitle.trim()) return;
            const body: Record<string, unknown> = {
              title: formTitle.trim(),
              description: formDescription,
              priority: formPriority,
              dueDate: formDueDate ? new Date(formDueDate).toISOString() : null,
            };
            (async () => {
              try {
                if (formMode === "add") {
                  await fetch(`${API_BASE}/todos`, {
                    method: "POST", headers,
                    body: JSON.stringify(body),
                  });
                } else if (formMode === "edit" && formEditId) {
                  await fetch(`${API_BASE}/todos/${formEditId}`, {
                    method: "PATCH", headers,
                    body: JSON.stringify(body),
                  });
                }
                setFormMode("closed");
                fetchTodos();
              } catch (e) {
                console.error("Failed to save todo", e);
              }
            })();
          }
        } else if (key.name === "left" && formField === 2) {
          setFormPriority(p => PRIORITY_CYCLE[(PRIORITY_CYCLE.indexOf(p) - 1 + 3) % 3]);
        } else if (key.name === "right" && formField === 2) {
          setFormPriority(p => PRIORITY_CYCLE[(PRIORITY_CYCLE.indexOf(p) + 1) % 3]);
        }
      }
      return;
    }

    if (key.name === "tab") {
      setFocusedPane((p) => (p === "todos" ? "sidebar" : "todos"));
    }

    if (key.name === "a" && focusedPane === "todos") openAddForm();
    if (key.name === "e" && focusedPane === "todos" && filteredTodos[selectedIndex]) openEditForm(filteredTodos[selectedIndex]);

    if (key.name === "v" && focusedPane === "todos" && filteredTodos[selectedIndex]) {
      setDetailTodo(filteredTodos[selectedIndex]);
    }
    if (focusedPane === "sidebar") {
      if (key.name === "down" && sidebarIndex < sidebarItems.length - 1) setSidebarIndex((i) => i + 1);
      if (key.name === "up" && sidebarIndex > 0) setSidebarIndex((i) => i - 1);
      if (key.name === "enter") {
        const item = sidebarItems[sidebarIndex];
        if (item.id === "inbox" || item.id === "today" || item.id === "completed") {
          setView(item.id);
        }
        setFocusedPane("todos");
      }
    }
    if (focusedPane === "todos") {
      if (key.name === "down" && selectedIndex < filteredTodos.length - 1) setSelectedIndex((i) => i + 1);
      if (key.name === "up" && selectedIndex > 0) setSelectedIndex((i) => i - 1);
      if (key.name === "space" && filteredTodos[selectedIndex]) toggleTodo(filteredTodos[selectedIndex].id);
      if (key.name === "d" && filteredTodos[selectedIndex]) deleteTodo(filteredTodos[selectedIndex].id);
    }
  });

  if (loading) {
    return <text>Loading todos...</text>;
  }

  return (
    <box style={{ width: "100%", height: "100%", flexDirection: "column" }}>
      <box style={{ height: 3, borderStyle: "rounded", backgroundColor: "#1e1e2e" }}>
        <text fg="#89b4fa" fontWeight="bold">  TODO OPENTUI</text>
        <text fg="#6c7086">  |  Tab: Switch Pane  |  Arrows: Navigate  |  a: Add  |  e: Edit  |  Space: Toggle  |  v: View  |  d: Delete</text>
      </box>

      <box style={{ flexGrow: 1, flexDirection: "row", gap: 1 }}>
        <box
          style={{
            width: 20,
            borderStyle: "rounded",
            borderColor: focusedPane === "sidebar" ? "#89b4fa" : "#45475a",
            padding: 1,
          }}
        >
          <text fg="#a6adc8" fontWeight="bold">Views</text>
          {sidebarItems.map((item, idx) => (
            <box
              key={item.id}
              backgroundColor={idx === sidebarIndex && focusedPane === "sidebar" ? "#313244" : undefined}
            >
              <text fg={idx === sidebarIndex && focusedPane === "sidebar" ? "#89b4fa" : "#cdd6f4"}>
                {idx === sidebarIndex ? "> " : "  "}{item.label}
              </text>
            </box>
          ))}
        </box>

        <box
          style={{
            flexGrow: 1,
            borderStyle: "rounded",
            borderColor: focusedPane === "todos" ? "#89b4fa" : "#45475a",
            padding: 1,
          }}
        >
          <text fg="#a6adc8" fontWeight="bold">
            {view === "inbox" ? "Inbox" : view === "today" ? "Today" : "Completed"} ({filteredTodos.length})
          </text>

          {filteredTodos.length === 0 && <text fg="#585b70">No tasks found</text>}

          {filteredTodos.map((todo, idx) => (
            <box
              key={todo.id}
              style={{ flexDirection: "row" }}
              backgroundColor={idx === selectedIndex && focusedPane === "todos" ? "#313244" : undefined}
            >
              <text fg={idx === selectedIndex && focusedPane === "todos" ? "#89b4fa" : "#585b70"}>
                {idx + 1}.
              </text>
              <text>{todo.completed ? " [x] " : " [ ] "}</text>
              <text
                fg={
                  todo.priority === "high"
                    ? "#f38ba8"
                    : todo.priority === "medium"
                      ? "#fab387"
                      : "#a6e3a1"
                }
              >
                {todo.title}
              </text>
            </box>
          ))}
        </box>
      </box>

      {formMode !== "closed" && (
        <box
          style={{
            position: "absolute",
            left: "20%",
            top: "15%",
            width: "60%",
            borderStyle: "rounded",
            backgroundColor: "#1e1e2e",
            padding: 2,
            flexDirection: "column",
          }}
        >
          <text fg="#89b4fa" fontWeight="bold">{formMode === "add" ? "Add Todo" : "Edit Todo"}</text>
          <box style={{ height: 1 }} />

          <box style={{ flexDirection: "row", marginTop: 1 }}>
            <text fg="#a6adc8" style={{ width: 14 }}>Title: </text>
            <box backgroundColor={formField === 0 ? "#313244" : undefined} style={{ padding: 0, width: "auto" }}>
              <text fg={formField === 0 && formTyping === 0 ? "#f5c2e7" : formField === 0 ? "#cdd6f4" : "#585b70"}>
                {formTitle || (formField === 0 ? "" : "(empty)")}{formField === 0 && formTyping === 0 ? "█" : ""}
              </text>
            </box>
          </box>

          <box style={{ flexDirection: "row", marginTop: 1 }}>
            <text fg="#a6adc8" style={{ width: 14 }}>Desc: </text>
            <box backgroundColor={formField === 1 ? "#313244" : undefined} style={{ padding: 0, width: "auto" }}>
              <text fg={formField === 1 && formTyping === 1 ? "#f5c2e7" : formField === 1 ? "#cdd6f4" : "#585b70"}>
                {formDescription || (formField === 1 ? "" : "(empty)")}{formField === 1 && formTyping === 1 ? "█" : ""}
              </text>
            </box>
          </box>

          <box style={{ flexDirection: "row", marginTop: 1 }}>
            <text fg="#a6adc8" style={{ width: 14 }}>Priority: </text>
            <box backgroundColor={formField === 2 ? "#313244" : undefined} style={{ padding: 0, width: "auto" }}>
              <text
                fg={
                  formField === 2 ? "#89b4fa" : (
                    formPriority === "high" ? "#f38ba8" : formPriority === "medium" ? "#fab387" : "#a6e3a1"
                  )
                }
              >
                {formPriority}
              </text>
            </box>
          </box>

          <box style={{ flexDirection: "row", marginTop: 1 }}>
            <text fg="#a6adc8" style={{ width: 14 }}>Due Date: </text>
            <box backgroundColor={formField === 3 ? "#313244" : undefined} style={{ padding: 0, width: "auto" }}>
              <text fg={formField === 3 && formTyping === 3 ? "#f5c2e7" : formField === 3 ? "#cdd6f4" : "#585b70"}>
                {formDueDate || (formField === 3 ? "" : "(none)")}{formField === 3 && formTyping === 3 ? "█" : ""}
              </text>
            </box>
          </box>

          <box style={{ flexDirection: "row", gap: 2, marginTop: 2 }}>
            <box
              backgroundColor={formField === 4 ? "#313244" : undefined}
              style={{ borderStyle: formField === 4 ? "single" : undefined, borderColor: formField === 4 ? "#89b4fa" : undefined }}
            >
              <text fg={formField === 4 ? "#a6e3a1" : "#585b70"}> Save </text>
            </box>
            <text fg="#585b70">Cancel (Esc)</text>
          </box>

          <box style={{ height: 1 }} />
          <text fg="#585b70">Tab/Arrows: Navigate | Enter/Space: Edit / Save | Esc: Cancel</text>
        </box>
      )}

      {detailTodo && (
        <box
          style={{
            position: "absolute",
            left: "10%",
            top: "10%",
            width: "80%",
            height: "80%",
            borderStyle: "rounded",
            backgroundColor: "#1e1e2e",
            padding: 2,
            flexDirection: "column",
          }}
        >
          <text fg="#89b4fa" fontWeight="bold">{detailTodo.title}</text>
          <box style={{ height: 1 }} />
          <markdown content={detailTodo.description || "*No description*"} syntaxStyle="catppuccin" />
          <box style={{ height: 1 }} />
          <text fg="#585b70">
            Priority: {detailTodo.priority} | Due: {detailTodo.dueDate ? new Date(detailTodo.dueDate).toLocaleDateString() : "None"}
          </text>
          <text fg="#585b70">Press ESC to close</text>
        </box>
      )}
    </box>
  );
}
