import { createCliRenderer } from "@opentui/core";
import { createRoot } from "@opentui/react";
import { App } from "./App";
import { loginWithPKCE, loadTokens } from "./utils/auth";

async function main() {
  let tokens = await loadTokens();

  if (!tokens) {
    console.log("No saved tokens found. Starting authentication...\n");
    tokens = await loginWithPKCE();
    console.log("Authentication successful! Loading your todos...\n");
  }

  const renderer = await createCliRenderer({
    exitOnCtrlC: true,
  });

  const root = createRoot(renderer);
  root.render(<App tokens={tokens} />);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
