# TNUSRB SI Prep: Pending items

Everything else in this folder is finished. These four items remain.

1. **Tamil teacher's proofread.** The Tamil in the study pages and mock papers was written and checked by AI, and a person should review it, especially for the Tamil Eligibility Test.
2. **Full 2025 Tamil test.** That real test has only 65 of 100 questions because the scan is missing some. If you find the complete booklet on the TNUSRB site, ask Claude to redo it.
3. **2026 current affairs.** These were confirmed as of late Nov 2026. Re-check them a few weeks before your exam, and again when the next SI notification (tentatively around June 2027) is out.
4. **Samacheer unit numbers.** Only lesson names are given, since the unit numbers were not certain.

## How to open the site if the browser says "Access to the file was denied"
macOS blocks Chrome-type browsers from reading files in Documents. Either:
- Run `start-site.command` (double-click it, or in Terminal: `bash start-site.command` from the project folder). It opens http://localhost:8765/index.html. Keep that window open while studying.
- Or give your browser access: System Settings > Privacy & Security > Files and Folders > (your browser) > turn on Documents Folder (or Full Disk Access), then quit and reopen the browser.

## About the redesign
Pages use shared files in `assets/` (styles, scripts, data). Always open the site through `start-site.command` (http://localhost:8765), then hard-refresh (Cmd+Shift+R) after any rebuild.
Shortcuts: `/` or Cmd+K search, `j`/`k` next/previous topic, `m` mark done, `r` Revise mode, `f` focus, `t` theme. In papers: A-D or 1-4 answer, arrow keys move, `F` flag.

## Added in the refinement round
5. **Physical tests page (22).** The official TNUSRB documents could not be opened, so the physical standards on page 22 come from two coaching sites and are marked "confirm". Check them against your hall-ticket notification. Items marked ⚠️ have no numbers.
6. **Tamil edits.** About 25 Tamil questions were reworded or replaced in the last quality pass (from the model's own knowledge). Add them to the Tamil teacher's proofread.
7. **2026 facts** on pages 09 and 18 were re-checked on the web on 28 Nov 2026. Re-check again before the exam.

## How to start the site on any computer
Needs Python 3 only. Windows: double-click `start-site.bat`. Mac: double-click `start-site.command`. Linux: run `sh start-site.sh`. All three run `serve.py`, which opens the site in your browser (default http://localhost:8765).
