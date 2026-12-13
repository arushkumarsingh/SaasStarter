import { Inngest } from "inngest";

export const inngest = new Inngest({ id: "featurepledge" });

// Inngest is "configured" when we can reach Inngest Cloud (event + signing key, set by the
// Vercel integration) or, in local development only, the Inngest dev server (INNGEST_DEV=1).
export const inngestConfigured =
  Boolean(process.env.INNGEST_EVENT_KEY && process.env.INNGEST_SIGNING_KEY) ||
  (process.env.NODE_ENV !== "production" && Boolean(process.env.INNGEST_DEV));
