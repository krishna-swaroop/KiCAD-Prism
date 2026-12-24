# System Builder walkthrough: first-time electrical integration engineer

## 1. Model, date and task outcome

- Model: Haiku 5.5 (claude-haiku-5-5). Reasoning level: not known to me.
- Date: 24 Dec 2026 (the date shown in the app).
- Prefix: "Hana". Items I made: device "Hana Fan" (HANA-FAN-4010), system "Hana Switch".
- Style standard read: the interface style guide (contribute/ui-style). No other repository content was read.

| Task | Result |
| --- | --- |
| 1. Add bought-in unit "Hana Fan", J1 with 4 pins (1 GND, 2 +12V, 3 TACH, 4 PWM) | Done. Saved as v2 with the connector. |
| 2. System "Hana Switch" with carrier at commit 34d9ccc and LAN969x module, joined through the matching connectors | Partly. Module added at 70d804c. Carrier added at its latest commit 5ad024e, not 34d9ccc; I found no way to choose a commit. Joined J202 (carrier) to J1 (module) with "Join 101 by net name". |
| 3. Add the fan and connect it to a fan connector on the carrier | Not done. Hana Fan is not offered in the Add picker. |
| 4. Harness for the fan (wires, housing, contacts, twist, sleeve, 300 mm, printout) | Not done. No fan in the system. |
| 5. 3D view with the fan, move the fan | Partly. 3D loads with carrier and module and the joined mate. No fan to move. |
| 6. Trace the fan's TACH signal to the chip | Partly. Traced from the carrier's fan header (J2201) with Find: see log. The fan end could not be shown. |
| 7. Undo and redo, delete and restore, export a revision | Partly. Move, undo, delete of the mate, undo (mate restored with 1/1 joined), redo all worked. Export revision is blocked by an error. I did not accept it. |
| 8. Two steps again in a narrow window (900 px) | Done: sheet and 3D. |
| Empty, loading, error states | Empty seen: Library Catalog ("No components") and the Harness canvas. Error seen: export blocked. Loading not seen: 3D appeared within about 4 seconds. |

Other actions I took: on Hana Fan's Release Review tab I opened "Move to In progress", which asks to confirm a review decision. I cancelled it because confirming a review decision is outside the brief, so the device is still Open. I also accidentally added an unnamed "Section" to Hana Switch and deleted it again; the system has no sections now. I left the other tester's device and system alone.

## 2. Log

Library and device (Part 1, step 1)
- Opened Library Manager. The Catalog tab is empty ("No components"). I moved to Devices, which lists one other device.
- Clicked New. The New device dialog asks for manufacturer, part number and description. Name shows the grey text "Power supply"; I could not tell whether it was a placeholder or a value until I typed over it.
- Created Hana Fan. It opened on the Connectors tab: "No 3D model", "No connectors".
- Clicked + in Connectors. J1 was added with "No pins". Clicked "No pins", which opened the pins dialog. Added rows with "+ Pin" and typed the names GND, +12V, TACH, PWM. The footer read "1 connector · 4 pins named". Saved the dialog, then saved the device. The toast said "Connectors saved in a new revision" and the version moved to v2.

Carrier and module (step 2)
- Systems, then New system, name "Hana Switch". The sheet opened blank with Sheet, Harness and 3D tabs, and a centre "+ Add".
- Clicked Add. The picker lists BOARDS (two openswitch boards, each with a hash: carrier 5ad024e39009, module 70d804c2dcc5), and PACKAGES. There was no DEVICES group on these first opens, so I did not know whether devices belong in it. Later the DEVICES group appeared, showing only the other tester's device.
- Clicked the carrier. The board appeared as a dashed ghost in the centre of the sheet, and Add stayed on. I clicked Select and then the ghost, which turned solid. The side panel shows "Source: Commit 5ad024e" as plain text, not a control.
- The brief says commit 34d9ccc. I tried: clicking the commit text (nothing); typing 34d9ccc into the Add search ("No matches"); opening the project. On the project's History tab 34d9ccc is listed ("change fan tach pullup from 5v to 3.3v"). Its eye icon tooltip reads "Open this commit in the visualizer". The visualizer shows "Viewing commit 34d9ccc (1 commit behind latest)". After returning to Systems and reopening Add, the carrier still showed 5ad024e39009. So I placed the carrier at its latest commit.
- Add the module: picked openswitch-lan969x. It appeared as a ghost over the carrier, and the Boards list did not yet count it. I clicked Select; the ghost stayed. I clicked an empty spot to the right, and it placed at commit 70d804c with connector J1 (QSH-060-01-L-D-A-K-TR, 121 pins). The carrier's J202 is QTH-060-01-L-D-A-K-TR, 121 pins. Those look like a mating pair.
- Clicked Mate. Green handles appeared on every connector. I guessed that clicking one handle on each connector would create a mate. The panel opened as M1 with "No pins joined", warnings "QSH-060-01-L-D-A-K-TR is not in the catalog" and "QTH-060-01-L-D-A-K-TR is not in the catalog", and Pins tabs Joined 0 / Free. "Join 101 by net name" joined 101 pins. A new warning said "M1: 40 pins have no partner". The status bar moved to 1 error, 24 warnings.

