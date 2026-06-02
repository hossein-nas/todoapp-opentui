import { createClient } from "@openauthjs/openauth/client";

const OPENATH_ISSUER = "http://localhost:3002";
const REDIRECT_PORT = 4000;

export interface StoredTokens {
  access: string;
  refresh: string;
}

const TOKENS_PATH = Bun.env.HOME + "/.todo-opentui-tokens.json";

export async function loadTokens(): Promise<StoredTokens | null> {
  try {
    const file = Bun.file(TOKENS_PATH);
    if (await file.exists()) {
      return await file.json();
    }
  } catch {}
  return null;
}

export async function saveTokens(tokens: StoredTokens) {
  await Bun.write(TOKENS_PATH, JSON.stringify(tokens, null, 2));
}

function startCallbackServer(
  issuerUrl: string,
  redirectUri: string,
  verifier: string
): Promise<StoredTokens> {
  return new Promise((resolve, reject) => {
    const server = Bun.serve({
      port: REDIRECT_PORT,
      async fetch(req) {
        const url = new URL(req.url);
        if (url.pathname !== "/callback") {
          return new Response("Not found", { status: 404 });
        }

        const code = url.searchParams.get("code");
        if (!code) {
          return new Response("Missing authorization code", { status: 400 });
        }

        const client = createClient({ clientID: "tui-client", issuer: issuerUrl });
        const exchanged = await client.exchange(code, redirectUri, verifier);

        if (exchanged.err) {
          reject(new Error("Token exchange failed"));
          return new Response("Authentication failed", { status: 400 });
        }

        server.stop();
        resolve({ access: exchanged.tokens.access, refresh: exchanged.tokens.refresh });
        return new Response(
          "Authentication successful! You can close this tab and return to your terminal.",
          { status: 200, headers: { "Content-Type": "text/plain" } }
        );
      },
    });
  });
}

export async function loginWithPKCE(): Promise<StoredTokens> {
  const issuerUrl = OPENATH_ISSUER;
  const redirectUri = `http://localhost:${REDIRECT_PORT}/callback`;

  const client = createClient({ clientID: "tui-client", issuer: issuerUrl });
  const authorize = await client.authorize(redirectUri, "code", { pkce: true });
  const verifier = authorize.challenge.verifier;

  const serverPromise = startCallbackServer(issuerUrl, redirectUri, verifier);

  console.log("Opening browser for authentication...\n");
  Bun.spawnSync(["open", authorize.url]);

  const tokens = await serverPromise;
  await saveTokens(tokens);
  return tokens;
}
