// Registers FloodFile's operations with the official browser runtime.
// agent-manifest.json loads this module through "actions.module". Only the
// names in "actions.agentTools" become model tools, called website_<name>.
// Every action is a read: the assistant answers from the household's real
// case and the curated pack, and changes nothing on the page.
import { App } from "./app.js";

/**
 * Describes FloodFile's read-only operations as actions agents can call.
 * Each wraps the same page operation the manual journey uses (app.js), so
 * the assistant and the page share one set of rules (recovery.js).
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.getCaseStateAction());
    actions.register(SiteActions.listAidProgramsAction());
    actions.register(SiteActions.buildChecklistAction());
    actions.register(SiteActions.exportPlanAction());
    actions.register(SiteActions.getPublicPackAction());
  }

  static getCaseStateAction() {
    return {
      name: "get_case_state",
      description: "Read the household flood case as entered on this page (location, housing, insurance, flood and declaration dates, damage, documents on hand), the current checklist steps, and which jurisdiction pack is loaded. Call it first, before answering about this household, and again in each turn that needs it: the visitor can also use the page. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getCaseState(),
    };
  }

  static listAidProgramsAction() {
    return {
      name: "list_aid_programs",
      description: "Match the household case against the curated jurisdiction pack. Returns each aid program with its label (confirmed match, possible eligibility, or missing information), computed deadline, deadline rule, documents still needed, source URL and verification date. Call website_get_case_state first. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.listAidPrograms(),
    };
  }

  static buildChecklistAction() {
    return {
      name: "build_checklist",
      description: "Turn the matched programs into a prioritized checklist. A required document becomes an earlier task due before the program deadline it feeds. Returns steps with title, why, due date, program, source URL and verification date. Call website_list_aid_programs first. Changes nothing on the page; the visitor edits and approves steps themselves.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.buildChecklist(),
    };
  }

  static exportPlanAction() {
    return {
      name: "export_plan",
      description: "Render the checklist currently on the page as Markdown, with due dates and sources. Use it when the visitor asks for a copy they can share. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.exportPlan(),
    };
  }
  static getPublicPackAction() {
    return {
      name: "get_public_pack",
      description: "Read the public curated aid packs (us-federal, us-florida, or us-texas): programs, deadline rules, documents, source URLs, verification dates. Public information only, no household case data. This is the only action shared with other agent sites through the bridge.",
      effect: "read",
      inputSchema: { type: "object", properties: { pack_id: { type: "string", enum: ["us-federal", "us-florida", "us-texas"] } }, additionalProperties: false },
      execute: async (input = {}) => {
        const id = ["us-florida","us-texas"].includes(input.pack_id) ? input.pack_id : "us-federal";
        const pack = await fetch(`packs/${id}.json`).then(r => r.json());
        return { pack_id: pack.pack_id, jurisdiction: pack.jurisdiction, verified_on: pack.verified_on, programs: pack.programs };
      },
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