Fan (step 3) and harness (step 4)
- Used Find to look for the fan nets: FAN_PWM, FAN_PWM_3V3, FAN_TACH, FAN_TACH_3V3, all on the carrier.
- Went back to Systems, reopened Hana Switch, clicked Add, searched "Hana" ("No matches"), then "Fan". The picker lists DEVICES with the other tester's device, not Hana Fan. I reloaded the app, reopened the system and searched "Fan" again: same result.
- Opened Hana Fan's Release Review. Release readiness: Connectors ticked; 3D model "None" crossed; Mating parts "J1" crossed; Positions "J1" crossed. Decision: Open, with "Move to In progress" and "Move to Archived" (disabled). I suspect the picker shows devices only after review, but I could not confirm it. I cancelled the review dialog rather than confirm it.
- Harness tab: blank canvas with All harnesses, New harness, Wiring/Layout/Parts, Missing only, Patch connector, Arrange. No empty-state text. Without a fan I could not design a harness.

3D and TACH trace (steps 5 and 6)
- 3D tab: carrier with module stacked on it, the joined mate counted as "Mates joined 1 / 1" with a green bar, and the SFP cage and connectors visible. Loaded in about 4 seconds, no preparing message.
- Trace with Find, which shows the net, the pin and where it ends:
  - FAN_TACH_3V3: carrier J2201 pin 3 ("Not connected") to chip U202 B4. J2201 is the BM04B-SRSS-TB, 5-pin header that I took to be the fan header.
  - FAN_TACH: carrier J202 pin 109 ("Pin not joined openswitch-lan969x J1") to U202 A4Y.
  - FAN_PWM: J202 pin 111 to U202 A1.
  The fan itself is missing, so the trace starts at the carrier connector.
- Find bug: the query box kept my old text, and closing it with X did not clear it. The next search appended to the old text ("FAN_TACHFAN_TACH…") and showed "No matches". Select-all did not clear it for me; 40 Backspace presses did.
- Shortcut bug: after the Find box had closed, my typed letters went to the canvas. The "A" key opened the Add picker. I tested it on a clean canvas and the picker opened again.

Undo, delete, export (step 7)
- Moved the module block down. The mate re-routed itself. Undo icon became active. Undo moved the block back.
- Selected the mate and pressed Delete. Both connectors became free and the status bar showed 0 errors, 0 warnings. Undo restored the mate with 1/1 joined.
- Export revision: dialog "Export revision 1" with an optional Label. I entered "Hana rev 1" and clicked Export. The field then showed "1 unaccepted error" and Export stayed enabled. The error list in the status bar says: "openswitch-10x10g-carrier J202: schematic and PCB nets disagree on pin 7 (/SOM/MGMT.D0_P vs PCB /MGMT.D0_P), pin 9, pin 11, pin 13, pin 15 and 47 more", with an "Accept" button. I did not click Accept: it changes board data and I was not asked to decide which net name is right.

Sections (incidental)
- The side panel's Sections + added a "Section" straight away. No dialog, no name field. The panel shows "Section / Section" with a trash icon. I repeated this to be sure. Delete removed it with no confirmation and no toast that I saw.

Narrow window (step 8)
- At 900 px: Find became a magnifier with no label, the side panel took about 40% of the width, and the module block was pushed off the right edge of the sheet.
- 3D at 900 px: the model was clipped on the left and right. My first 3D capture at this step was full width because the size reset when I changed tabs; I set the size again and captured the narrow view.

