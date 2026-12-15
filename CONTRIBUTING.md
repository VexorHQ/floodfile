# Add your region's recovery resources

FloodFile plans are only as good as their jurisdiction packs. A pack is one JSON
file listing real recovery programs for a place, each with a source you checked.

## Make a pack

1. Copy `packs/us-federal.json` to `packs/<your-region>.json`.
2. Replace the programs with yours. Every program needs:
   - an official `source_url` you actually opened,
   - `verified_on`: the date you checked it,
   - deadline logic (`anchor` + `offset_days` + the rule in plain words),
   - the documents a household must gather,
   - one concrete `next_step`.
3. Never promise eligibility or payment. Say what the program is and who it is for.
4. Use synthetic examples only — no real household data, ever.

## Validate

```sh
node tools/validate-pack.mjs packs/<your-region>.json
```

The validator checks the schema in `packs/recovery-program.schema.json`, unique
program ids, and that every program carries a source and verification date.

## Review bar

A pack merges when a second person can open each source URL and find the rule
the pack claims, on the date claimed. Stale packs get a visible "last verified"
warning rather than silent trust.
