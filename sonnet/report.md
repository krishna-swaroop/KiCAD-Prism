# System Builder walkthrough, first-time user

## 1. Tester and task status

- Model: Claude Sonnet 5.6 (claude-sonnet-5-6). The session reported a reasoning effort setting of 4.5; I do not know which named level that is.
- Date: 2026-12-24.
- Role: admin, sign-in off. Viewport 1600 x 1000, and 900 wide for the narrow checks. Dark theme only.

| Task | Result |
| --- | --- |
| 1. Add "Sol Fan" to the library | Finished. It also had to be released before a system would offer it. |
| 2. Create "Sol Switch", carrier at `34d9ccc`, module, join them | **Partly.** I could not choose a commit, so the carrier is at the head commit `5ad024e`. Module added and mated, 121 pins by pin number. |
| 3. Add the fan and connect it to a fan connector | Finished, to J2201. Note that J2201 supplies +5V0 and the fan pin is +12V. |
| 4. Design the harness | Finished. Four wires, 28 AWG, four colours, TACH and PWM twisted, sleeve, 300 mm, housings and contacts typed as free text (the catalog is empty). Found the 1:1 printout; I downloaded nothing. |
| 5. 3D, move the fan | Finished. The harness itself never appeared routed in 3D and I found no way to route it. |
| 6. Trace TACH to the chip | Finished, with a manual hop across a level shifter. |
| 7. Undo, redo, delete and restore, export a revision | Finished. |
| 8. Two steps in a narrow window | Finished (sheet, harness, 3D). |

## 2. Log

### Task 1, the fan

1. Looked for somewhere to define a bought-in part. Clicked Library Manager. The Catalog was empty ("No components").
2. Guessed that the Devices tab means bought-in units. It was empty ("No devices").
3. Clicked New. Manufacturer and Part number are required; a generic fan has neither, so I made up "Sol Fans Ltd" and "SOL-FAN-4010". Description is also required.
4. Created. It landed on the Connectors tab. Added connector J1 and opened the pins editor.
5. Hesitated at the pin table: the Name cell shows no input until it is clicked. Pressed Enter expecting the next row; nothing happened. Used "+ Pin" for each row.
6. Saved the dialog, then noticed the page still had its own Save and an unsaved dot on the tab. Saved again. A toast reported a new revision (v2).
7. Tried the Part picker on J1: "No component matches".

### Task 2, the system

1. Clicked Systems ("No systems"), New system, and typed the name into a field whose only label is its placeholder.
2. Clicked Add. The picker listed both boards with their head hashes and no commit choice.
3. Looked for a way to pick `34d9ccc`. Tried: clicking the hash, typing the hash ("No matches"), hovering, arrow right, right click, double click on the placed board, the Watch updates switch, clicking the Commit value in the side panel, and the board's History page. History lists `34d9ccc` ("change fan tach pullup from 5v to 3.3v") with no way to add it to a system. Gave up and kept `5ad024e`.
4. Added the LAN969x module.
5. Picked the Mate tool. Every connector was circled the same way. Guessed J202 and J1 from their equal pin counts.
6. Hesitated between "Join 101 by net name" and "Join by pin number". Chose pin number (121 pins). The side panel showed "Mates joined 1/1".

### Task 3, adding and connecting the fan

1. Clicked Add and searched "Sol": "No matches", and no Devices section at all.
2. Guessed it needed releasing. Went back to the device, Release Review. Moved it Open, In progress, QA review, Approved, Released. Each stage is a separate button. In the approve dialog "Confirm decision" was enabled with both required fields empty; pressing it showed a red toast with "Report bug". Filled a review note and an override justification because I had created the revision.
3. Add now showed a Devices section. Placed the fan. The placement ghost was much bigger than the symbol that appeared.
4. Looked for the fan connector with Find, "FAN". The results named nets, and FAN_TACH_3V3 led to J2201. J203 has the same part and pin count, so I opened both to tell them apart.
5. Drew a link from J2201 to the fan's J1. The link panel listed "+5V0 +12V" on pin 2 with no mark. I noticed the mismatch only by reading the two names.

### Task 4, the harness

