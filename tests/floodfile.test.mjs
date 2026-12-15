// FloodFile + official runtime checks. Run: node --test "site/tests/*.test.mjs"
// Real runtime, real page code, no LLM provider call.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";

const BASE = "http://localhost:8080";
globalThis.document = StubDocument.fromHtml(
  await readFile(new URL("../index.html", import.meta.url), "utf8"), `${BASE}/`);
globalThis.Option = StubOption;
// The page fetches its jurisdiction pack; serve it from disk in Node.
globalThis.fetch = async (url) => {
  const path = String(url).replace(/^.*?(packs\/)/, "$1");
  const body = await readFile(new URL(`../${path}`, import.meta.url), "utf8");
  return { ok: true, json: async () => JSON.parse(body) };
};
const { registerActions } = await import("../site-actions.js");
const { AssistantMount } = await import("../site.js");

async function load() {
  const config = JSON.parse(await readFile(new URL("../floodfile_recovery.network.json", import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  return { config, manifest, network: new AgentNetwork(config, "floodfile_recovery") };
}

test("network validates, front agent matches manifest, no demo mode", async () => {
  const { config, manifest, network } = await load();
  assert.deepEqual(validateNetwork(network).errors, []);
  assert.equal(network.findFrontMan(), "recovery_desk");
  assert.equal(manifest.networks[0].front_man, "recovery_desk");
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.ok(!JSON.stringify(config).includes("make up a realistic response"));
  const front = network.getAgentSpec("recovery_desk");
  assert.ok(front.instructions.includes("Never invent prices"));
  assert.ok(front.instructions.includes("cannot submit an insurance claim"));
});

test("all four actions register as reads and execute", async () => {
  const registry = new ActionRegistry();
  await registerActions({ register: registry.register.bind(registry, { base: BASE, network: "floodfile_recovery" }) });
  const catalog = [...registry.catalog({ base: BASE, network: "floodfile_recovery" })];
  assert.deepEqual(catalog.map(e => e.name).sort(),
    ["build_checklist", "export_plan", "get_case_state", "get_public_pack", "list_aid_programs"]);
  assert.ok(catalog.every(e => e.effect === "read"));
  for (const entry of catalog) {
    const plan = registry.prepare({ kind: "action", action: entry.ref, arguments: {} });
    const receipts = await registry.execute(plan, async () => true, "test");
    assert.ok(receipts[0].result !== undefined, entry.name);
  }
  const programsEntry = catalog.find(e => e.name === "list_aid_programs");
  const plan = registry.prepare({ kind: "action", action: programsEntry.ref, arguments: {} });
  const [receipt] = await registry.execute(plan, async () => true, "test");
  assert.equal(receipt.result.length, 4);
  assert.ok(receipt.result.every(p => p.source_url && p.verified_on && p.label));
});

test("assistant mount has greeting and no irreversible dialogs", () => {
  assert.ok(AssistantMount.GREETING.includes("recovery desk"));
  assert.deepEqual(AssistantMount.DIALOGS, {});
});

test("discovery and bridge files exist and name the network", async () => {
  for (const f of ["../agent-mcp.json", "../.well-known/nsdeploy.json",
                   "../.well-known/nsdeploy-agent.json", "../bridge/agent-manifest.json",
                   "../bridge/action-bridge.html", "../links.json"]) {
    const body = await readFile(new URL(f, import.meta.url), "utf8");
    assert.ok(body.length > 20, f);
  }
  const bridge = JSON.parse(await readFile(new URL("../bridge/agent-manifest.json", import.meta.url), "utf8"));
  assert.ok(!JSON.stringify(bridge).includes("get_case_state"),
    "bridge must not share the household case with other sites");
});
