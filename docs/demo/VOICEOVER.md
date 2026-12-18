# Demo video: narration script

One line per step. Record your own voice for each line at http://localhost:6010/booth (`pnpm recorder`); a line you do not record uses the generated voice "Jenny (Dioco)" made with Piper. The same text is the caption on screen.

| # | On screen | Narration |
|---|---|---|
| 1 | Title card | Proven tools for African Wikipedias. Three small tools that big Wikipedias already rely on, now built for Hausa, Yoruba and Igbo Wikipedia. Everything you are about to see is live, on real Hausa Wikipedia, on a normal editor account. |
| 2 | The problem (title card) | Small Wikipedias grow through translation and new editors. That brings three everyday problems: references that break when an article is translated, missing hooked letters, and citation errors that nobody notices. |
| 3 | Your common.js on Hausa Wikipedia (the personal-script way) | First, how the tools reach editors. We are not administrators of Hausa Wikipedia, so we ran the tools the way any editor can: as personal scripts on our own account. Everything you will see on Hausa Wikipedia was done this way. |
| 4 | Test wiki: Preferences → Gadgets, tick 3 boxes, Save | The easier way comes once an interface admin adds them. Then any editor just ticks a box in Preferences, under Gadgets. Here is that screen on our test wiki, which runs the same software as Wikipedia. Tick the three tools, save, and they are on. No code. |
| 5 | Broken Hausa article (Babban Dajin Northumberland) | Tool one: Reference Rescue. This article was translated from English, and its references broke. Readers see red error messages instead of sources. |
| 6 | Reference Rescue notice | The tool notices the problem by itself, and shows this notice to the editor. One click opens the fix. |
| 7 | Reference Rescue panel in the editor | In seconds, the tool found the two missing references in the original English article, and copied them into the Hausa text. |
| 8 | Show changes button | The editor checks the change before anything is saved. The tool never publishes by itself. |
| 9 | Wikipedia diff | This is Wikipedia’s own comparison. The two missing references are now filled in, and the red errors are gone. The editor decides whether to publish. |
| 10 | Hausa article in the editor (Jamus) | Tool two: Hooked Letters. Hausa uses special hooked letters, and on many keyboards they are hard to type, so words get written without them. |
| 11 | Hooked Letters list | In the editor, one click lists the words that may be missing a hooked letter, with the correct spelling next to each one. |
| 12 | Replace one word | One more click puts the right letter in. The word list belongs to the community, and Hausa speakers can review it. |
| 13 | Draft in the sandbox | Tool three: Citation Alert. A new editor writes a draft, and adds a source with a date written the wrong way. |
| 14 | Alert after saving | Right after saving, the editor sees a private message: your edit added a citation error, with a link explaining how to fix it. No bot, no public warning, no waiting. |
| 15 | Fixed draft, alert gone | The editor fixes the date and saves again. The error and the alert are gone. |
| 16 | End card | Real wiki, real articles, and the editor stays in control. Any editor can try these tools today. Proven tools for African Wikipedias. |

## How the tools were installed (what line 3 and 4 say)

- **What we did:** we are not administrators of Hausa Wikipedia, so every live run used personal user scripts on our own account (`User:Essa237/common.js`). Any editor can do this; it affects only them.
- **The easy way, after an interface admin installs them:** Preferences → Gadgets → tick the tools → Save. Shown on a local test wiki (MediaWiki 1.47.1, Hausa) set up exactly as `docs/admin-guide.md` section 3 says.
