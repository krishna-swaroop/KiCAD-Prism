# System Builder walkthroughs for pull request 1460

Two agents used the System Builder with a mouse and keyboard on 24 December 2026, first as an admin and then as a viewer. They used the public OpenSwitch boards and a made-up fan.

| Tester | Started at | Report |
| --- | --- | --- |
| Haiku 5.5, chosen by the maintainer; not on the list of approved models | Extra | [haiku/report.md](haiku/report.md) |
| Sonnet 5.6 | High | [sonnet/report.md](sonnet/report.md) |

The reports are as the testers wrote them, except that picture names are now links. Pictures are scaled down.

Both testers looked again as viewers after commit `5e6f8b92c`. Two of Sonnet's notes there say its first report was wrong: about choosing a commit, and about "1 bundle not routed". It was right the first time. Both had been changed in between.

## What was done about the findings

| Finding | Reported by | Now |
| --- | --- | --- |
| No way to choose a board's commit | Both | Fixed: a list of commits in the board's panel |
| A device that isn't released is missing from Add, with no reason | Both | Fixed: listed, greyed out, "not released" |
| An error stops an export without being named | Both | Fixed: the dialog lists the errors and each opens what it is about |
| Two voltages joined, and the link and harness say nothing | Both | Fixed: on the link, the wire, the harness and its bottom bar. It is still a warning, not an error |
| Warnings in the harness panel give a place and no message | Sonnet | Fixed |
| "1 bundle not routed" leads nowhere | Both | Fixed: a button that opens what holds the bundle up |
| The drawing leaves the screen when the window is made narrow | Both | Fixed |
| Find keeps the last search and adds to it | Haiku | Fixed: typing replaces it |
| Empty views have no icon or words | Both | Fixed |
| New system and Export revision have no field label | Sonnet | Fixed |
| The reason an error was accepted is drawn off screen | Sonnet | Fixed |
| A viewer can't open a device's pins | Sonnet | Fixed: opens to be read |
| A viewer sees Sheet tools that do nothing | Both | Fixed: hidden |
| The command palette doesn't find systems | Sonnet | Fixed |
| Find counts a device as a board | Both | Fixed |
| A trace stops at a level shifter | Sonnet | As designed: traces stop at active chips |
| Deleting a device a harness uses is refused | Sonnet | As designed |
| The remaining minor findings, and the width of the side panel at 900 px | Both | Not changed |

Neither tester could switch to the light theme or opened a downloaded file.
