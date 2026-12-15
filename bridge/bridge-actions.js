// Shares ONLY the public jurisdiction packs with other agent sites.
// No household case data exists in this frame and none is returned.
class BridgeActions {
  static EVERY_SITE = ["*"];
  static registerActions(actions) {
    actions.register({
      name: "get_public_pack",
      description: "Read FloodFile's public, curated flood-recovery aid packs (program names, summaries, deadline rules, required documents, source URLs, verification dates). Public information only; contains no household case data. Optional input: pack_id 'us-federal', 'us-florida', or 'us-texas'.",
      effect: "read",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: { pack_id: { type: "string", enum: ["us-federal", "us-florida", "us-texas"] } }, additionalProperties: false },
      execute: async (input = {}) => {
        const id = ["us-florida","us-texas"].includes(input.pack_id) ? input.pack_id : "us-federal";
        const pack = await fetch(new URL(`../packs/${id}.json`, import.meta.url)).then(r => r.json());
        return { pack_id: pack.pack_id, jurisdiction: pack.jurisdiction, verified_on: pack.verified_on, programs: pack.programs };
      },
    });
  }
}
export const registerActions = BridgeActions.registerActions;