## 3. Problems

Severity: blocker, major, minor. "Seen" is how often I saw it.

| # | Step | Problem | Style guide section | Suggested fix | Severity | Seen |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 3 | Hana Fan is not offered in the Add picker, and nothing says why. The DEVICES group is absent on some opens and shows only the other tester's device when present. The device's Release Review shows the readiness gaps, but the picker does not link to them. | States (empty and missing: say what is missing and the next step); Principles: show the state, don't explain it | Show unready devices in the picker with a state badge (e.g. Open, not released) and the next step. Or let the user add a device and see its readiness in the same place. | Blocker | 3 times (search "Hana", search "Fan", after reload) |
| 2 | 2 | No way to choose a board commit in the System Builder. The board is placed at the latest commit; the commit row is plain text. The visualizer can open 34d9ccc, but nothing there adds it to a system. | Components (one look per job); Principles: show the state | Make the commit row a control that lists the project's commits, or add a commit step to Add board. | Blocker (for this brief) | 3 times |
| 3 | 7 | Export is blocked by "1 unaccepted error". The dialog does not name the error or link to it. The error line lists 5 pins and "47 more", and its only action is "Accept". | States (error: what failed and what to do); Interface text (a button names its action with a verb) | Show the failing pins in the export dialog with a link to each. Label the action with what it does (e.g. "Accept SOM net names"). Show a reason when Export is disabled. | Major | 2 times |
| 4 | 2 | Adding a board is two steps with no instruction: pick, then click the sheet. The board follows the pointer and Add stays on. My first placement landed on top of the carrier. | Principles: show the state; One look per job | Place the board at the pointer and show the placement state, or place it in free space. Turn Add off after one placement. | Major | 2 times |
| 5 | 7 | Sections + adds an unnamed "Section" at once, with no dialog or name field. Delete removes it with no confirmation or Undo toast. | Components (a new item opens a dialog or sheet); Destructive actions (reversible: toast with Undo) | Open a small dialog to name the section first. Show a toast with Undo after delete. | Major | 2 times |
| 6 | 6, 7 | Find keeps its last query. X closes it without clearing, so a new search appends to the old text. Letter keys fire canvas shortcuts when focus is lost: "A" opens the Add picker. | Principles: show the state; Components | Clear the query on close and focus the field when it opens. Ignore single-letter shortcuts unless the canvas has focus. | Major | Find text: 3 times. Shortcut: 2 times |
| 7 | 2 | Mate: "QSH-060-01-L-D-A-K-TR is not in the catalog" and the QTH warning say what is wrong but not the next step. "40 pins have no partner" follows the join with no list. Status bar warnings rise to 24. | Interface text: "what stays" includes the next step | Link each catalog warning to the part, with an Add action. Give the unmatched pins a filter, and link the warning count to them. | Minor | 2 times |
| 8 | 2 | Mate mode: green handles appear on every connector with no instruction. I had to guess that two clicks create a mate. | Interface text: show the state, don't explain it (show the next step as state, e.g. a highlighted first connector) | Show the selected first connector, then the next step as a state change on the second. | Minor | Once |
| 9 | 4 (harness, empty) | Harness canvas is blank: no icon, no words, no next step beyond the New harness button in the header. | States (empty: an icon and two or three words; add a button only if it does the next step) | Add an icon and "No harnesses yet" with a New harness button in the canvas. | Major | Once |
| 10 | All screens | Status bar counts are bare numbers: "21 electrical", "24 warnings", "6 notes". I did not know what "21 electrical" measured. | Interface text: a value needs a label or unit | Name each count and make it open the list of items. | Minor | Each screen (3+ times) |
| 11 | 2, 7 | In the mate pin lists, the icon in each row (a circle with a slash) has no visible meaning. Free pins show "—" under Joined to. | Components (don't use one icon for two meanings); States (show the state as text) | Show the state as text ("Not connected", "Joined to ..."). Avoid icon-only state. | Minor | 2 times (each row) |
| 12 | 1 | New device form: Name shows grey "Power supply". I could not tell a placeholder from a value. | Interface text (sample values read as real data) | Use a plain placeholder such as "Name", as the New system dialog does. | Minor | Once |
| 13 | 3 (Release Review) | Move to In progress opens "Review note (recommended)" with the placeholder "Summarize the evidence and decision...". The label and placeholder explain the task. | Interface text: "Would the user have wondered?"; Principles: show, don't explain | Drop "(recommended)" and the placeholder sentence. Make a required field a visible state. | Minor | Once |
| 14 | 3 (Release Review) | Release readiness lists crosses for 3D model, Mating parts and Positions with no link to where each is fixed. | Principles: show the state; Components (one look per job) | Make each row a link to its tab (3D, Connectors). | Minor | Once |
| 15 | 8 | At 900 px: Find becomes an unlabelled magnifier, the side panel takes about 40% of the width, and the sheet's module block is pushed off screen. The 3D model is clipped. | Principles: show less by default | Collapse the side panel to a drawer or sheet under about 1000 px. Keep Find labelled. | Major | 2 times |
| 16 | 7 | Undo and redo icons are grey after reopening a system and no reason is shown. I did not confirm whether the history was cleared by the reload or by something else. | Principles: show the state | Keep history for the open session and label the reason when Undo is empty. | Minor | Once |

## 4. What worked well

- Devices: the new-device form is short, and the connector panel shows "4 pins" with "4 · 4 named" once pins are set.
- Pins dialog: a table with Pin and Name, a footer that counts named pins, and a CSV paste option. Fast to fill.
- Join by net name: one button joined 101 of 121 pins by matching names.
- Mate panel: the two connectors sit side by side, with Joined and Free tabs and a filter. Easy to follow once joined.
- Find: each result gives the net, board, pin and where it ends. Clicking a result highlights it on the sheet, which made the TACH and PWM routes easy to read.
- Undo and delete: deleting the mate and undoing it restored the mate with its joins. The move re-routed its wire.
- 3D: loaded in about 4 seconds. It shows the module stacked on the carrier, and the mate counter reads 1/1 with a green bar.
- Release readiness: each check has a tick or cross, so the gaps are visible at a glance.
- Library Catalog empty state: "No components" with an icon.

## 5. Screenshots (one per screen)

[01-home.jpg](01-home.jpg): Projects gallery with the two boards.
[02-library-manager.jpg](02-library-manager.jpg): Library Manager, Catalog tab, empty.
[03-devices.jpg](03-devices.jpg): Devices list, one other device, not mine.
[04-new-device.jpg](04-new-device.jpg): New device dialog, empty.
[05-new-device-filled.jpg](05-new-device-filled.jpg): New device dialog filled for Hana Fan.
[06-device-created.jpg](06-device-created.jpg): Hana Fan created, Connectors tab, no connectors.
[07-add-connector.jpg](07-add-connector.jpg): J1 added with no pins.
[08-pins-editor.jpg](08-pins-editor.jpg): Pins dialog for J1, empty.
[09-pin-row-added.jpg](09-pin-row-added.jpg): Pins dialog with first pin row.
[11-pin2-added.jpg](11-pin2-added.jpg): Pins dialog with two rows.
[12-pins-four.jpg](12-pins-four.jpg): Pins dialog with GND, +12V, TACH, PWM named.
[14-device-saved.jpg](14-device-saved.jpg): Device after saving connectors (v2 saved).
[15-systems-list.jpg](15-systems-list.jpg): Systems list before Hana Switch, one other system.
[16-new-system.jpg](16-new-system.jpg): New system dialog.
[17-system-created.jpg](17-system-created.jpg): Hana Switch, empty sheet.
[18-add-menu.jpg](18-add-menu.jpg): Add picker with two boards and a package.
[19-carrier-picked.jpg](19-carrier-picked.jpg): Carrier as a dashed ghost after picking.
[20-carrier-selected.jpg](20-carrier-selected.jpg): Carrier board panel with commit 5ad024e.
[21-commit-click.jpg](21-commit-click.jpg): Board panel after clicking the commit (no change).
[22-search-34d9ccc.jpg](22-search-34d9ccc.jpg): Add picker, search 34d9ccc, no matches.
[24-carrier-project.jpg](24-carrier-project.jpg): Carrier project page with latest commit.
[26-history.jpg](26-history.jpg): Project History tab showing 34d9ccc.
[27-hover-eye.jpg](27-hover-eye.jpg): Tooltip on the commit's eye icon.
[28-visualizer-34d9ccc.jpg](28-visualizer-34d9ccc.jpg): Visualizer viewing commit 34d9ccc.
[30-picker-after-visualizer.jpg](30-picker-after-visualizer.jpg): Add picker after viewing the commit (still latest, text only).
[31-lan969x-placed.jpg](31-lan969x-placed.jpg): Module as a dashed ghost over the carrier.
[33-lan969x-click-place.jpg](33-lan969x-click-place.jpg): Module placed at commit 70d804c.
[34-mate-tool.jpg](34-mate-tool.jpg): Mate mode with green handles.
[35-mate-clicked.jpg](35-mate-clicked.jpg): Mate M1 created, joined 0 pins, catalog warnings.
[36-mate-joined.jpg](36-mate-joined.jpg): Mate M1 with 101 pins joined and 40 with no partner.
[37-find-fan.jpg](37-find-fan.jpg): Find results for FAN.
[38-find-fan-pwm-result.jpg](38-find-fan-pwm-result.jpg): FAN_PWM net panel, J202 pin 111.
[43-find-fan-tach-list.jpg](43-find-fan-tach-list.jpg): Find box with accumulated query text.
[45-find-fan-tach-result.jpg](45-find-fan-tach-result.jpg): FAN_TACH net result (text).
[46-find-fan-tach-3v3.jpg](46-find-fan-tach-3v3.jpg): FAN_TACH_3V3 result (text).
[47-add-picker-hana.jpg](47-add-picker-hana.jpg): Add picker with "Hana" search, no matches.
[48-add-picker-fan.jpg](48-add-picker-fan.jpg): Add picker with "Fan" search, Devices lists the other device only.
[49-add-picker-fan-reloaded.jpg](49-add-picker-fan-reloaded.jpg): Same after reload.
[50-hana-release-review.jpg](50-hana-release-review.jpg): Hana Fan Release Review, readiness and decision.
[51-hana-move-in-progress.jpg](51-hana-move-in-progress.jpg): Review decision dialog (cancelled).
[53-harness-tab.jpg](53-harness-tab.jpg): Harness tab, empty.
[54-3d-first.jpg](54-3d-first.jpg): 3D view of carrier and module, mate joined.
[55-sheet-before-undo.jpg](55-sheet-before-undo.jpg): Sheet before undo.
[56-after-undo.jpg](56-after-undo.jpg): Sheet after undo (history empty after reload).
[58-moved-lan.jpg](58-moved-lan.jpg): Module moved, mate re-routed, undo now active.
[60-mate-deleted.jpg](60-mate-deleted.jpg): Mate deleted, both connectors free, 0 errors.
[61-mate-restored.jpg](61-mate-restored.jpg): Mate restored by undo, 1/1 joined.
[62-export-revision.jpg](62-export-revision.jpg): Export revision dialog with Label.
[63-exported.jpg](63-exported.jpg): Export blocked: "1 unaccepted error".
[64-error-list.jpg](64-error-list.jpg): Status bar error with Accept button.
[65-narrow-sheet.jpg](65-narrow-sheet.jpg): Sheet at 900 px.
[67-narrow-3d-again.jpg](67-narrow-3d-again.jpg): 3D at 900 px, clipped.
[68-sections-plus.jpg](68-sections-plus.jpg): Sections + created an unnamed Section.
[69-section-deleted.jpg](69-section-deleted.jpg): Section deleted, no confirmation.
[70-section-retry.jpg](70-section-retry.jpg): Section created again (repeat of step 68).
[71-a-key-on-canvas.jpg](71-a-key-on-canvas.jpg): Add picker opened by the A key on the canvas.
[73-final-state.jpg](73-final-state.jpg): Final state of Hana Switch.

## 6. Viewer role

Method. I opened the app as a viewer (the header reads "Viewer, sign-in off" and the sheet header reads "View only"). I used only the mouse and keyboard. I did not click Create, Accept or Save, and I did not type into any field. I read Hana Switch and Sol Switch (Sol read only). The viewer screenshots are named v-01 to v-44, plus v-35b and v-35c. I spent about 25 minutes, more than the 10 asked, because of the edit-control checks.

What a viewer reaches:

| Area | Result | Screenshots |
| --- | --- | --- |
| Systems list | Both systems listed with revision and date. No New system button. | [v-02-systems-list](v-02-systems-list.jpg) |
| Sheet, Hana and Sol | Readable: boards, mate M1, link L1 on Sol, side panel with progress bars and counts. Header says View only. | [v-03-hana-sheet](v-03-hana-sheet.jpg), [v-17-sol-sheet-viewer](v-17-sol-sheet-viewer.jpg) |
| Harness, Wiring (Sol) | Readable: four wires with net names GND, +5V0, FAN_TACH_3V3, FAN_PWM_3V3. | [v-18-sol-harness-wiring-viewer](v-18-sol-harness-wiring-viewer.jpg) |
| Harness, Layout (Sol) | Readable: two housings, 300 mm bundle, wire gauge 28 AWG. The bundle length and gauge look like inputs; a click shows no focus ring, so I could not tell whether they are read only. | [v-19-sol-harness-layout-viewer](v-19-sol-harness-layout-viewer.jpg), [v-21-bundle-field-focus-viewer](v-21-bundle-field-focus-viewer.jpg) |
| Harness, Parts (Sol) | Table of housings, contacts, wires and sleeve. "5 not chosen" in orange. Download menu lists Drawing PDF, Wire list, Connector tables, BOM, Mating list, Continuity checklist (PDF and CSV) and Labels. | [v-22-sol-parts-viewer](v-22-sol-parts-viewer.jpg), [v-23-sol-download-menu-viewer](v-23-sol-download-menu-viewer.jpg) |
| Harness with no links (Hana) | "No links yet" with an icon. | [v-14-harness-viewer](v-14-harness-viewer.jpg) |
| 3D (Sol) | Carrier, module and a grey plate are drawn. "1 bundle not routed" at the top right. No bundle and no Sol Fan visible. | [v-25-sol-3d-viewer](v-25-sol-3d-viewer.jpg) |
| One trace | Find "GND", then the result: net panel with pins per board, link L1 and fan pin J1.1. J2201.MP shows "No wire". | [v-26-find-gnd-viewer](v-26-find-gnd-viewer.jpg), [v-27-find-gnd-trace-viewer](v-27-find-gnd-trace-viewer.jpg) |
| Used by link | Parts, Used by C1 opens the C1 connector view with its pin table and wires. | [v-41-used-by-C1-click-viewer](v-41-used-by-C1-click-viewer.jpg) |
| Revisions | One row: Revision 1, Fan harness, guest@local, 24/12/2026. Clicking the row does nothing. | [v-30-revisions-viewer](v-30-revisions-viewer.jpg), [v-31-revision-row-click-viewer](v-31-revision-row-click-viewer.jpg) |
| Sheet Export | Click gives no response. | [v-32-sheet-export-viewer](v-32-sheet-export-viewer.jpg) |
| Keyboard | Delete on a selected mate, M, L, A, P and Cmd+Z: no visible change. | [v-07-delete-key-viewer](v-07-delete-key-viewer.jpg) to [v-12-undo-key-viewer](v-12-undo-key-viewer.jpg) |
| Drag | Dragging the carrier block and the C2 connector selects them but does not move them. | [v-13-drag-block-viewer](v-13-drag-block-viewer.jpg), [v-42-drag-connector-viewer](v-42-drag-connector-viewer.jpg) |
| Settings | Connected accounts: sign-in off. Password: local passwords not enabled. Personal access tokens: a Create form with scope checkboxes. | [v-34-settings-viewer](v-34-settings-viewer.jpg), [v-35c-password-tab-viewer](v-35c-password-tab-viewer.jpg), [v-36-settings-tokens-viewer](v-36-settings-tokens-viewer.jpg) |
| Light theme | Not tested. No theme control in Settings, the header or the command palette (search "theme" gives no match). Changing a system setting needs your OK. | [v-37-palette-theme-viewer](v-37-palette-theme-viewer.jpg) |

Can a firmware or test engineer read and find what they need? For Sol, mostly yes, without edit rights: the pin tables, the net trace, the Parts list and the continuity downloads are all reachable. Three gaps stop me calling it complete: a voltage mismatch shows only as a warning under a green status (V1), the connector part for Sol Fan J1 is named two different ways (V2), and the 3D view does not show what the unrouted bundle is (V5).

Problems found as a viewer (worst first). "Basis" says whether I confirmed it by trying, by reading the screen, or whether it is a guess.

| # | Where | Problem | Style guide section | Suggested fix | Severity | Basis and screenshots |
| --- | --- | --- | --- | --- | --- | --- |
| V1 | Sol, Harness Wiring and Layout | Carrier pin 2 (+5V0) is joined to fan pin 2 (+12V). The only signal is a warning line. The status bar says 0 errors, and Pins wired shows 4 / 4 with a green tick. | States (error: what failed and where); Principles: show the state | Make a voltage mismatch an error: count it in the status bar and stop Pins wired showing green until it is resolved. Name both nets in the harness panel. | Major | Confirmed by reading the wiring table and warnings: v-41, v-20, v-18 |
| V2 | Sol, link L1 panel and harness Layout | Sol Fan J1 is XHP-4 in the harness panel and Parts, but the link panel says "BM04B-SRSS-TB is not in the catalog" and "Sol Fan J1 has no MPN". BM04B-SRSS-TB is the carrier's mating part. A test engineer cannot tell which part is fitted. | Interface text (one name per thing); Principles: show the state | Show the fitted part and the mating part on separate lines, each under its own connector name. | Major | Confirmed by reading the text: v-29, v-17, v-20. The cause (the link names the carrier's mating part) is a guess. |
| V3 | Settings, Personal access tokens | A viewer sees a token form: name, scopes, expiry and a Create button that looks enabled. | States (no permission) | Hide the form for viewers, or show it disabled with the permission state. | Major | Seen on screen: v-36. Not clicked, because Create would make a credential. Whether the server refuses it is a guess. |
| V4 | Sheet toolbar and keyboard | Add, Link, Mate and Export are shown to a viewer. Add, Mate and Export do nothing when clicked, and M, L, A, P, Delete and Cmd+Z do nothing. Nothing says why. | States (no permission): hide edit tools or show them disabled with the view-only reason | Hide edit tools for viewers, or show them disabled with a short view-only state. | Major | Confirmed by trying: clicks v-04, v-05, v-32; keys v-07 to v-12 |
| V5 | Sol, 3D | "1 bundle not routed" is the only text. Bundle B1 is not drawn, I could not see the Sol Fan, and the harness toggle at top left shows no visible change. A viewer cannot tell which bundle or why. | Principles: show the state, don't explain it (show where) | Name the bundle and highlight it in the model. Make the harness toggle's on and off states visibly different. | Major | Confirmed by looking: v-25, v-44. Why the bundle is hidden is a guess. |
| V6 | Sol, Revisions and sheet Export | The one revision row does nothing when clicked. Sheet Export does nothing. Downloads exist only under Harness, Parts. | Components (one look per job); States | Open a read-only view when a revision is clicked. Make Export open the same Download menu that Parts uses. | Minor | Confirmed by trying: v-31, v-32 |
| V7 | Sol, Harness Parts | "Not chosen" in orange looks like a link or action. A click does nothing, which is right for a viewer, but the cell still looks active. | States (no permission): plain text for viewers | Show the cell as plain text for viewers and keep orange only as a status. | Minor | Confirmed by trying: v-24 |
| V8 | Hana, Harness Layout | Layout does not open when the system has no links. The click is ignored and no reason is shown. | States (empty): say what is missing | Show the Layout empty state instead of ignoring the click. | Minor | Confirmed by trying twice: v-15. The link to "no links" is a guess. |
| V9 | Hana, Harness Parts | The side panel still reads "Wiring in Hana Switch" on the Parts tab. | Principles: show the state | Title the panel for the tab that is open. | Minor | Confirmed by reading: v-16 |
| V10 | Sol, Find and trace | Find shows "GND, openswitch-10x10g-carrier, 3 boards". The trace header says "2 boards, 1 device, 146 pins", and the system has 2 boards. | Interface text (a count needs a clear unit) | Make Find's count match the trace, or name what it counts. | Minor | Confirmed by reading: v-26, v-27 |
| V11 | Header and Settings | "Viewer, sign-in off" does nothing when clicked. A viewer has no sign-in path, and Password says "Local passwords are not enabled on this deployment." | Principles: show the state | Explain what sign-in off means for a viewer and where to ask for access, or hide the label. | Minor | Confirmed by trying: v-33, v-35c |
| V12 | Sol, Harness Wiring | The power pin label reads "+3" in the connector card, so "+3V3" is cut short. | Interface text (show the full value) | Show the full net name, wrapping or shrinking the card label. | Minor | Confirmed by reading: v-18. The cut is a guess from the card width. |
| V13 | Sol, status bar | Bare counts: "30 warnings", "7 notes", "22 electrical", "1 accepted". Same as Part 1 problem 10. | Interface text (a value needs a label) | Name each count and open its list on click. | Minor | Confirmed by reading: v-17. Carried over. |

