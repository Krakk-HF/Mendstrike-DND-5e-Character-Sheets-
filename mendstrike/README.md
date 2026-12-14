# Mendstrike 1.6

Install the [Mendstrike manifest](https://krakk-hf.github.io/Mendstrike-DND-5e-Character-Sheets-/mendstrike/docs/manifest.json?v=1.6.0) in Owlbear Rodeo. The hosted extension and Windows companion use the same sheet, 23 themes, combat tools, and import preview.

## Run an encounter

- Players open **Encounter → Share my initiative and portrait with GM**. The GM chooses **Sync shared player characters**. Sharing sends the character name, initiative modifier and a small portrait.
- The GM can also add selected map tokens or type a combatant name and modifier. Expand an entry to edit its HP, notes, visibility, or initiative. Linked tokens follow map name and visibility changes while the GM panel is open.
- **Start combat** rolls each participant once. The upper-left portrait list follows the active turn. **Previous turn** and **Next turn** change the active combatant and round. Equal rolls keep roster order and the GM can edit totals.
- Hidden combatants and GM notes stay in the originating browser. Players reconnect to the public order through scene metadata. A room with multiple GMs should designate one encounter operator. Windows stores an independent roster for in-person games.

## Chat and roll sharing

**Party** accepts messages, /roll 2d6+3, /r d20, /check stealth, /save wis and /init. Sheet buttons roll privately by default. Enable **Share my sheet rolls** to send their results to the party. Optional Rumble mirroring posts the resolved roll through its chat integration.

On Windows, choose **Party → Discord roll sharing → Connect Discord webhook**. The webhook stays in memory until disconnect or exit. In Owlbear, deploy the included discord-relay/worker.js to a Cloudflare Worker and set two Worker secrets, DISCORD_WEBHOOK (the channel webhook URL) and ACCESS_KEY (a long random password). The GM enters the worker HTTPS URL and access key in **Party → Discord roll sharing**. The GM panel must be open to forward player rolls. Use a single relay per room to avoid duplicate posts. Discord sharing sends public rolls in one direction.

## Transfer character sheets

- **Files → Google Sheets** includes a two-column Field,Value template. Preview a readable Google Sheets link, or download a private tab as CSV and choose that file. Preview and select the fields to update. Current HP starts unchecked on updates. A new character can start at maximum HP. Ability abbreviations, skill names and saving throws such as WIS save are recognized. Changes flow into Mendstrike.
- **Files → Import character PDF** reads supported fillable fields first, then tries local text extraction and English OCR. For unfamiliar layouts, review the extracted text and map fields manually. No sheet is sent to an OCR service.
- **Files** exports a 5e-style PDF reference with journal and recent party activity, or a restorable JSON backup. Character edits autosave on this device. Undo and redo retain the last ten sheet edits. The Party feed stays local to the open session.
- Windows uses the installed Microsoft Edge WebView2 Runtime. On first launch it reads the earlier Mendstrike character.json when available. Version 1.6 saves its own profile under LocalAppData/Mendstrike/DesktopProfile. Full-body art can be changed or cleared in Files.

## Build and verify

Run the Node tests with node --test mendstrike/tests/*.test.cjs. On 64-bit Windows, extract the Microsoft.Web.WebView2 NuGet package (tested with 1.0.2903.40), then run windows/build.ps1 with -WebViewSdk pointing to the extracted package and -OutputFolder pointing to the desired folder. Optional -ArtFolder supplies full.png, portrait.png and desktop-seed.json for a personalized build. Run the resulting executable with --self-test and an absolute result-file path for an isolated desktop smoke test.

GitHub Pages serves this repository from main, root. The extension lives in mendstrike/docs. PDF.js and Tesseract power local PDF reading and recognition. Their licenses are in the corresponding asset folders.
