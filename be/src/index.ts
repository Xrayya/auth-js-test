import Google from "@auth/core/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { authHandler, initAuthConfig, verifyAuth } from "@hono/auth-js";
import { Hono } from "hono";
import { logger } from "hono/logger";
import { accounts, authenticators, users } from "./db/schema";
import { env } from "./env";
import { cors } from "hono/cors";
import { db } from "./db/db";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: "http://localhost:3001",
    credentials: true,
  }),
);

app.use(logger());

app.get("/", (c) => {
  return c.text("Hello Hono!");
});

app.use(
  "*",
  initAuthConfig((_) => ({
    basePath: "/auth",
    redirectProxyUrl: env.AUTH_REDIRECT_PROXY_URL,
    adapter: DrizzleAdapter(db, {
      usersTable: users,
      accountsTable: accounts,
      authenticatorsTable: authenticators,
    }),
    secret: env.AUTH_SECRET,
    providers: [
      Google({
        clientId: env.AUTH_GOOGLE_ID,
        clientSecret: env.AUTH_GOOGLE_SECRET,
      }),
    ],
    session: { strategy: "jwt" },
    callbacks: {
      redirect({ url, baseUrl }) {
        if (url.startsWith("http://localhost:3001")) return url;
        if (url.startsWith("/")) return `${baseUrl}${url}`;
        if (new URL(url).origin === baseUrl) return url;
        return baseUrl;
      },
    },
  })),
);

app.use("/auth/*", authHandler());

// Example protected route using verifyAuth (do NOT use verifyAuth on /auth/* or global "*")
app.get("/api/protected", verifyAuth(), (c) => {
  const auth = c.get("authUser");
  return c.json(auth);
});

export default app;
