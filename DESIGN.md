---
name: ERP POC — Approval Flow Orchestrator
description: AI-orchestrated financial approval pipeline for finance teams, styled as a private-banking ledger with a brass-marked agent.
colors:
  ink: "#16233B"
  ink-deep: "#0F1930"
  ink-raised: "#233654"
  ink-muted: "#43577A"
  ink-soft: "#93A3BD"
  ink-hairline: "#E4E9F1"
  surface: "#F5F6F8"
  paper: "#FFFFFF"
  jade: "#0E7A5F"
  jade-tint: "#E9F4EF"
  agent-brass: "#B08A2E"
  agent-brass-deep: "#8F6E1F"
  agent-brass-tint: "#F7F0DE"
  danger: "#B42318"
  danger-tint: "#FCEBEA"
  caution: "#B54708"
  caution-tint: "#FDF1E3"
typography:
  display:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  stat:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  control: "8px"
  card: "12px"
  pill: "9999px"
spacing:
  cell: "24px"
  card: "24px"
  page: "32px"
  section: "24px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.ink-raised}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-agent:
    backgroundColor: "{colors.agent-brass}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  input-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  badge-approved:
    backgroundColor: "{colors.jade-tint}"
    textColor: "{colors.jade}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  badge-pending:
    backgroundColor: "{colors.caution-tint}"
    textColor: "{colors.caution}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  badge-rejected:
    backgroundColor: "{colors.danger-tint}"
    textColor: "{colors.danger}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
---

# Design System: ERP POC — Approval Flow Orchestrator

## Overview

**Creative North Star: "The Intelligent Ledger"**

This system borrows its discipline from private banking and its pulse from the AI agent that works inside it. The shell is a deep navy ledger — quiet, ruled, exact — and every surface stays flat, hairlined, and dense with information the way a finance desk expects. The single expressive license is Agent Brass: a warm metallic accent that appears only where the AI agent has acted. If brass is on it, the machine said something; if it isn't, a human decision owns it.

Density is deliberate. Screens favor tabular figures, hairline dividers, and sentence-case labels over decoration. Nothing glows, nothing gradients; depth comes from one soft offset shadow vocabulary, and emphasis comes from weight, size, or rarity of color — never ornament.

**Key Characteristics:**
- Navy shell, paper work surface, hairline rules everywhere
- Agent Brass reserved exclusively for AI output
- Tabular numerals on every figure, amount, timestamp, and reference
- Status is always dot + label, never color alone
- One soft shadow vocabulary; flat at rest

## Colors

A restrained navy-and-paper palette with three signal tints and one metallic accent that never leaves the agent's hands.