Not tested: light theme (no control found, see above), the token Create button, sign-in, and anything that writes. Script slips, recorded for the record: my first click on Password did not switch tabs, and a later click hit a board card (it only selected the card and opened its panel, no data change). My two clicks on Layout for Hana did nothing; I did not find out why.

Key viewer screenshots, beside the others in this folder: [v-03-hana-sheet](v-03-hana-sheet.jpg) (sheet), [v-14-harness-viewer](v-14-harness-viewer.jpg) (no links), [v-17-sol-sheet-viewer](v-17-sol-sheet-viewer.jpg) (Sol sheet), [v-18-sol-harness-wiring-viewer](v-18-sol-harness-wiring-viewer.jpg) (wiring), [v-19-sol-harness-layout-viewer](v-19-sol-harness-layout-viewer.jpg) (layout), [v-22-sol-parts-viewer](v-22-sol-parts-viewer.jpg) and [v-23-sol-download-menu-viewer](v-23-sol-download-menu-viewer.jpg) (parts and downloads), [v-25-sol-3d-viewer](v-25-sol-3d-viewer.jpg) (3D), v-26 and v-27 (GND trace), [v-36-settings-tokens-viewer](v-36-settings-tokens-viewer.jpg) (token form), [v-41-used-by-C1-click-viewer](v-41-used-by-C1-click-viewer.jpg) (connector view), [v-38-sheet-900-viewer](v-38-sheet-900-viewer.jpg) and [v-39-hana-sheet-900-viewer](v-39-hana-sheet-900-viewer.jpg) (900 px).

