# User manual

For editors on Hausa, Igbo and Yoruba Wikipedia. None of these tools saves anything for you: they fill the edit box or show a message, and you decide whether to publish.

## Turning a tool on

- **If your wiki has installed it as a gadget:** Preferences → Gadgets → tick the tool → Save.
- **To try it before that, on your account only:** ask someone on the project for the file `<tool>.bundle.js`, create the page `User:<your name>/<tool>.js` with its content, then add this line to `User:<your name>/common.js`:

  ```
  mw.loader.load( '/w/index.php?title=User:<your name>/<tool>.js&action=raw&ctype=text/javascript' );
  ```

  To turn it off, delete the line.

## Reference Rescue (Hausa, Yoruba)

Use it when a translated article shows red "Cite error … no text was provided for refs named …".

1. On the article, click **Fix missing references** (in the page tabs) or open **Edit source**.
2. Click **Find missing references** next to "Show changes".
3. The tool reads the article this page was translated from, copies the missing reference text into the edit box and fills in the summary.
4. Read the report above the box:
   - **copied**: what was put back;
   - **not found**: references the source article does not have either — fix those by hand;
   - **template missing / old parameters**: the reference uses a template your wiki does not have, or one that does not know some parameters. It may still show an error.
5. Click **Show changes** to check, then **Publish changes**. Or click **Undo** to put the text back as it was.

It only works in the source editor. In the visual editor you will see a message with a link to the source editor.

## Hooked Letters (Hausa)

1. Open **Edit source** and click **Check letters**.
2. The panel lists words that may be missing a hooked letter, with how many times each appears.
3. **Go to** selects the next place in the text. **Replace this one** fixes that one place, then the list refreshes.
4. Names and words in other languages may be correct as they are. Change only what is really wrong. There is no "replace all" on purpose.

If you edited the text after checking, the tool asks you to check again. In the visual editor, the same word list shows as Edit Check suggestions once an admin has installed it.

## Citation Alert (Hausa, Igbo, Yoruba)

Nothing to click. Right after you save, if your edit added a citation error (for example a date the citation template cannot read), a yellow box above the page names the error with a **How to fix** link. Only you see it. Errors that were already on the page before your edit are not shown. Close it with ×.
