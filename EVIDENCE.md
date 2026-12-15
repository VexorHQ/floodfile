# FloodFile evidence

Honest status: **no real households have tested FloodFile yet.** We claim no
user outcomes, no recovery results, and no adoption numbers.

## What is measured

`node tools/selftest.mjs` runs three synthetic households through the exact
matching/checklist logic the page ships (`recovery.js`) against the curated
packs, and writes `evidence.json`:

- Owner with NFIP (Brevard County example, Florida pack)
- Renter, no insurance (Florida pack)
- Unsure about insurance, no declaration date yet (federal pack)

Measured per case: answers needed, plan computation time, programs checked,
confirmed vs possible matches, checklist steps, share of steps carrying an
official source URL, and share carrying a computed deadline.

Current results are in `evidence.json` and rendered on the site's Evidence
section. Every program in both packs carries a source URL and a
`verified_on` date; `node tools/validate-pack.mjs packs/<pack>.json` enforces
the schema.

## What this does not prove

- That a stressed household can complete the intake on a phone.
- That the deadlines match a specific disaster's official dates (programs set
  exact dates per declaration; the site says to confirm on the source).
- That anyone's recovery improved.

## Next evidence step

Run `USABILITY-TEST.md` with 3–5 people familiar with disaster recovery
(volunteers, case workers, or survivors who consent), measure whether each
can name their next action and its deadline, and publish the raw results —
including failures — here.