1. Clicked "Create harness" in the link panel. Clicked Autowire, reviewed the four rows, "Add 4 wires". Nothing flagged the voltage.
2. Set gauge 28 under Wire defaults.
3. Gave each wire a colour from its side panel: black, red, yellow, blue. Several of my automated clicks on the colour list missed; a slow retry and the keyboard worked, so I do not count that against the app.
4. Shift-clicked W3 and W4, then Twist. The twist is drawn and labelled TW1.
5. Layout tab, "Route 4 wires", selected the segment, typed length 300, Cover, Sleeve.
6. Turned on To scale (rulers in mm). Found two places for the printout: "Print 1:1" (A4 sheets, A3 sheets, One sheet) and Download (Drawing to scale PDF, wire list, connector tables, BOM, mating list, continuity checklist, labels).
7. Parts tab showed "7 not chosen". Clicking a "Not chosen" row did nothing. Went back to Wiring, selected each connector card, typed SHR-04 and XHP-4 as housings and the two contact part numbers. Free text was accepted and Enter moved to the next field.
8. The bottom bar then showed four "not in the catalog" warnings. The side panel showed the same four as bare connector names.

### Task 5, 3D

1. Clicked 3D. Boards first appeared as flat grey slabs with no spinner or progress; real boards were there within 15 seconds. I did not see a preparation lasting minutes, so I could not judge that wait.
2. Clicked "1 not placed": it selected the fan. Position read "Not placed".
3. Picked the move tool and dragged the fan. A readout showed +68.5 mm; the camera re-framed during the drag. Then typed X 160, Y 0, Z 25. It read "Set by hand" and survived a reload. Undo history did not survive the reload.
4. Clicked "1 bundle not routed": no visible change (see Recheck: the fan it selects was already selected). The fan connector's panel said "In 3D: Not placed" with nothing to press. Tried the connector tool on the fan, hover and click: nothing.

### Task 6, the TACH signal

1. Selected wire W3 and used Trace. The panel showed Sol Fan J1.3 (TACH), L1 / H1-W3, carrier J2201.3 (FAN_TACH_3V3), U202 B4. It ends there.
2. U202 did not look like the chip that reads the signal. Clicked the "U202 B4" chip: the carrier schematic opened on a TXU0204 level translator.
3. Found the other side, A4Y and net FAN_TACH, clicked "Trace in system" and chose Sol Switch.
4. Result: carrier J202.109 (U202 A4Y), mate M1, module J1.109 /GPIO_26, U1 GPIO_26. So TACH is read by U1 on the module.

### Task 7, undo, delete, export

1. Moved the fan symbol, Cmd+Z, Cmd+Shift+Z. Both worked.
2. Tried to delete the fan: refused with a toast, "Harness 1 uses this".
3. Deleted mate M1: it went at once. Cmd+Z brought it back.
4. Export revision. Typed "Fan harness" in a field labelled only by its placeholder. Pressed Export: "1 unaccepted error".
5. Closed the dialog, opened the error, clicked the row to read it in full (schematic and PCB net names differ on many pins of J202, apparently by a sheet prefix), Accept with a reason, exported.
6. Clicked "Revision 1" in the header and the row under Revisions: nothing happened. Inside the harness, Download is headed "Revision 1"; after an edit it offers both "Revision 1" and "Draft".
7. Deleted Harness 1. It went at once with a toast "Also removed 4 wires, 1 bundle" and Undo. The toast had gone by the time of my next step, so I restored with Cmd+Z; everything came back.

### Task 8, narrow window (900)

1. Sheet: the side panel kept its width and only a sliver of the sheet showed until I pressed Fit.
2. Harness wiring and layout: the diagram was not re-fitted and was partly off screen; the toolbar ran under the side panel, hiding Table, Download, Cover and Insert. Scrolling the toolbar sideways reached them; nothing shows that it scrolls.
3. 3D: the board was clipped on the right.

### Empty, loading and error states reached

- Empty: no components, no devices, no systems, empty system sheet, Find "No matches", picker "No matches", new harness, no harness.
- Error: missing system, blocked export, release validation, refused delete.
- Loading: 3D only. The Systems and Devices lists loaded too fast for me to see a loading state.
- No permission: not tested in this pass.

## 3. Problems

