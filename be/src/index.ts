import Google from "@auth/core/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { authHandler, initAuthConfig, verifyAuth } from "@hono/auth-js";
import { Hono } from "hono";
import { logger } from "hono/logger";
import { accounts, authenticators, users } from "./db/schema";
import { env } from "./env";

const app = new Hono();

app.use(logger());

app.get("/", (c) => {
  return c.text("Hello Hono!");
});

app
  .use(
    "*",
    initAuthConfig((c) => ({
      adapter: DrizzleAdapter(c.get("db"), {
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
    })),
  )
  .use("*", verifyAuth())
  .use("/auth/*", authHandler());

export default app;
