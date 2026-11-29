# TNUSRB SI (Taluk & AR) Preparation

A free, offline-friendly study site for the TNUSRB Sub-Inspector written exam: 22 study pages, an exam-intelligence handbook, 10 original mock papers, 5 real past papers, flashcards and a progress dashboard. Content is in Tamil and English.

**Live site:** see the repository's "About" link (GitHub Pages).

## Use it
- Online: open the live site. Progress is saved in your own browser.
- Offline: install Python 3, then run `start-site.bat` (Windows), `start-site.command` (Mac) or `sh start-site.sh` (Linux). It opens http://localhost:8765.

## Contribute / update content
- Past papers are stored **encrypted**. To add one: put the PDF in `_private/pdf/<year>/` (git-ignored), add its entry to `_src/pyq/papers.json`, run `python _build/encrypt_pdfs.py` (needs `pip install cryptography`), then `python _build/build.py`. Never put a plain PDF under `D4-Question-Papers/`; the build and CI both refuse it.
- Edit the source in `_src/` (study pages in `_src/d1`, handbook in `_src/d2`, papers in `_src/d3`) or the shared assets in `_build/assets`.
- Rebuild locally with `python _build/build.py` (add `--check` to only validate).
- Push to `main`. GitHub Actions rebuilds and redeploys the site automatically (about 1-2 minutes).

## Layout
| Path | What |
|---|---|
| `_src/` | Source fragments, spec, past-paper analysis |
| `_build/` | Build scripts and shared assets |
| `D1-Study-Content/`, `D2-...html`, `D3-Mock-Papers/`, `assets/`, `*.html` | Generated site |
| `D4-Question-Papers/` | Encrypted past papers (`enc/<year>/*.pdf.enc`), `vault.json`, and the viewer page |
| `_private/` | Local only, never published: plain PDFs, paper text, and `passphrase.txt` (the access phrase) |
| `question-papers.html` | The past-papers library page |
| `reference/answer-keys/` | Official answer-key PDFs |
| `PENDING-TODO.md` | Open items |

## Accuracy notice
The Tamil text was written and checked by AI and has not yet been proofread by a Tamil teacher. Physical-test standards and 2026 current affairs must be confirmed against the official TNUSRB notification. See `PENDING-TODO.md`.

## Access phrase for the past papers
The past-paper PDFs are encrypted (AES-256-GCM, key from PBKDF2-SHA256, 600,000 rounds). Friends enter one access phrase in the browser; it never leaves their device. The phrase is in `_private/passphrase.txt` on the owner's computer. Anyone who has the phrase can open and save the papers, and there is no way to remove one person without changing the phrase (`python _build/encrypt_pdfs.py --rotate`, then publish again).
