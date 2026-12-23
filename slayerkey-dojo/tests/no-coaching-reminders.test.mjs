import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

test("coaching-call announcements are unreachable from the active scheduled chain", () => {
  const v42 = source("../src/index-v42.js");
  const v43 = source("../src/index-v43.js");
  const v44 = source("../src/index-v44.js");
  const v45 = source("../src/index-v45.js");
  const config = source("../wrangler.jsonc");

  assert.match(config, /"main":\s*"src\/index-v45\.js"/);
  assert.match(v45, /import legacy.*from "\.\/index-v44\.js"/);
  assert.match(v44, /import legacy.*from "\.\/index-v43\.js"/);
  assert.match(v43, /import legacy.*from "\.\/index-v42\.js"/);
  assert.match(v42, /import legacy.*from "\.\/index-v41\.js"/);
  assert.doesNotMatch(v42, /coaching-reminders|runCoachingReminderScheduler|claimCoachingReminder|releaseCoachingReminder|scheduled-events|@everyone/);
  assert.match(v42, /await legacy\.scheduled\(controller, env, ctx\)/);
  assert.match(v45, /coaching_reminder\s*=\s*\{[\s\S]*?scheduled:\s*false/);
});

test("scheduled digest and legacy activity report cannot publish channel messages", () => {
  const v26 = source("../src/index-v26.js");
  const v40 = source("../src/activation-v40.js");
  const v43 = source("../src/index-v43.js");
  const v45 = source("../src/index-v45.js");
  const activity = v26.slice(v26.indexOf("async function runActivityScheduler"), v26.indexOf("async function ensureActivityCommands"));
  const digest = v40.slice(v40.indexOf("export async function runWeeklyDigestScheduler"), v40.indexOf("export async function getActivationV40Snapshot"));
  assert.match(activity, /cleanupOldActivity/);
  assert.doesNotMatch(activity, /postActivityReport\s*\(/);
  assert.doesNotMatch(digest, /postWeeklyDigest\s*\(/);
  assert.match(digest, /automatic_community_posts_disabled/);
  assert.doesNotMatch(v43, /greetNewDojoMember\s*\(/);
  assert.match(v43, /welcome\s*=\s*\{[^}]*enabled:\s*false/);
  assert.match(v26, /postActivityReport\(env, String\(interaction.channel_id \|\| ""\), \{ manual: true \}\)/);
  assert.match(v40, /postWeeklyDigest\(env, stub, String\(interaction.channel_id \|\| ""\), \{ manual: true \}\)/);
  assert.match(v45, /automatic_community_posts\s*=\s*\{[\s\S]*?mode:\s*"manual_only"/);
});

test("weekly digest scheduler ignores existing enabled settings", async () => {
  const { runWeeklyDigestScheduler } = await import("../src/activation-v40.js");
  const stub = {
    async getWeeklyDigestConfig() { throw new Error("Quiet mode must not read or send configured schedules"); },
  };
  assert.deepEqual(await runWeeklyDigestScheduler({ DISCORD_BOT_TOKEN: "test", DISCORD_GUILD_ID: "guild" }, stub),
    { skipped: "automatic_community_posts_disabled" });
});
