DRAFT — NOT POSTED

Re-checked live: 2026-12-18 13:16:18 UTC (`action=parse`, both modules raw, page info and protection, site namespaces; module search and extension list a few minutes later).

# Dagbani Wikipedia: `{{Portal}}` and `{{Portal bar}}` show a Lua error

**Wiki:** dag.wikipedia.org (MediaWiki 1.48.0-wmf.9)
**Pages:** [Module:Portal](https://dag.wikipedia.org/wiki/Module:Portal) (the fix goes here), [Module:Portal bar](https://dag.wikipedia.org/wiki/Module:Portal_bar) (no change needed)
**Effect:** every article that uses either template shows a red error and is put in `Pages with script errors`.
**Who can apply:** **any logged-in editor.** Both modules are unprotected.
**Time to apply:** about 5 minutes.

## 1. Evidence (live, 2026-12-18)

Parsing this wikitext on dag with `action=parse`:

```
{{Portal|Ghana}}
{{Portal bar|Ghana}}
```

returns two errors (`Lua bi niŋ dede` is the Dagbani interface text for "Lua error"):

```
Lua bi niŋ dede:bad argument #2 to 'title.new' (unrecognized namespace name 'Portal')
Lua bi niŋ dede:bad argument #2 to 'title.new' (unrecognized namespace name 'Portal')
```

and the category `Pages_with_script_errors`.

Why: dag has **no Portal namespace**. `meta=siteinfo&siprop=namespaces` lists namespaces -2 to 15, then 104 `Salima`, 105, 126 `MOS`, 127, 710, 711, 828 `Module`, 829, 1728 `Event`, 1729. Namespace 100 (Portal) does not exist, and no namespace alias maps to it. `Module:Portal` line 154 calls:

```lua
local portalTitle = mw.title.new(portal,"Portal")
```

The second argument must be a namespace known to the wiki ("any key found in `mw.site.namespaces`", Scribunto reference manual, mediawiki.org rev 8780202). Otherwise Scribunto raises an error instead of returning `nil`.

Why `{{Portal bar}}` fails too: `Module:Portal bar` line 45 calls `checkPortals(portals, args)`, which is `Module:Portal`'s `_checkPortals`, the same line 154. A search of the Module namespace for `checkPortals` finds only these two modules (FACT: `insource:"checkPortals"` on dag). `Module:Portal-inline` also uses the Portal namespace, but it already wraps its check in `pcall`, so it does not raise this error (FACT: its line 85).

Scale: `Pubu:Pages with script errors` has **1,047 pages** today (FACT: `categoryinfo`; not all of them are from this bug). The research on 18 Dec 2026 counted 444 articles using Module:Portal and 181 using Module:Portal bar (`docs/research/C-D-platform.md`, D3; not re-counted for this note).

Current revisions:

| Page | Current revid (rollback) | Last edit | Protection |
|---|---|---|---|
| Module:Portal | **73545** | 2023-08-16 | none (`protection: []`) |
| Module:Portal bar | 67047 | 2023-06-17 | none |

## 2. The fix: an 8-line guard in `Module:Portal` only

`Module:Portal bar` is not changed: once `_checkPortals` returns an empty list, its existing line 47 (`if #portals == 0 then return trackingCat end`) already renders nothing.

```diff
@@ -54,6 +54,10 @@
 local getArgs = require('Module:Arguments').getArgs
 local yesno = require('Module:Yesno')
 
+-- This wiki has no Portal namespace. mw.title.new(name, "Portal") raises
+-- "unrecognized namespace name 'Portal'" there, so check once per page.
+local hasPortalNamespace = mw.site.namespaces.Portal ~= nil
+
 -- List of non-talk namespaces which should not be tracked (Talk pages are never tracked)
 local badNamespaces = {'user','template','draft','wikipedia'}
 
@@ -124,6 +128,10 @@
  --   trackingCat = possible tracking category
  --   errorMsg = error message
 function p._checkPortals(portals, args)
+	-- No Portal namespace means no portal can exist: show nothing, add no category.
+	if not hasPortalNamespace then
+		return {}, '', nil
+	end
 	local trackingCat = ''
 	local errMsg = nil
 	
```

Exact edits for the person applying it:
1. After line 55 (`local yesno = require('Module:Yesno')`), add the 3 comment/code lines starting `-- This wiki has no Portal namespace` plus a blank line.
2. Directly after line 126 (`function p._checkPortals(portals, args)`), add the 4 lines starting `-- No Portal namespace means`.

Indentation is one tab, as in the rest of the module.

## 3. Line-by-line review

**`local hasPortalNamespace = mw.site.namespaces.Portal ~= nil`**
- `mw.site.namespaces` can be looked up by name, localised or canonical. The manual says `mw.site.namespaces.Project` works (FACT: Scribunto reference manual).
- The lookup returns `nil` for an unknown name and does not throw. In Scribunto's `mw.site.lua` (master), the `__index` handler asks PHP `getNsIndex(k)` and does `rawset` only `if ns then`, then returns `rawget(t, k)`, which is `nil` for a missing name (FACT: source read today. ASSUMPTION: wmf.9 has the same code as master; this file rarely changes).
- It is a module-level `local`, so it is computed once each time the module loads (once per `#invoke`). It is not a global, so it is safe if `require('strict')` is used (`Module:Portal bar` line 3 uses it).
- It is not an expensive function: no page-existence lookup.
- If dag ever gets a Portal namespace, this becomes `true` and the module behaves exactly as before. The guard switches itself off, so nothing needs to be cleaned up.

**`if not hasPortalNamespace then`**
- The check runs before any argument handling, so it covers every caller of `_checkPortals`: `p._portal` (line 217) and `Module:Portal bar` (line 45).

**`return {}, '', nil`**
- Matches the function's documented returns (lines 122-125): `portals` (table), `trackingCat` (string), `errMsg` (nil = no error).
- In `p._portal`: `root:wikitext('')` (line 218), `errMsg` is nil so no error box (line 220), then `#portals == 0` returns `''` (lines 233-234). **Renders nothing.**
- In `Module:Portal bar`: `nav:wikitext('')`, then `#portals == 0` returns `''` (lines 46-48). **Renders nothing.**
- No tracking category is added on purpose. Otherwise about 600 articles would move from "script errors" into `Category:Pages with empty portal template`, which does not help anyone on a wiki without portals.
- It also skips the "please specify at least 1 portal" error. That is fine: without the namespace, there is nothing to point to anyway.

**What is not covered:** functions that only build links (`p._portal`'s `[[Portal:%s|…]]` at line 247, `p._demo`, `p._displayAll`) are never reached with a non-empty list through the templates. If they are called directly on a documentation page, they produce an ordinary red link `Portal:X` in the main namespace, not an error.

**Lua 5.1 compatibility (Scribunto uses Lua 5.1):** only `local`, `~=`, `if/then/end`, `return` and a table constructor are used. Nothing version-specific.

## 4. Was it tested locally?

**No. It could not be run locally.** There is no Lua interpreter on the machine: `which lua lua5.1 lua5.3 lua5.4 luajit` found nothing, and the Python `lupa` binding is not installed. No new dependency was installed for this. The review above is by reading only. The fixed file and the diff are in the scratch folder (`Portal.fixed.lua`, `Portal.diff`), produced by an exact string replacement that was checked to match exactly once each.

## 5. How to test on the wiki without saving (do this before saving)

dag has **TemplateSandbox** and **Scribunto** (FACT: `siprop=extensions`), so you can preview without saving:

1. Open `Module:Portal` → Edit. Apply the two insertions.
2. **Debug console** under the editor: type `=mw.site.namespaces.Portal` and press Enter. Expect `nil`. Then type `=#p._checkPortals({'Ghana'}, {})` and expect `0`.
3. **"Preview page with this template"** box under the editor: enter `Afrika` (an article that uses the module) and click "Show preview". Expect **no** red `Lua bi niŋ dede` text and no portal box.
4. Save only if 2 and 3 pass.

After saving:

5. Run the same `action=parse` as in section 1 (or open `Afrika` with `?action=purge`). There should be no error and no `Pages with script errors` category from these templates. The category count falls gradually as pages are re-rendered.

## 6. Rollback

Restore **Module:Portal revid 73545** from the page history, or undo the edit. Module:Portal bar is not edited (its revid stays 67047).

## 7. Who can apply and where to post

- **Anyone with an account.** Scribunto modules are not interface pages, so no interface-admin right is needed. Both modules have empty protection (FACT). dag has 0 interface administrators, and that does not matter here.
- The real alternative is a Portal namespace, but only if the Dagbani community actually wants portals. That needs a community discussion and then a `#Wikimedia-Site-requests` task on Phabricator. The guard can go in now either way; it switches itself off if the namespace is ever added.
- **Where to post:** `Wikipedia:Mabiligu dundɔŋ` (dag village pump; last edit 2026-11-16) **before** editing. Then put a copy or summary on `Module talk:Portal` (does not exist yet; posting creates it). Wait a reasonable time (for example a few days) for objections, because 444+ articles change how they look.

## 8. Ready-to-post message (English; needs a Dagbani translation by a native speaker)

> **Heading:** Fix for the Lua error from {{Portal}} and {{Portal bar}}
>
> Hello. Articles that use `{{Portal}}` or `{{Portal bar}}` show "Lua bi niŋ dede: … unrecognized namespace name 'Portal'" and go into "Pages with script errors". This is because Dagbani Wikipedia has no Portal namespace, and `Module:Portal` (line 154) asks for one.
>
> I suggest a small guard in `Module:Portal`: if the Portal namespace does not exist, the templates show nothing and add no category. If the community later wants portals, the namespace can be requested and the guard switches itself off. The exact 8 lines and a line-by-line review are here: [link to this note]. `Module:Portal bar` needs no change.
>
> The module is not protected, so any editor can apply it. To undo, restore revision 73545. Are there any objections? If not, I (or anyone) will apply it in a few days. Thank you! ~~~~
