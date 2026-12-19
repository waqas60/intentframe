import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    INTENTFRAME_INTERNAL_SECRET: v.optional(v.string()),
  },
});

export default app;
