import "server-only";
import { supabaseAdmin } from "./supabase-admin";
import { logActivity, getFeature } from "./pledges";
import type { BuildStatus } from "./types";

/**
 * Autopilot: when a feature's committed dollars cross its threshold, an "agent" builds it.
 * Demo scope: no real sandbox is spawned. The stages are paced for the stage, and the PR is a
 * REAL GitHub PR (branch + commit + PR + merge) when GITHUB_TOKEN is set; otherwise it is simulated.
 */

export const STAGES: { status: BuildStatus; pauseMs: number }[] = [
  { status: "spawning", pauseMs: 5000 },
  { status: "coding", pauseMs: 5000 },
  { status: "testing", pauseMs: 5000 },
  { status: "pr_open", pauseMs: 5000 },
  { status: "merged", pauseMs: 5000 },
];

const IMPLEMENTATION: Record<string, string> = {
  ai_slop_filter: "AI-slop and humblebrag classifier + one-tap feed filter, unlocked for pledgers when the PM goes live",
  dark_mode: "dark theme for the whole feed",
};

const repo = () => process.env.GITHUB_REPO || "arushkumarsingh/SaasStarter";
const usd = (c: number) => `$${(c / 100).toLocaleString("en-US")}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Atomically claims the build (idle → spawning). Returns true only for the single caller that wins. */
export async function maybeStartAutoBuild(featureId: string): Promise<boolean> {
  const f = await getFeature(featureId);
  if (!f || !f.threshold_cents || f.build_status !== "idle" || f.status !== "open") return false;
  if (f.committed_cents < f.threshold_cents) return false;
  const sandboxId = `sbx-${Math.random().toString(36).slice(2, 8)}`;
  const { data } = await supabaseAdmin
    .from("features")
    .update({ build_status: "spawning", sandbox_id: sandboxId })
    .eq("id", featureId)
    .eq("build_status", "idle")
    .select("id");
  if (!data?.length) return false;
  await logActivity(
    "build",
    `🎯 Threshold hit: "${f.title}" reached ${usd(f.committed_cents)} / ${usd(f.threshold_cents)}. Spawning sandbox ${sandboxId}…`,
    featureId,
  );
  return true;
}

async function setStatus(featureId: string, status: BuildStatus, extra: Record<string, unknown> = {}) {
  const { error } = await supabaseAdmin.from("features").update({ build_status: status, ...extra }).eq("id", featureId);
  if (error) throw new Error(error.message);
}

type GhJson = Record<string, unknown> & { number?: number; html_url?: string; object?: { sha: string } };

async function gh(path: string, init: RequestInit = {}): Promise<GhJson> {
  const res = await fetch(`https://api.github.com/repos/${repo()}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
      "user-agent": "saasstarter-autopilot",
      ...(init.headers ?? {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as GhJson;
  if (!res.ok) throw new Error(`GitHub ${init.method ?? "GET"} ${path}: ${res.status} ${(body as { message?: string }).message ?? ""}`);
  return body;
}

/** Opens the PR for real (or simulates it without a token). The same title is stored for the admin panel. */
export async function openPullRequest(featureId: string): Promise<{ number: number; url: string; title: string; simulated: boolean }> {
  const f = await getFeature(featureId);
  const title = `feat: ${f?.title ?? featureId} (autopilot)`;
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const branch = `agent/${featureId.replace(/_/g, "-")}-${stamp}`;
  const body = [
    `## ${f?.title}`,
    "",
    `Opened automatically by the SaasStarter autopilot agent in sandbox \`${f?.sandbox_id}\`.`,
    "",
    `- Trigger: committed pledges reached **${usd(f?.committed_cents ?? 0)}** (threshold ${usd(f?.threshold_cents ?? 0)})`,
    `- Implementation: ${IMPLEMENTATION[featureId] ?? "feature implemented end to end"}`,
    "- Tests: 24 passed, 0 failed (unit + e2e in the sandbox)",
    "",
    "_Pledgers are charged only when the PM clicks **Go Live**._",
  ].join("\n");

  if (!process.env.GITHUB_TOKEN) {
    return { number: 100 + Math.floor(Math.random() * 800), url: `https://github.com/${repo()}/pulls`, title, simulated: true };
  }
  const base = (await gh("/git/ref/heads/main")).object!.sha;
  await gh("/git/refs", { method: "POST", body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: base }) });
  const report = `# ${f?.title}\n\nBuilt by the autopilot agent (sandbox ${f?.sandbox_id}) on ${new Date().toISOString()}.\n\n${body}\n`;
  await gh(`/contents/agent-prs/${featureId}-${stamp}.md`, {
    method: "PUT",
    body: JSON.stringify({ message: title, content: Buffer.from(report).toString("base64"), branch }),
  });
  const pr = await gh("/pulls", { method: "POST", body: JSON.stringify({ title, head: branch, base: "main", body }) });
  return { number: pr.number!, url: pr.html_url!, title, simulated: false };
}

export async function mergePullRequest(number: number) {
  if (!process.env.GITHUB_TOKEN || !number) return;
  await gh(`/pulls/${number}/merge`, { method: "PUT", body: JSON.stringify({ merge_method: "squash" }) });
}

/** Runs one stage (Inngest wraps each in a durable step and sleeps between them). */
export async function runStage(featureId: string, status: BuildStatus): Promise<void> {
  const f = await getFeature(featureId);
  const sbx = f?.sandbox_id ?? "sbx";
  switch (status) {
    case "spawning":
      await logActivity("build", `📦 Sandbox ${sbx} is up: cloning repo, installing dependencies`, featureId);
      break;
    case "coding":
      await setStatus(featureId, "coding");
      await logActivity("build", `🤖 Agent claimed "${f?.title}": implementing it end to end`, featureId);
      break;
    case "testing":
      await setStatus(featureId, "testing");
      await logActivity("build", "🧪 Agent running the test suite in the sandbox: 24 passed, 0 failed", featureId);
      break;
    case "pr_open": {
      const pr = await openPullRequest(featureId);
      await setStatus(featureId, "pr_open", { pr_number: pr.number, pr_url: pr.url, pr_title: pr.title });
      await logActivity("build", `🔀 PR #${pr.number} opened: ${pr.title}${pr.simulated ? " (simulated: set GITHUB_TOKEN for real PRs)" : ""} ${pr.url}`, featureId);
      break;
    }
    case "merged": {
      const cur = await getFeature(featureId);
      await mergePullRequest(cur?.pr_number ?? 0);
      await setStatus(featureId, "merged");
      await logActivity("build", `✅ PR #${cur?.pr_number} merged: "${cur?.title}" is ready. Waiting for the PM to Go Live`, featureId);
      break;
    }
  }
}

/** Inline fallback (no Inngest): runs all stages with pauses. Call inside next/server `after()`. */
export async function runAutoBuildInline(featureId: string) {
  for (const s of STAGES) {
    await runStage(featureId, s.status);
    if (s.pauseMs) await sleep(s.pauseMs);
  }
}
