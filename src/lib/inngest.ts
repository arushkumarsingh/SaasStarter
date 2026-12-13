import { Inngest } from "inngest";

export const inngest = new Inngest({ id: "featurepledge" });

// Inngest is "configured" when we can reach either Inngest Cloud (event key) or the local dev server.
export const inngestConfigured = Boolean(process.env.INNGEST_EVENT_KEY || process.env.INNGEST_DEV);
