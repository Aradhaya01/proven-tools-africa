# Source of `editcheck-config.schema.json`

Copied unchanged from MediaWiki's VisualEditor extension. It is the schema the
wiki itself uses to validate saves of `MediaWiki:Editcheck-config.json` (whole
schema) and `MediaWiki:Editcheck-config-<name>.json` (only the
`textMatchRuleInline` definition); see `editcheck/includes/Hooks.php`,
`onMultiContentSave`.

| Item | Value |
|---|---|
| Repository | https://gerrit.wikimedia.org/r/mediawiki/extensions/VisualEditor |
| Branch | `master` |
| Commit | `1ded2cb6f2f5f97a8f0fe6de17a3c2f07ba5f0b3` (committed 2026-12-18 08:36 +0100) |
| Path | `editcheck/editcheck-config.schema.json` |
| File URL | https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/VisualEditor/+/1ded2cb6f2f5f97a8f0fe6de17a3c2f07ba5f0b3/editcheck/editcheck-config.schema.json |
| Copied | 2026-12-18 |
| JSON Schema draft | draft-07 |
| Licence | MIT (VisualEditor `extension.json` `"license-name": "MIT"`) |

To refresh: copy the file again from master, update the commit above, and run
`pnpm validate-json`. Edit Check is under active development
(e.g. `matchItems` -> `matchRules`, T424678), so re-validate after every refresh.
