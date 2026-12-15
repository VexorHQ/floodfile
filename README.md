# FloodFile — your recovery desk

Find your next step after a flood. Every recovery action has a source, a
deadline, and a next step.

Open agentic website for the Cognizant Open Agentic Web Challenge, built
with the official agentify-website skill: its browser runtime copied
unchanged into `runtime/`, the network written in
`floodfile_recovery.hocon` and built by the skill's `build_network.mjs`
into `floodfile_recovery.network.json`, `agent-mcp.json`,
`.well-known/nsdeploy*.json` and `bridge/`. Three narrow agents — Intake,
Aid & Deadlines, Checklist — coordinate over a curated jurisdiction pack,
with a visible handoff trace. The no-key plan on the page is complete;
the chat assistant uses the visitor's own LLM key (BYOK, client-side
only) and can call read-only `website_*` tools. Case data stays in
the visitor's browser; the Texas pack (`packs/us-texas.json`, 7 programs: federal + TDEM iSTAT + 2-1-1 Texas + GLO homeowner) added 15 Dec 2026;
bridge shares only `get_public_pack`
(public aid data, never a household case) with other agent sites.

Run locally with the skill's server (it sends the CORS header other agent
sites need): `node <skill>/scripts/serve_site.mjs . --port 8080`, open
http://127.0.0.1:8080 — try "Try an example — no key needed", then
"Ask the recovery desk" with your own key.
Tests: `node --test "tests/*.test.mjs"`.

Add your region's programs: see CONTRIBUTING.md.

Round 2 (15 Dec 2026): Florida pack (`packs/us-florida.json`, 7 programs:
federal + Rebuild Florida + Florida 211 + Brevard County Storm Center) with a jurisdiction selector;
Texas pack (`packs/us-texas.json`, 7 programs: federal + TDEM iSTAT + 2-1-1 Texas + GLO homeowner) added 15 Dec 2026;
bridge shares only `get_public_pack` (public aid data, never household
case) with other agent sites; stronger primary CTA hierarchy; fresh
mobile/desktop screenshots.

Background 3D assets: Poly Haven (CC0) — HDRI kloppenheim_06_puresky, textures leafy_grass / weathered_plank_siding / grey_roof_tiles / brick_wall_02 / wood_planks, models fern_02 / shrub_02 / rock_07. Textures resized to 512px for mobile performance.