"Seen" says whether I saw it once or at least twice. Where I say once, I did not repeat it.

| # | Step | Problem | Style guide section | Suggested fix | Severity | Seen |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | A board can only be added at its head commit. Typing a hash gives "No matches"; the Commit value in the side panel is not a control; History has no add action. | Principles (show the state); Components (Popover) | The board row in Add opens a commit list; the Commit value becomes the same picker; a History row can add to a system. | Blocker | Twice or more |
| 2 | 3, 4 | A +5V0 pin is joined to a +12V pin and the link panel, Autowire, wire table and harness status show nothing wrong (all green ticks). It appears on the fan's side panel and as one of 22 "electrical" items, as a warning. Meanwhile a net-name prefix difference is a red error that blocks export. | Principles (show the state); Components (Badge, Alert) | Badge the pin row in the link panel, the Autowire row and wire W2; no green status while it stands; rank it at least as high as a name difference. | Major | Twice or more |
| 3 | 4 | Warning rows in the side panel read only "Sol Fan J1" or "Openswitch-10x10g-carrier J2201", twice each, with no message. The full text is in the bottom bar. The link panel shows full messages in the same place. The board name is wrongly capitalised. | Principles (show the state; One look per job) | Use the link panel's row: what is wrong, then where if needed. | Major | Twice or more |
| 4 | 3 | An unreleased device is simply absent from Add ("No matches" for its own name), while a system with no revision is listed greyed as "no revision". | Principles (show the state; One look per job) | List it greyed with its stage Badge; the row opens its Release Review. | Major | Twice |
| 5 | 8 | At 900 wide the side panel keeps its width, canvases are not re-fitted, and toolbar actions sit under the panel behind an unmarked sideways scroll. | Components (ResizablePanel, DropdownMenu) | Below a set width make the panel a Sheet, re-fit on resize and tab change, and move overflowing actions into a menu. | Major | Twice or more |
| 6 | 5 | The bundle cannot be routed and nothing says why. The fan connector reads "In 3D: Not placed" with no action, and the connector tool gives no response on the fan. (Corrected in the Recheck: I first wrote that "1 bundle not routed" was plain text. It is a button.) | Principles (show the state) | Name what blocks the bundle; turn "Not placed" into a Place button; highlight valid targets or disable the tool. | Major | Once |
| 7 | 5 | Loading boards are flat grey slabs with no spinner, and look the same as a device with no model. | States (Loading) | Loader2 on each loading board; a distinct outline for "no model". | Major | Twice |
| 8 | 7 | Export is refused only after pressing Export. The button stays enabled and "1 unaccepted error" leads nowhere. | States (Error) | Show the errors in an Alert when the dialog opens, each row jumping to its finding; disable Export until clear. | Major | Once |
| 9 | 3 | Release dialog: Confirm enabled with required fields empty, then a red toast with "Report bug" for a missing field. | Components (sonner toast); Interface text | Disable Confirm until filled and mark the field; no bug button on validation. | Minor | Once |
| 10 | 3 | "No decisions yet" stayed in the review record after a stage move. | Principles (show the state) | List stage moves in the record, or name the card for what it holds. | Minor | Once |
| 11 | 1 | Pins editor: its Save only drafts and the page needs a second Save; name cells have no visible input; Enter does not move to a next row; the dialog shifts as rows are added. | Interface text (a button names its action); Principles (show the state) | Name the dialog button "Apply" or save for real; show inputs; Enter adds the next pin; fixed dialog height. | Minor | Once |
| 12 | 2, 7 | New system and Export revision use a placeholder as the only label. New harness has proper labels. | Principles (One look per job); Interface text | Use the New harness form layout. | Minor | Twice |
| 13 | 2 | "No systems" has no icon; "No devices" has one. | States (Empty) | Add the Systems icon. | Minor | Twice |
| 14 | 7 | The schematic/PCB error is cut off in the bottom bar, and in the side panel it is a paragraph of net pairs ending "and 47 more". | Principles (show less by default) | A short row; in the panel a Pin / Schematic / PCB table. | Minor | Once |
| 15 | 7 | The Revisions row and the header "Revision 1" do nothing. I found revision files only inside a harness's Download menu. | Components (Sheet) | The row opens a Sheet with that revision's files and accepted findings. | Minor | Once |
| 16 | 2 | The sheet toolbar's "Export" (opens a box on a connector) and the header's "Export revision" are different things under one word. I cancelled it, so I am only guessing that it exposes the connector outside the system. | Interface text (product nouns) | Name the tool for what it makes. | Minor | Once |
| 17 | 7 | Deleting a device used by a harness is refused by a toast with no action, and the toast covers Find, Undo, Redo and Export. | States (Destructive actions); Components (sonner toast) | Delete with its harness ends and offer Undo, as harness delete does, or give the toast an "Open Harness 1" action. | Minor | Once |
| 18 | 6 | Trace stops at the level shifter U202 and reads as if that chip receives TACH. Finding the real reader took a trip into the schematic. | Principles (show the state) | Mark the end as a translator with a "continue to A4Y" row. | Minor | Once |
| 19 | 3 | Find says "1 connectors", and the device result has the plug icon used for connectors; elsewhere a device has a chip icon. | Components (Icons) | Singular; use the chip icon. | Minor | Once |
| 20 | 4 | Parts: "C1–C2" reads as a range, and a "Not chosen" row cannot be used to choose. | Principles (show the state) | "C1, C2"; the row opens the part picker. | Minor | Once |
| 21 | 4 | Download lists "Continuity checklist" twice (PDF and CSV), and after an edit shows 16 rows in two identical groups. The drawing is also under Print 1:1. | Principles (show less by default; One look per job) | One row per file with its formats; Revision or Draft as a switch at the top. | Minor | Once |
| 22 | 2, 3 | Mate and Link circle every connector alike; nothing shows which can join. | Principles (show the state) | After the first pick, dim the unlikely ones and show pin counts. | Minor | Once |
| 23 | 2, 3 | The placement ghost is much larger than the symbol that lands. | Principles (show the state) | Ghost at the symbol's real size. | Minor | Twice |
| 24 | 2, 3 | Had to guess: "Watch updates", "Test only", "Suggested sub-ports", and what the red and yellow arrows on the sheet mark. | Principles (show the state, don't explain it) | Show the effect as state (a Badge for an available update, a changed link style for test only, a count on each arrow). | Minor | Once |
| 25 | all | Dates read "24/12/2026" in Systems and "24 Dec 2026, 19:00" in Devices. | Principles (One look per job) | One date format. | Minor | Twice |
| 26 | all | The three tabs have three canvas backgrounds: white sheet, dark harness, light grey 3D, in a dark app. The sheet may be white on purpose, like a drawing sheet. | Colour, type and spacing (check both themes) | Take the 3D background from the theme tokens. | Minor | Twice or more |
| 27 | all | Toasts are pale boxes on the dark app. This may be so across Prism. | Colour, type and spacing | Theme the toaster from tokens. | Minor | Twice or more |
| 28 | 7 | The missing-system page is a small grey "System not found" box with no header, link or retry. | States (Error) | An Alert under the normal header with a "Back to Systems" button. | Minor | Twice |
| 29 | 2 | Back, on a board opened from a system, goes to the Projects list and not to the system. | Principles (One look per job) | Return to where the board was opened from. | Minor | Once |

## 4. What worked well

- Creating a device goes straight to its connectors.
- Joining offers net name or pin number with counts, and the progress bars (Mates joined, Pins wired, Housings, Contacts, Lengths) show what is left without words.
- Autowire previews its rows before adding them.
- Shift-click gives a multi-wire panel, and the twist is drawn on the wires.
- To scale with rulers, Print 1:1 and the Download list cover what a workshop needs.
- Free-text part numbers are accepted when the catalog is empty, and Enter moves on.
- "1 not placed" selects the part; dragging shows a millimetre readout.
- Trace follows a signal across a harness and a mate and gives the net's other names; a chip pin opens the schematic, and "Trace in system" brings you back.
- Undo and redo behaved; harness delete comes with Undo and says what else it took.
- A finding can be accepted with a reason, which unblocks export.

## 5. Screenshots

| File | Screen |
| --- | --- |
| [01-home.jpg](01-home.jpg) | Projects, the start page |
| [02-library.jpg](02-library.jpg) | Library Manager, empty catalog |
| [04-devices.jpg](04-devices.jpg) | Devices, empty |
| [05-new-device.jpg](05-new-device.jpg) | New device dialog |
| [08-device-created.jpg](08-device-created.jpg) | New device, Connectors tab, no connectors |
| [10-pins-editor.jpg](10-pins-editor.jpg) | Pins editor |
| [12-pin-enter.jpg](12-pin-enter.jpg) | Pins editor after pressing Enter |
| [16-mating-part-picker.jpg](16-mating-part-picker.jpg) | Part picker, no match |
| [18-device-saved.jpg](18-device-saved.jpg) | Connectors saved as v2 |
| [20-systems.jpg](20-systems.jpg) | Systems, empty |
| [21-new-system.jpg](21-new-system.jpg) | New system dialog |
| [23-system-empty.jpg](23-system-empty.jpg) | Empty system sheet |
| [24-add-menu.jpg](24-add-menu.jpg) | Add picker |
| [29-add-search-commit.jpg](29-add-search-commit.jpg) | Add picker, commit hash finds nothing |
| [30-add-search-sol.jpg](30-add-search-sol.jpg) | Add picker, unreleased fan finds nothing |
| [36-history.jpg](36-history.jpg) | Board history with `34d9ccc` |
| [40-add-rightclick.jpg](40-add-rightclick.jpg) | Add picker with a system greyed "no revision" |
| [44-systems-list.jpg](44-systems-list.jpg) | Systems list |
| [50-mate-first-picked.jpg](50-mate-first-picked.jpg) | Mate tool, first connector picked |
| [51-mated.jpg](51-mated.jpg) | Join choice: net name or pin number |
| [52-joined-by-number.jpg](52-joined-by-number.jpg) | Mate M1 joined |
| [54-warnings-panel.jpg](54-warnings-panel.jpg) | Findings, warnings |
| [55-electrical.jpg](55-electrical.jpg) | Findings, electrical |
| [59-release-review.jpg](59-release-review.jpg) | Device release review |
| [64-approved.jpg](64-approved.jpg) | Approve dialog with validation toast |
| [68-add-picker-fan.jpg](68-add-picker-fan.jpg) | Add picker with the Devices section |
| [71-placing-fan.jpg](71-placing-fan.jpg) | Placement ghost |
| [75-find-fan.jpg](75-find-fan.jpg) | Find results |
| [80-linked.jpg](80-linked.jpg) | Link L1 and its panel |
| [82-electrical-after-join.jpg](82-electrical-after-join.jpg) | Link panel with no voltage mark |
| [87-autowired.jpg](87-autowired.jpg) | Autowire dialog |
| [88-wires-added.jpg](88-wires-added.jpg) | Harness wiring view |
| [101-colours-done.jpg](101-colours-done.jpg) | Wires coloured |
| [103-twisted.jpg](103-twisted.jpg) | TACH and PWM twisted |
| [105-routed.jpg](105-routed.jpg) | Layout with the routed bundle |
| [108-cover-menu.jpg](108-cover-menu.jpg) | Cover menu |
| [110-to-scale.jpg](110-to-scale.jpg) | Layout to scale |
| [111-to-scale-toggled.jpg](111-to-scale-toggled.jpg) | Print 1:1 menu |
| [112-download-menu.jpg](112-download-menu.jpg) | Download menu, draft |
| [113-parts.jpg](113-parts.jpg) | Parts tab |
| [115-c1-card.jpg](115-c1-card.jpg) | Connector panel with parts |
| [120-warnings.jpg](120-warnings.jpg) | Side panel warnings with no message, full text below |
| [121-3d-first.jpg](121-3d-first.jpg) | 3D while loading |
| [124-not-placed.jpg](124-not-placed.jpg) | 3D loaded, fan not placed, voltage warning |
| [126-dragging.jpg](126-dragging.jpg) | Dragging the fan |
| [128-fan-placed.jpg](128-fan-placed.jpg) | Fan placed by typed position |
| [129-bundle-not-routed.jpg](129-bundle-not-routed.jpg) | "1 bundle not routed" |
| [132-click-fan-connector-tool.jpg](132-click-fan-connector-tool.jpg) | Connector tool on the fan |
| [133-3d-tree.jpg](133-3d-tree.jpg) | 3D layers and settings panel |
| [140-harness-rail.jpg](140-harness-rail.jpg) | Harness panel, all green |
| [142-trace.jpg](142-trace.jpg) | Trace ending at U202 |
| [143-u202.jpg](143-u202.jpg) | U202 in the schematic |
| [148-trace-fan-tach-system.jpg](148-trace-fan-tach-system.jpg) | Trace to U1 GPIO_26 |
| [152-fan-deleted.jpg](152-fan-deleted.jpg) | Delete refused |
| [154-mate-deleted.jpg](154-mate-deleted.jpg) | Mate deleted |
| [156-export-dialog.jpg](156-export-dialog.jpg) | Export revision dialog |
| [158-exported.jpg](158-exported.jpg) | Export refused |
| [161-error-clicked.jpg](161-error-clicked.jpg) | The blocking error |
| [162-accept.jpg](162-accept.jpg) | Accept with a reason |
| [166-after-export-system.jpg](166-after-export-system.jpg) | System with Revision 1 |
| [171-export-j302.jpg](171-export-j302.jpg) | Sheet "Export" tool |
| [172-narrow-sheet.jpg](172-narrow-sheet.jpg) | Narrow sheet |
| [177-narrow-harness-open.jpg](177-narrow-harness-open.jpg) | Narrow harness, clipped toolbar |
| [179-narrow-layout.jpg](179-narrow-layout.jpg) | Narrow layout |
| [181-narrow-toolbar-scrolled.jpg](181-narrow-toolbar-scrolled.jpg) | Narrow toolbar scrolled |
| [182-narrow-3d.jpg](182-narrow-3d.jpg) | Narrow 3D |
| [183-missing-system.jpg](183-missing-system.jpg) | Missing system |
| [184-find-none.jpg](184-find-none.jpg) | Find, no matches |
| [185-new-harness-empty.jpg](185-new-harness-empty.jpg) | New harness dialog |
| [187-delete-harness.jpg](187-delete-harness.jpg) | Harness deleted, Undo toast |
| [188-harness-restored.jpg](188-harness-restored.jpg) | Harness restored |
| [193-devices-loaded.jpg](193-devices-loaded.jpg) | Devices list |
| [194-download-after-edit.jpg](194-download-after-edit.jpg) | Download with Revision 1 and Draft |

## 6. Viewer role

Done on the newer build, about half an hour after the first pass, with everyone set to viewer. "Sol Switch" and "Hana Switch", 1600 and 900 wide. I changed nothing: after all the key and drag attempts the header still read "Revision 1" with no "edited".

### Can a firmware or test engineer read what they need?

Mostly yes. Pinouts per connector, net names on both sides, the wire table, parts, lengths, the drawing to scale, Print 1:1, the Download menu, Find, the trace and the jump from a chip pin into the schematic all work. The gaps are rows V1 to V4 below.

### What was tried

- Sheet: dragged the fan and the carrier; Delete, Backspace, Cmd+Z, Ctrl+Z, Cmd+Shift+Z on the fan, a link and a mate; letters A, W, B, E, M, L, P, R; clicked Add; tried typing in the device name; clicked "Test only".
- Harness: dragged a connector and a bundle; keys on a selected wire and bundle; clicked the Colour control; ticked a table row and tried to type in a cell.
- 3D: dragged the fan (the view orbits, the fan stays); M, A, P, Delete, Cmd+Z. The move, connector, Add model and CAD assembly tools are not shown.
- None of these edited anything and none raised an error.
- Download: I opened the menu and downloaded nothing, so I have not confirmed that any file downloads for a viewer.
- Light theme: not checked. I found no theme switch in Settings, the command palette or the help menu, and setting the system appearance to light left the app dark.

### What worked

- "View only" badge; no New system, Undo, Redo or Export revision; no harness or 3D edit tools; no Accept buttons on findings.
- The wiring cards show plain text where an editor sees dropdowns.

### Viewer problems

| # | Step | Problem | Style guide section | Suggested fix | Severity | Seen |
| --- | --- | --- | --- | --- | --- | --- |
| V1 | Findings | An accepted finding shows no reason, author or date. They are in the page but drawn off the right edge (at about x 1885 in a 1600 window) because the finding text takes the whole row. The connector panel that opens does not show them either. | Principles (show less by default: rows truncate, detail in a panel) | Show reason, author and date in the side panel, or give them a fixed column. | Major | Tried; position read from the page. That an editor sees the same is a guess. |
| V2 | Harness | The bottom bar says "4 warnings" and lists four catalog warnings. The side panel lists five, including the voltage clash. Anyone reading the bar misses it. | Principles (show the state; One look per job) | One source for both, with the voltage clash first. | Major | Tried, twice |
| V3 | Device page | A viewer cannot open the pin table: "4 · 4 named" is disabled. I found the pin names only in the Release Review diff, or back in the system by selecting the connector. | States (No permission: hide what the role can never use, and reading is not editing) | Open the pins dialog read-only, or list the pins in the side panel. | Major | Tried, once |
| V4 | Finding a system | The command palette finds no system ("No matches" for "Sol Switch") and its Go to list has no Systems. I did not try the top search box, which says "projects and parts". | Principles (One look per job) | Add Systems to Go to and systems to the results. | Major | Tried, once. Probably the same for editors (guess). |
| V5 | Sheet | Link, Mate, Export and Add are greyed for a viewer with no PermissionHint (their title holds only the shortcut letter). Harness and 3D hide their edit tools. | Components (PermissionHint); States (No permission) | Hide them, as the other two tabs do. | Minor | Tried, on both systems |
| V6 | All panels | Read-only values look like disabled fields: names, housings, gauge, X Y Z, a Colour box with a chevron, table cells, "Test only" and "Watch updates" switches. | Principles (show the state; One look per job) | Plain text values, as the wiring cards do. | Minor | Tried, several |
| V7 | Board panel | The board name is cut mid-word with no ellipsis: "openswitch-10x10g-carri". | Principles (rows are one line and truncate) | Truncate with an ellipsis, or plain text. | Minor | Twice (both systems) |
| V8 | System, device | A system says "View only", a device says "Read only". | Principles (One look per job); Interface text | One wording and one look. | Minor | Once each |
| V9 | Revisions | The revision row still does nothing. | Components (Sheet) | As problem 15. | Minor | Tried |
| V10 | Downloads | The only Download I found is inside a harness. "Hana Switch" has no harness, so it offers no file, for example no pinout of its mate. That engineers want this from the sheet is a guess. | Principles (One look per job) | A Download on the sheet for mates and links. | Minor | Looked, once |
| V11 | Harness, table open | "Unused pins" and the zoom buttons sit on top of the connector cards and hide their last rows. | Components (ResizablePanel) | Keep the floating buttons above the table and re-fit. | Minor | Twice |
| V12 | Hana, Harness | The side panel shows an empty shaded band under its title. | States (Empty) | Leave the band out when there is nothing in it. | Minor | Once |
| V13 | Find | Find counts FAN_TACH_3V3 as "2 boards"; the trace panel it opens says "1 board, 1 device". | Principles (show the state) | Count devices as devices. | Minor | Once |

## 7. Recheck on the newer build

By looking, as a viewer.

| # | First-pass problem | Now | What is still open | Confirmed |
| --- | --- | --- | --- | --- |
| 2 | Voltage clash invisible on link and harness | **Better.** The link panel, the harness side panel (listed first) and the fan's J1 panel now show it. | The pin rows, wire W2 and the L1 tick are not marked; progress stays all green; the harness bottom bar leaves it out (V2); the carrier J2201 panel does not show it. Autowire could not be checked as a viewer. | Seen |
| 3 | Warning rows with no message | **Fixed.** Rows read, for example, "SHR-04 is not in the catalog". | Nothing seen. | Seen on harness and connector panels |
| 5 | Narrow window | **Better.** The sheet and wiring diagram re-fit when the window narrows, and the viewer's toolbar fits. | At 900 the fitted wiring and layout text is too small to read; 3D is slightly clipped; the revision number leaves the header. The editor's longer toolbar, where buttons were hidden, is not shown to a viewer, so that part is not checked. | Partly |
| 6 | "1 bundle not routed" | It is a button (underlined on hover) that selects Sol Fan. **My first report was wrong to call it plain text:** the fan was already selected when I clicked it then, so nothing changed. | It selects the whole device and still does not say which connector is unplaced or why the bundle is not routed. | Tried |

A note on problem 1: "Hana Switch" shows the carrier at `34d9ccc`, so there is some way to get a board to that commit. I did not find it, and as a viewer I could not look again. Read problem 1 as "I could not find it", not as proof that it cannot be done.

## 8. Viewer screenshots

| File | Screen |
| --- | --- |
| [v-02-systems.jpg](v-02-systems.jpg) | Systems list, no New button |
| [v-03-sheet.jpg](v-03-sheet.jpg) | Sheet, "View only", greyed tools |
| [v-06-revision-row.jpg](v-06-revision-row.jpg) | Revisions open |
| [v-09-after-keys.jpg](v-09-after-keys.jpg) | Fan selected after Delete and undo keys |
| [v-12-link.jpg](v-12-link.jpg) | Link panel with the voltage warning |
| [v-15-connector.jpg](v-15-connector.jpg) | Carrier J2201 panel |
| [v-17-wiring.jpg](v-17-wiring.jpg) | Harness wiring |
| [v-18-harness-warnings.jpg](v-18-harness-warnings.jpg) | Bar lists four warnings, panel five |
| [v-21-wire-after-keys.jpg](v-21-wire-after-keys.jpg) | Wiring after keys on a wire |
| [v-23-colour-click.jpg](v-23-colour-click.jpg) | Read-only wire panel |
| [v-24-table-check.jpg](v-24-table-check.jpg) | Wire table |
| [v-26-download.jpg](v-26-download.jpg) | Download menu |
| [v-28-layout-bundle.jpg](v-28-layout-bundle.jpg) | Layout, bundle selected |
| [v-30-parts-ref.jpg](v-30-parts-ref.jpg) | Parts tab |
| [v-31-to-scale.jpg](v-31-to-scale.jpg) | Layout to scale |
| [v-32-print.jpg](v-32-print.jpg) | Print 1:1 |
| [v-34-3d.jpg](v-34-3d.jpg) | 3D |
| [v-35-bundle-click.jpg](v-35-bundle-click.jpg) | "1 bundle not routed" after a click |
| [v-38-find.jpg](v-38-find.jpg) | Find |
| [v-39-trace.jpg](v-39-trace.jpg) | Trace |
| [v-40-chip.jpg](v-40-chip.jpg) | Chip pin in the schematic |
| [v-41-hana-sheet.jpg](v-41-hana-sheet.jpg) | Hana Switch sheet |
| [v-42-hana-harness.jpg](v-42-hana-harness.jpg) | Hana harness, empty, shaded band |
| [v-43-hana-board.jpg](v-43-hana-board.jpg) | Board panel, name cut off |
| [v-47-palette.jpg](v-47-palette.jpg) | Command palette |
| [v-48-palette-system.jpg](v-48-palette-system.jpg) | Palette finds no system |
| [v-49-help.jpg](v-49-help.jpg) | Help menu, no theme switch |
| [v-52-light-wiring.jpg](v-52-light-wiring.jpg) | System set to light, app stays dark |
| [v-56-narrow-sheet.jpg](v-56-narrow-sheet.jpg) | Sheet at 900 |
| [v-58-narrow-wiring.jpg](v-58-narrow-wiring.jpg) | Wiring at 900 |
| [v-59-narrow-layout.jpg](v-59-narrow-layout.jpg) | Layout at 900 |
| [v-61-narrow-3d.jpg](v-61-narrow-3d.jpg) | 3D at 900 |
| [v-64-accepted.jpg](v-64-accepted.jpg) | Accepted finding, no reason visible |
| [v-65-electrical.jpg](v-65-electrical.jpg) | Electrical findings, no Accept |
| [v-70-device-connectors.jpg](v-70-device-connectors.jpg) | Device connectors, pins button disabled |
| [v-72-device-overview.jpg](v-72-device-overview.jpg) | Device overview |
| [v-73-device-review.jpg](v-73-device-review.jpg) | Release review, only place with the pin names |
| [v-74-fan-connector.jpg](v-74-fan-connector.jpg) | Pins of the fan connector on the sheet |

