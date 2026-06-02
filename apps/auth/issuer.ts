import { authorizer, createSubjects } from "@openauthjs/openauth";
import { MemoryStorage } from "@openauthjs/openauth/storage/memory";
import { PasswordAdapter } from "@openauthjs/openauth/adapter/password";
import { PasswordUI } from "@openauthjs/openauth/ui/password";
import { object, string } from "valibot";
import { serve } from "@hono/node-server";

// Define subjects (JWT claims schema)
export const subjects = createSubjects({
  user: object({
    id: string(),
    email: string(),
  }),
});

const app = authorizer({
  subjects: subjects as any,
  providers: {
    password: PasswordAdapter(
      PasswordUI({
        sendCode: async (email, code) => {
          console.log(`\n========================================`);
          console.log(`[AUTH CODE] Verification code for ${email}: ${code}`);
          console.log(`========================================\n`);
        },
      })
    ),
  },
  storage: MemoryStorage({
    persist: process.env.OPENAUTH_PERSIST || "./persist.json",
  }),
  success: async (ctx: any, value) => {
    if (value.provider === "password") {
      const userId = value.email;
      return ctx.subject("user", {
        id: userId,
        email: value.email,
      });
    }
    throw new Error("Unsupported authentication provider");
  },
});

const port = Number(process.env.PORT || 3002);
console.log(`OpenAuth Server starting on port ${port}...`);

serve({ fetch: app.fetch, port });