### Primary
- **Ledger Navy** (#16233B): The shell and the voice of authority — sidebar background, primary buttons, headings, active states. Deep enough that white text passes AA at all sizes.

### Secondary
- **Agent Brass** (#B08A2E, deep #8F6E1F, tint #F7F0DE): Exclusively the AI agent's signature — triage panels, agent CTAs, the active-nav marker, focused carets. If a human didn't say it, it may wear brass.

### Tertiary
- **Jade** (#0E7A5F, tint #E9F4EF): Approval and success only.
- **Caution Amber** (#B54708, tint #FDF1E3): Pending and in-review states.
- **Danger Red** (#B42318, tint #FCEBEA): Rejection and violations.

### Neutral
- **Surface Mist** (#F5F6F8): Work-area background.
- **Paper** (#FFFFFF): Cards, inputs, table rows.
- **Hairline** (#E4E9F1): All borders and dividers.
- **Muted Slate** (#43577A): Secondary text on light surfaces (AA at 14px).
- **Soft Slate** (#93A3BD): Sidebar secondary text on navy and decorative marks only — never body text on light surfaces.

### Named Rules
**The Agent Brass Rule.** Brass appears only on AI-originated content and agent affordances. Humans get navy. Its rarity is what makes the agent legible at a glance.

**The Hairline Rule.** All structure is drawn with 1px #E4E9F1 lines. No heavier borders, no double rules, no filled section backgrounds.

## Typography

**Display Font:** Space Grotesk (with sans-serif fallback)
**Body Font:** Inter (with sans-serif fallback)

**Character:** Space Grotesk's engineered letterforms carry figures and titles like instrument readouts; Inter does the quiet work of labels and prose with tabular numerals wherever data aligns.

### Hierarchy
- **Display** (Space Grotesk 600, 1.75rem, -0.02em): Page titles only — one per page.
- **Stat** (Space Grotesk 600, 1.875rem): Dashboard stat figures.
- **Title** (Space Grotesk 600, 1rem): Card and panel headings.
- **Body** (Inter 400, 0.875rem, 1.5): Table cells, form text, descriptions.
- **Label** (Inter 500, 0.75rem, muted): Field labels, column headers, timestamps. Sentence case — never all-caps.

### Named Rules
**The Tabular Rule.** Every figure — amounts, references, timestamps, counts — sets `font-variant-numeric: tabular-nums`. Columns must align down the page.

## Layout

A fixed left sidebar (240px desktop, 64px icon rail under 768px) in Ledger Navy holds navigation and identity; the work area scrolls beside it on Surface Mist. Content constrains to a 1152px measure with 32px page padding. The dashboard leads with a four-cell stat strip divided by hairlines (not cards), then a full-width recent-requests table. Detail pages split 2:1 — record left, decision rail right, the rail sticky while scrolling. Under 768px everything stacks single-column; low-value table columns (Reference, Type, Department) progressively disappear at 768/640/1024px rather than scrolling horizontally.

## Elevation & Depth

Flat-by-default with one ambient shadow vocabulary. Resting surfaces show a hairline border and at most a whisper shadow; the system never stacks shadow on border as decoration.

### Shadow Vocabulary
- **card** (`0 1px 2px rgba(15,25,48,0.06)`): Resting cards, inputs, table containers.
- **pop** (`0 8px 24px rgba(15,25,48,0.12)`): Reserved for true overlays only.

### Named Rules
**The Flat Ledger Rule.** Depth is drawn with hairlines, not elevation. A shadow may confirm interaction; it never replaces a border.

## Shapes

One radius voice: 12px on cards and panels, 8px on controls (buttons, inputs, selects), full pills only on small status badges and filter chips. AI panels keep the full soft border in Agent Brass tint — never a one-sided bar. Badges pair a 6px dot with the label so status survives without color.

## Components

### Buttons
- **Shape:** 8px radius, 10px×16px padding, 14px medium label.
- **Primary:** Ledger Navy fill, white text. Hover: navy-raised. Active: 1px press.
- **Agent (brass):** Agent Brass fill with the Sparkles icon — used only for AI actions. Hover: brass-deep.
- **Secondary:** Paper fill, hairline border, ink text. Hover: 40% Hairline wash.
- **Ghost:** No fill, muted slate text — table row actions and back links.
- **Focus:** 2px Agent Brass ring, 2px surface offset — the same ring everywhere.

### Status Badges
- **Style:** Tinted pill (approved=jade, pending=caution, rejected=danger, submitted/sent-back=slate) with a 6px current-color dot before the label.
- **Rule:** Always dot + sentence-case label; color is never the only carrier.

### Cards / Containers
- **Corner Style:** 12px radius, hairline border, card shadow at rest.
- **Internal Padding:** 24px.
- **AI Panel:** Agent Brass tint background (60%), 30% brass full border, Sparkles mark in the header, risk pill right-aligned.

### Inputs / Fields
- **Style:** Paper fill, hairline border, 8px radius, brass caret.
- **Focus:** 2px brass ring at 60% + brass border. Placeholder in Soft Slate.
- **Labels:** 14px medium, programmatically associated (htmlFor/id), sentence case with required marks.

### Navigation
- **Sidebar:** Ledger Navy; links in Soft Slate with icon; active link gains white text, 10% white fill, and a 3px Agent Brass bar on the left edge.
- **Filter chips:** Pill buttons; selected = navy fill/white text, unselected = paper/hairline.

### Stat Strip (signature)
A single white container split into four cells by hairlines — no separate cards. Each cell: small muted label, 30px Space Grotesk figure, and a 3px×32px accent bar (slate/amber/jade/red) beneath. On mobile it folds to a 2×2 grid.

## Do's and Don'ts

### Do:
- **Do** set every figure in tabular numerals; misaligned columns read as broken.
- **Do** keep Agent Brass scarcer than any other color — it is the system's voice of intelligence.
- **Do** draw all structure with 1px Hairline (#E4E9F1) rules.
- **Do** pair every status color with a dot and a text label.

### Don't:
- **Don't** place brass on anything a human authored — no brass headings, buttons, or decorations outside AI surfaces.
- **Don't** use one-sided color bars on rounded containers; use a full border, a tint, or a leading icon.
- **Don't** introduce gradients, glass, or all-caps labels; emphasis lives in weight, size, and rarity.
- **Don't** let secondary text drop below 4.5:1 on light surfaces — Muted Slate (#43577A) is the floor, Soft Slate is for navy surfaces only.