## 7. Recheck (by looking only, on the new build)

| Item | Part 1 (what I recorded) | Now | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| Harness warnings in the side panel | I had no harness with warnings in Part 1, so there is no direct comparison. | The full list shows. "3 more" opens to four lines, each naming the connector or part. | Looks complete. Not directly comparable. The part conflict is V2. | [v-20-harness-warnings-more-viewer](v-20-harness-warnings-more-viewer.jpg) |
| Link warnings in the side panel | Part 1 problem 7: mate catalog warnings with no next step. | Link L1 panel shows the catalog and MPN warnings. Mate M1 shows the same catalog and no-partner warnings with no next step. | Link panel is fuller. Mate warnings still have no next step. | [v-29-link-panel-viewer](v-29-link-panel-viewer.jpg), [v-06-mate-selected-viewer](v-06-mate-selected-viewer.jpg) |
| "1 bundle not routed" in 3D | Not recorded in Part 1, so no comparison. | Same text. The bundle is not drawn, and nothing links the text to the bundle. The harness toggle shows no visible change. | Not clear. See V5. | [v-25-sol-3d-viewer](v-25-sol-3d-viewer.jpg), [v-44-3d-harness-toggle-viewer](v-44-3d-harness-toggle-viewer.jpg) |
| Harness tab, system with no links | Part 1 problem 9: blank canvas, no icon, no words. | Icon and "No links yet". Parts shows an icon and "No parts yet". | Better (confirmed by trying). Layout still does not open (V8). | [v-14-harness-viewer](v-14-harness-viewer.jpg), [v-16-harness-parts-viewer](v-16-harness-parts-viewer.jpg) |
| 900 px window, Sheet open | Part 1 problem 15: Find an unlabelled magnifier, side panel about 40% wide, module block pushed off the right edge. | Hana: the module block stays on the sheet (confirmed). Find is still an unlabelled magnifier. The side panel is 340 of 900 px, about 38%. Sol at 900 px is the same. | Partly better. The block is fixed. The Find label and panel width are not changed. | [v-39-hana-sheet-900-viewer](v-39-hana-sheet-900-viewer.jpg), [v-38-sheet-900-viewer](v-38-sheet-900-viewer.jpg) |
| Still present (not in the brief) | Part 1 problem 10: bare status bar counts. Problem 7: mate warnings with no next step. | Both still there. | Still there. | [v-17-sol-sheet-viewer](v-17-sol-sheet-viewer.jpg), [v-06-mate-selected-viewer](v-06-mate-selected-viewer.jpg) |
