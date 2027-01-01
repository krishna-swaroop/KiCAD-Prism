---
title: Interface style
description: How Prism's screens look, behave and read, for anyone adding or changing UI in the web app or the KiCad panel.
sidebar:
  order: 8
---

Follow this page when you add or change a screen in the web app (`frontend/src`)
or the KiCad panel (`frontend/src/panel`). When it and an existing screen
disagree, follow this page. Fixing the screen is a separate change.

## Principles

- **Show the state, don't explain it.** If a screen needs a sentence to be
  understood, change the screen: a column, a state badge, a unit next to a
  value, or the arithmetic in the cell (`20 × €0.93`).
- **Show less by default.** Rows are one line and truncate. Detail goes in a
  panel, a sheet or a collapsible section that the user opens.
- **One look per job.** Before you build something, find the screen that
  already does it and use the same components.

## Components

Build from `frontend/src/components/ui`. Don't add a new widget when one of
these fits, and don't restyle one per screen.

| Need | Use |
| --- | --- |
| A focused task or form that blocks the page | `Dialog` |
| Detail for a row while the list stays visible | `Sheet` |
| A side panel next to a canvas or list | `ResizablePanel` (the user sets the width, not the content) |
| Top-level sections of a studio (Release, Simulation) | `StudioTabsList` and `StudioTabsTrigger` |
| Sections inside a panel or dialog | `Tabs` |
| Choices that act on the current item | `DropdownMenu` |
| A small form or picker anchored to a control | `Popover` |
| Optional detail inside a panel | `Collapsible` |
| Status of an item (released, failed, stale) | `Badge` with `success`, `warning`, `destructive`, `info` or `outline` |
| An error or warning about the whole view | `Alert` with the matching variant |
| The result of an action | a `sonner` toast |
| Choosing a file | `FileInput` |
| A disabled control whose role blocks it | `PermissionHint` around the control |

- **Hover hints:** icon buttons get a native `title` and a matching
  `aria-label`. `Tooltip` is for values that need a hover readout, such as chart
  points, not for explaining a control.
- **Icons:** `lucide-react` only. Use the icon the app already uses for the
  same meaning (`Eye` for preview, `Trash2` for delete, `Loader2` for
  loading). Don't use one icon for two meanings.
- **Long lists:** a list that can hold thousands of rows (catalog, bulk edit)
  renders only the visible rows with `use-virtual-viewport`. Shorter lists
  paginate or filter instead.

## Colour, type and spacing

- **Colour comes from tokens.** Use the Tailwind names backed by the CSS
  variables in `frontend/src/index.css` (`background`, `foreground`, `muted`,
  `primary`, `success`, `warning`, `destructive`, `border`). Don't use palette
  classes like `text-red-500` or hex values. The `kind-*` colours tell System
  Builder object types apart and never mean status.
- **Check both themes.** Look at every change in light and dark before you
  open the pull request.
- **Type:** Inter for interface text, at the sizes the surrounding screen
  uses: `text-sm` for body and rows, `text-xs` for labels, badges and
  secondary values. Use monospace only for identifiers, paths and numbers that
  need to line up.
- **Spacing and radius:** use the Tailwind scale and `rounded-md` (from
  `--radius`). Match the gaps of the nearest similar screen rather than
  choosing new ones.
- **Layering:** use the named z-index layers (`sticky`, `rail`, `float`,
  `modal`, `popover`) from `tailwind.config.js`, not raw numbers.

## States

Every view that loads data has four states. Build all of them.

- **Loading:** a `Loader2` spinner, or `Skeleton` rows where the layout is
  known. The spinner's label is for screen readers only.
- **Empty:** an icon and two or three words ("No parts yet", "No parts
  match"). Add a button only if it does the next step.
- **Error:** an `Alert` with what failed and, if there is one, a retry
  button. Raw server errors appear only on admin screens.
- **No permission:** hide what the role can never use. If the control is
  visible to that role elsewhere, disable it inside `PermissionHint`.

### Destructive actions

| Action | Confirm with |
| --- | --- |
| Reversible (remove a filter, unlink, delete a draft comment) | nothing, or a toast with **Undo** |
| Hard to reverse (delete a comment, revoke a role) | `ConfirmDialog` |
| Destroys work others depend on (delete a project, archive a released component) | `HoldToConfirmButton` |

A dialog that already collects input, such as release notes, is the
confirmation. Don't add a second one on top.

## Interface text

Most interface text should not exist. For each string, check these in order
and stop at the first one that applies:

1. **Would the user have wondered about this?** If not, delete it.
2. **Is the value meaningless without a label?** A field named **Retry limit**
   needs no caption. A bare `30` needs `s`.
3. **Does it rule out a problem nobody had?** Reassurance ("your data is
   kept"), a defence of a design choice, or a note about a fixed bug: delete it.
4. **Rewrite what is left.** If nothing is left, remove the element, including
   an empty `hint` prop or `<p>`.

What stays:

- a consequence stated before the click, such as what a destructive action
  cannot undo;
- a scope fact the user can't see, such as which items a change applies to;
- what an empty state means and the next step;
- units, scale or format on a bare value.

Wording:

- Plain English, sentence case, no full stop on labels and buttons.
- A button names its action with a verb: **Release**, **Add part**, not
  **OK** or **Submit**.
- Use the product's own nouns (revision, component, variant, design bundle)
  and KiCad's terms for KiCad things. Parts are placed *in* KiCad.
- Dialog descriptions are `sr-only` unless the dialog has to state a
  consequence.
- Read each string next to what is on screen. Redundancy is invisible when
  you read a string alone.

## Walk through it with agents

A pull request that adds or changes a screen, dialog or view, or a large
feature, must include agent walkthroughs. Run the prompt below at least twice,
each time on a different model from the
[UI walkthrough list](/KiCAD-Prism/contribute/agent-models/#models-for-ui-walkthroughs),
with a browser-driving agent against your branch running locally. Fix what the
reports find, then attach each report and its screenshots to the pull request.

Replace the parts in angle brackets:

```text
You are reviewing a change to KiCAD Prism's web UI. First read
website/src/content/docs/contribute/ui-style.md in the repository: it is the
standard you judge against.

The app runs at <URL>, signed in as <ROLE>. The change adds or alters:
<ONE SENTENCE>.

1. Act as <PERSONA, e.g. a hardware designer checking a part before layout>.
   Do <TASK> from start to finish using only the UI. Do not read the code.
2. For every step, record what you looked for, what you clicked, and where you
   hesitated or had to guess.
3. Do it again as a user with the viewer role, and once in a narrow window.
   Reach the loading, empty, error and no-permission states where you can.
4. Now act as a senior product designer and critique what you saw against the
   style guide. Cite the section for every point. Look for text that explains
   instead of showing, components used differently from the rest of the app,
   missing states, and anything a user had to guess.
5. Output a table: step, problem, style guide rule, suggested fix, severity
   (blocker, major, minor). Then list a screenshot of every screen you visited.

Never suggest adding helper text, hints or tooltips. If something needs
explaining, propose a change to the UI instead.
```

## Before you open the pull request

- Light and dark both checked.
- Loading, empty, error and no-permission states seen in the browser.
- No new hint sentences, no palette colours, no new icon for an existing
  meaning.
- `npm run lint`, `npm test` and `npm run build` pass in `frontend/`.
- For a new screen, dialog, view or large feature: walkthrough reports from at
  least two approved models are attached.
