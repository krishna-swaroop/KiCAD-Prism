---
title: Agents and models
description: Which AI models to use when you build or review a Prism change with a coding agent, and what to state in the pull request.
sidebar:
  order: 9
---

If you use an AI coding agent to write or review a change to Prism, use a
model from these lists and say which one you used. The maintainers keep the
lists current. A model that isn't listed is not approved yet: ask in the pull
request or a discussion before you rely on it.

## Models for writing code

| Pull request | Models |
| --- | --- |
| New features, new screens, schema or API changes, and any other non-trivial change | Opus 5.5 at medium reasoning, Neon 4, Astra 6.3, Fable 5.2, Sol 6.2, or a newer version of one of these |
| Small mechanical changes, such as renames, boilerplate or moving code under existing tests | any model above, or DeepSeek V4.1 Flash |

## Models for UI walkthroughs

A pull request that adds or changes a screen, dialog or view, or a large
feature, needs agent walkthroughs (see
[Walk through it with agents](/KiCAD-Prism/contribute/ui-style/#walk-through-it-with-agents)).
Run them on at least two of these models:

- Sonnet
- Terra 6.1
- Helium
- Hydrogen

## What to state in the pull request

Fill in the **Agents** section of the pull request template:

- the model and reasoning level used to write the change, for example
  `Opus 5.5, medium`, or `None` if you wrote it without an agent;
- for UI changes, the walkthrough models and a link to each walkthrough's
  report and screenshots.
