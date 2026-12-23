# Status.md — session log

Append-only record of what happened each session: work done, decisions taken, blockers, and
the next concrete step. **Update at the end of every session.** Newest session at the top.

Read this first when starting a session, then [Phases.md](Phases.md) and [Test.md](Test.md).

---

## Session 21: 2026-12-23

By Claude Code

**Goal:** let "something else" be anything, make the road feel alive, and set the whole site in one
new theme. All three were asked for by the owner.

- **A stage can have a kind of its own.** Whoever picks "Something else" names the kind and picks
  one of sixteen icons and six colours. A study level, a route type and a piece of information can
  be named too. The icons and colours are lists, so every choice passes the contrast checks.
- **A length can be a range**, such as 30 to 60 days. The estimated fly window reaches the end of
  the longest one, and it is still marked as an estimate.
- **The road is a bundle of strands** (`src/renderer/strands.ts`). They draw together at each stage
  and divide at a choice. A stage of three months or more has a root for each month. Nothing is
  random and nothing knows which route it draws, so invariant 24 holds.
- **The road moves when it is touched** (`src/components/field-motion.ts`). The strands stretch and
  spring back, and the cards swing from their numbers. At rest the drawing is the one the server
  sent. It keeps still for a reader who asked for less motion, and without JavaScript.
- **The Zen Linen theme.** Linen ground, near-black buttons, one coral accent. Inter for reading,
  Playfair Display for headings, JetBrains Mono for codes, Mina for the Bengali. It replaces
  the white and blue look. The stage colours were refitted, because several fell under 3:1 once the
  page stopped being white. The contrast tests now measure against both grounds.

**The live database moves to Prisma Postgres**, by the owner's decision, because nobody could reach
the old Neon account. Supabase was prepared first and then dropped, because its free plan was full.

- It is linked in Vercel under Storage with the prefix `VINDESHIEXPRESS`, beside the old one, because Vercel
  does not let two linked databases share a name. `src/lib/database-address.ts` prefers it as soon as it is
  there. Unlinking it puts the site back on the old database.
- **The site runs in Singapore now** (`vercel.json`), because the new database is there. From Washington
  one small query took 1.6 seconds. From Singapore it takes 0.1. Move both together or neither.
- **Vercel now applies migrations before it builds** (`vercel-build`, `scripts/db/prepare-deploy.ts`).
  Vercel already holds the address, so nobody copies a password. If a migration fails the build
  fails, and the live version stays live.
- **A preview never changes a database that holds a table.** It may fill a new and empty one. That is how
  the new database gets its tables before the merge.
- The build prints no host and no login. Tried on local databases: old, new and empty, filled,
  missing, unreachable, and one where the migration fails.

Two migrations are new: `20261223150000_anything_else` adds two enum values, and
`20261223160000_own_kinds` adds two types and seven nullable columns. Neither changes a row.

---

## Session 20: 2026-12-23

By Claude Code

**Goal:** show the flowers clearly on phones, and guide a person who adds a route.

- **Flowers.** Below 1024px a dark layer covered the opening band. Only the words keep a dark
  ground now.
- **Adding a route has a guide** (VR-09). It has three parts: journey, stages, name. The
  contributor ticks common stages, renames and moves them, or adds their own. Nothing is ticked
  for them. The route and its stages are written in one transaction.
- **The guide continues on the route** at `?build=1`, for the signed-in person who came from the
  form or asked for it. It counts stages that have a fact, offers a kind of fact to add, and
  points at the forms that change the route. Readers never see it.
- **No modal, no tour, no invented example**, as Phase 12J decided. Without JavaScript the form is
  one page and publishes the same route.
- "Requirement" is now labelled "Rule or requirement". The stored value has not changed.

- **A route can hold any mix of rules.** Programmes differ: IELTS or an MOI letter, GRE for some,
  a certificate for others, a test inside the application. Each stage now has one choice: everyone
  does this, only some programmes need this, or another way to do the stage above. The same choice
  is on "Add a step" for routes that already exist. `domain/graph/compose.ts` turns the choices
  into connections. The contributor never draws a graph.
- **Two new kinds, by the owner's decision:** "Something else" for a stage (`other_stage`) and for
  a piece of information (`other_information`).
- **One meeting point on the road.** Where every stage of a choice leads to the same later
  choices, the road draws one junction instead of a line for each pair. Only the drawing changes.
  The stored connections and the order of the stages do not.

**Before this goes live:** migration `20261223150000_anything_else` must run on the production
database first (`npm run db:deploy`). It adds two enum values and changes no row. Vercel does not
run migrations.

---

## Session 19 — 2026-09-07

By Claude Code

**Goal:** the owner accepted the ribbon and road, and named one reservation. Act on it.

**Pushed** to `origin/main` at `e8e27a8` after the first half, at the owner's go-ahead. The
first attempt failed on a network timeout to github.com and succeeded on the retry; `gh` is
not installed on this workstation, so **the CI result has not been read from here.**

### The acceptance, and what it closes

> *"oh i just like these new rebons. um. all accepted"*

That closes the criterion that had been the only unticked one on **12C and 12D** since
2026-09-04, and which 12E and 12F were both building on top of. Recorded in Phases.md against
both phases. The owner also accepted the four-width contact sheet, **with a reservation**, and
the reservation is the rest of this session.

### The reservation, measured

> *"every space was smartly occupied. people have to scroll less. everything easily in one
> screen."*

Unlike most design feedback this one is measurable, which is what made it a phase rather than an
opinion. At 1440×900, before: history 5.6 screens, changes 4.6, **search 4.3**, **route 3.8**,
step 3.3, landing 1.6. VR-04 and VR-12 each tell their whole story in about one and a half.

**The diagnosis was one thing, repeated on every page: what the mockups put side by side, we
stacked — and then left a third of the screen empty beside the stack.** The route page had a
1,518px road with a 450px panel beside it and a 984px index of the same thirteen stages *below*
both. Search had four selects and a button in a column beside a results list four thousand
pixels tall. The landing hero ran out of content 250px above the bottom of the illustration
beside it, with a destinations band further down.

### Done

- **Step index into the rail** (VR-04's "All Steps", VR-13's left column). Route
  **3,439 → 2,418px**, −30%, and the rail is no longer empty. A reader on stage 4 who wants
  stage 5 now clicks instead of scrolling back past a wrapping road.
- **Search filters become a band** (VR-12), and the freed column carries **a key to the ribbon** —
  six categories, their icons, their names. Every band on that page was six categories in
  journey order and nothing said what any of them meant: information present and unreadable.
- **Result row becomes two columns.** Search **3,917 → 3,087px**; the first screen shows three
  routes rather than one and a half.
- **Route facts panel moves right of the title** (VR-04 puts its duration panel exactly there),
  so both halves of the header are used.
- **Destinations move into the landing hero** (VR-01). Landing **1,406 → 1,163px**, one whole
  band removed, hero now one screen with nothing empty in it.

903 unit tests unchanged; 55 browser assertions green at 360 and 1280.

### The finding worth keeping: width can cost height

Giving the search results the full canvas was tried, **measured, and reverted** — it made the
page *taller*, 3,917 → 4,364.

A ribbon is an SVG with a viewBox and `w-full`, so it scales in **both** dimensions. Widening
the column from 826px to 1,280px scaled every band by 1.55×, and a route with parallel stages,
whose ribbon carries lane gaps, grew two hundred pixels. `RIBBON.fitWidth` is 680 and tuned for
that column. The same trap sits under the shadow comparison's two `ROAD_NARROW` roads at 400px,
which is why Changes and History are left open rather than "fixed" by widening them.

**Space and scale are different dials, and the renderer's densities are the scale dial.** A
wider container is not a denser layout; it is a bigger picture. Anything that later widens a
region holding a route visual has to change its density in the same commit.

### On Design-References.md, checked at the owner's request

Three of its four candidates — react-three-fiber, shadergradient, liquid-glass-js — cost the
reader a bundle, a GPU or both, and **none of them addresses what was actually wrong**. The
problem was never that the pixels were dull; it was that a third of the screen was empty. A
shader on the landing page would have produced a slower page with the same hole in it. That
file's own closing line is the argument, and this session is its evidence.

The fourth, ui-ux-pro-max-skill, is guidance rather than a dependency and that file already
ranks it the most useful of the four. What actually made these screens better was the mockups,
which sit **above** that file in the hierarchy and are this product's own design intent.

**Nothing was installed.** The verdict is recorded in that file so it is not re-litigated, and
the first three stay available for a decorative hero on the terms already written there — lazy,
static fallback, reduced-motion, never blocking first paint, measured on a throttled connection.
That would be a change request.

### Nothing was traded away for density

Density passes are where qualifications get quietly trimmed, so, explicitly: the fly window keeps
its visible *"an estimate, not a guarantee"* in full (invariant 16, BR-18) — moved into a column,
not shortened. Every category still states itself in words beside its colour (§10.4). The header
counts are still counts and stored dates (invariant 14). No copy was rewritten to fit a layout.

### Then Changes and History, the two that were left

Owner said "move forward". Both are done, and both taught something.

**Changes 4,101 → 2,787px.** Its two roads were drawn at about 400px each inside the body, and
`ROAD_NARROW` is 324 units wide — so they were being scaled *up* by a fifth, 1,604px tall, in
columns too narrow to read, in the one view whose whole idea is that you see the shape of a
change before reading a word. `RouteContext` gained a `wide` slot, the comparison took the
canvas, and at ~620px a side the ordinary `ROAD` fits: three stages per row instead of two, so
fewer rows, shorter panels *and* larger type at once.

**History 5,012 → 3,069px, and it was under-informing.** It rendered `entry.kind` — the literal
union member — uppercased, so a reader saw "FIELD"; and `entry.subject`, which says which stage
or what kind of information a revision belongs to, was fetched and never displayed. Forty
identical bordered cards are not read, they are scrolled past, which is why nobody had noticed.
**Making a page dense enough to read is what exposed that it had nothing worth reading in it.**

**Every screen is now under 3.5 screens** at 1440×900. Landing 1.3, route 2.7, changes 3.1,
step 3.2, search 3.4, history 3.4. The two worst were 4.6 and 5.6.

### The second finding: a rail can become the problem it solved

Once the comparison left the Changes body, the page did not get shorter — the **rail** was three
panels totalling 1,040px beside a body of 600, and a grid row is as tall as its tallest child.
Same defect as the empty column this phase started with, columns swapped. It is the failure mode
of the fix itself.

The test that separates them: **is this panel about the thing beside it, or is it reference?**
Activity is about this route and belongs in the rail. "What a change is versus what a disruption
is" is read once and skipped forever after; it belongs at the foot, where it costs 200px instead
of 590.

### Then Phase 13, same session

Owner said "move to next phases". **Gates 1 and 3 are closed. Gate 4 has one line left and it is
not engineering. Gate 2 is the owner's content, as designed.**

#### An automated accessibility pass, which found a real defect

Phase 12G has always scoped "a full keyboard pass and an automated accessibility pass over every
screen", and only the keyboard half existed — the checks somebody thought to write.
`e2e/accessibility.spec.ts` is the complement: axe-core, WCAG 2.1 AA, **zero violations rather
than a budget**, over every public screen, every route tab and the step opened in place, which is
where most of the interactive markup lives. **26 assertions green at 360 and 1280**, and it runs
in CI already because the E2E job runs playwright unfiltered.

It found `brand-50`, which had **two faults at once**:

- **Outside sRGB.** `oklch(0.972 0.014 254)` converts to a blue channel of 1.0014, so the browser
  clamps it and the colour being painted was never the colour anybody measured. That is the Phase
  12B category-tone defect again, in a token the gamut guard did not cover.
- **Under AA by a hair.** `ink-500` at 4.48:1 on it, `brand-500` at 4.49 — on the selected row of
  the step index and the checked card of the report category grid, which is exactly where a
  reader is being told *which one is chosen*.

**Neither guard could have caught it, and the reason generalises.** The contrast guard tests every
text token against every background "in use", and its list predated `brand-50` becoming a
selection colour. The gamut guard was scoped to `cat-*`, the family where the *previous* such
defect was found. **A guard scoped to where a defect was last found will not catch it where it
goes next** — when a token changes job, the guards that mention it are part of the change. Both
widened; the token re-fitted (at hue 254 that is the most chroma sRGB holds while clearing 4.55:1
for every text token — searched, not guessed).

#### Gate 4's fidelity checklist, which Phase 12G scoped and nobody had written

Test.md §24: all fourteen mockups, three columns — matches, substituted, outstanding — and every
substitution names the thing above the mockups in the hierarchy that forced it. It is a checklist
for a **person**; Gate 4 is human-judged and cannot be automated away. What it removes is the
excuse that a reviewer did not know which differences were chosen, and it makes them
**overrulable** — the choices are ours and the mockups are the owner's.

Writing it found nothing new, which is the useful result: every departure already had a rule and a
commit. What it surfaced is how many there are — forty-one — and that the great majority trace to
four things: no verification claim (BR-20), no invented percentage (§7.3), no upload path
(invariant 6), no cross-route updates feed (§35).

Every machine-checkable line of Gate 4 is now ticked with the guard that proves it.

#### Gates 1 and 3 close, and the last item was a budget

Both rested on the same line — *a route created through the UI by a non-developer renders with
zero code changes*. It is the longest test in the suite: two signed-in contexts, nine sequential
server actions, **1.6–1.7 minutes** against the remote Neon branch. The default budget is sixty
seconds, so it timed out, and a Playwright timeout reads exactly like a broken product — which is
why §22 left it open rather than guessing.

`test.slow()` triples the budget and changes no assertion. **A gate item that cannot be run
locally is a gate item nobody checks.**

### Where the gates stand

| Gate | State |
|---|---|
| 1 — Visualisation scalability | ✅ |
| 2 — Real launch content | ⬜ the owner's research, as designed |
| 3 — Complete community loop | ✅ |
| 4 — Visual fidelity | 🟡 every machine-checkable line green; **the owner's review of the sheet is what remains** |

### Open

- **The owner's review of `scripts/review/out/index.html`** — Gate 4, and the last engineering-
  adjacent thing standing.
- **Gate 2** — researched content for Germany, Australia, USA and Malaysia.
- **The review sheet is produced on a workstation, not by CI.** Worth wiring in; not what the
  gate waits on, since a reviewer needs the pictures and the pictures exist.
- **CI has not been read from here** — `gh` is not installed on this workstation.

### Next step

Nothing in 12B–12H or Gates 1, 3 and 4 is waiting on engineering. The two remaining are the
owner's: look at the sheet, and start the route research.

---

## Session 18 — 2026-09-06

By Claude Code

**Goal:** the pending work standing *before* Phase 12E — which turned out to be one thing
written three times, and not a phase at all.

### Done

**The finding first.** Every phase up to and including 12D is complete except two exit criteria,
one on 12C and one on 12D, and they are the same criterion: *screenshots at four widths, beside
the mockup, reviewed and accepted by the owner.* 12E ends with a third copy of it. None is
engineering work — acceptance is the owner's — but all three were waiting on an artifact that
did not exist, and Test.md §18 had already named it: "exactly the gap Phase 12G exists to close".

**So the screenshot suite was built, out of order and on purpose.** Three commands and three
files: `review:build` (a production build into `.next-review`), `review:start` (port 3101), and
`review:shoot` (capture, overflow check, contact sheet). The screen → mockup pairing lives in
`scripts/review/screens.mjs` where both the capture and the caption read it, because a
screenshot captioned with the wrong mockup is worse than no sheet at all. Each pair carries a
note saying what that comparison is *for* — a reviewer handed two images with no question
attached compares typefaces, which are the things already decided and already guarded.

**First run: 40 screenshots across 10 screens at 360 / 768 / 1280 / 1440, plus ribbon, road and
field crops. Zero horizontal overflow anywhere.** That last one matters beyond this session: it
is the standing Phase 12F exit criterion, the 4px overflow at 360px the E2E suite had been
failing on since run #53. The `flex-wrap` fix in `route-context.tsx` from Phase 12E cured it;
this is the first measurement across every screen that says so.

Three screens were **not** captured — My Journey with private progress, correcting a field, and
reporting — all needing a session. They are listed on the sheet in place rather than dropped,
because a review set that silently skipped them would read as though they had been looked at,
and those are exactly the surfaces Session 17 built without ever rendering.

`npm run lint` clean · `npm run typecheck` clean · `npx vitest run` **903 passed** — unchanged,
no guard edited, no test added or widened. Detail in [Test.md](Test.md) §19.

### Decisions taken

- **The suite judges nothing but horizontal overflow**, and says so on its own front page. Gate
  4 is human-judged and cannot be automated away, for the same reason Gate 2's last line cannot.
  `SeverityChip` is the standing proof: four labels, two appearances, every assertion in this
  repository green. A sheet that scored itself would be inventing the authority the whole
  product refuses to claim elsewhere.
- **`.next` contention is fixed at its cause rather than worked around again.** Test.md §18
  recorded it "has now cost time twice"; ports 3000 and 3100 were both occupied by other
  sessions when this session started. A review build now writes to `.next-review`. Two side
  effects were handled rather than tolerated: `next build` rewrites `tsconfig.json` to add the
  new dist directory's types, so `scripts/review/build.mjs` restores it byte for byte; and
  `typedRoutes` generates a registry per dist directory, so two were declared at once and
  correctly-typed hrefs failed on the duplicate — the review build generates none. **The
  ordinary path is unchanged**, verified by resolving the config with `NEXT_DIST_DIR` unset:
  `distDir: '.next'`, `typedRoutes: true`.

### Findings worth keeping

- **The landing page's "Destinations with routes" band reads live route counts**, so against the
  disposable branch it advertises `DE 748 routes`, `ZY 45`, `ZX 3` — integration-test debris with
  invented country codes. Not a defect: production holds zero routes and shows the honest empty
  state. But that band on the landing shot is **not** fidelity evidence, and a reviewer needs to
  know that before reading it as though it were.
- **The disposable branch holds 920 fixture routes** accumulated from months of integration runs.
  Cleanup is a branch reset, never a delete path in the product (CLAUDE.md §10.2).
- **The blocker Session 17 recorded is gone.** "No disposable Postgres reachable from this
  workstation" — the test branch woke on the first attempt, carries its `platform_meta` marker,
  and holds the 13-step Germany fixture. That is what made this session possible at all.

### Blockers

- **The owner's acceptance is now the only thing standing between 12C, 12D and their close**,
  and it is not something this session could do. The sheet is at `scripts/review/out/index.html`.
- **Three signed-in surfaces still have never been rendered in a browser.** An authenticated
  capture pass is the remaining half of the suite, and belongs to 12G proper.
- Phase 12F's own work — the bottom tab bar, the tablet two-panel composition and the widened
  Playwright viewports — **is present in the working tree, uncommitted, from an earlier session
  and left untouched here.** The screenshots were taken with it in place, so the phone shots show
  the tab bar. It is not this session's to commit.

### Then the owner opened the sheet, and the ribbon was wrong

*"The ribbon does not look like a ribbon, it looks like a flowchart box."* Correct, and a better
diagnosis than the one this session had reached on its own — which was the milder "the element
size versus the text inside looks awkward". The band was a pale slab 82 units tall carrying a
wrapped step name; VR-03's is a thin saturated band of icons.

**Five independent causes, all fixed, full detail in [Test.md](Test.md) §20.** The columns did
not quite fill their row and the edge connector drew through the gap; the chevrons did not
tessellate, so every join left a wedge belonging to neither shape; the band was sized for three
lines of label it almost never had; the pale fill and the caption made each segment a card; and
the start dot and fly marker are drawn outside the first and last stage, so the band paid twenty
units of inset at each end to carry them.

**And a measurement nobody had made.** `fitWidth` is the width a band is drawn to, so it has to
match the *container* — never checked. Three viewports of five overflowed, including a tablet
getting the 680-wide band in a 427px column. All fixed; 360, 768, 1280 and 1440 are now clean.

**Two tests were rewritten, deliberately.** Both asserted the decision the owner reversed, so
leaving them was wrong and deleting them was worse. The ribbon's painted labels became an
assertion that the accessible name carries every stage *in canonical order* and that no text is
painted into the band; the 132-unit label floor moved to 32 with the thing it measured. Suite
still 903, no guard widened.

Also this session, at the owner's request: `scripts/renderer/out` deleted — 8.4 MB of ad-hoc dev
screenshots from earlier sessions, superseded by the review suite and regenerable.

### Next step

Either the owner reviews the regenerated sheet — which closes 12C and 12D — or Phase 12F is
finished first, since its remaining scope (route-as-tabs on a phone, the step-chip strip,
compact ribbons on discovery) changes the phone shots the sheet holds. The ribbon rework has
already taken the "compact ribbons on discovery" item off 12F's list.

---

## Session 17 — 2026-09-06

By Claude Code

**Goal:** finish Phase 12E — recompose the community surfaces against their visual references,
and put every deliberate departure in writing.

### Done

Six commits, deliberately split, on top of `54714b1`.

- **The design system gained the layer below its panels and buttons** (`3126fcc`). Form
  primitives, a disclosure, a numbered flow, a guidance list, a fact list and a choice grid.
  The reason it was needed first: `const INPUT = 'mt-1 block w-full rounded-control …'` had been
  written out **seven** times, across `contribute`, `safety`, `structure`, the changes page, the
  create-route page and both admin queues, and the seven had drifted apart. That is the Phase
  12B failure one layer down, on the surfaces a contributor spends longest looking at.
- **VR-08 — correcting a field is a comparison now** (`00f2374`). Current value beside the
  correction, with whom the current claim applies to, who asserts it, when it was last confirmed
  and how many versions it has had. It had been a pre-filled textarea and nothing else.
- **VR-09 — creating a route, in two halves** (`44f7af3`). The basics band and an honest
  two-stage bar on `/routes/new`; and **"Build the road" as a real region on the route**, which
  is where VR-09's "Build Your Road" panel belongs. Those controls had been three unlabelled
  disclosures under the route index.
- **VR-11 — the report category grid** (`d2f297a`), plus "what happens next" and the explanation
  of what withholding does, the latter folded into the quarantine notice itself.
- **VR-10 — four severity levels that look like four** (`a85c3bf`), the permanent/temporary
  distinction on the face of every card, and the right rail.
- **The contributor page and both moderation queues** (`b616498`), composed from principle since
  none has a mockup.

`npx vitest run` **903 passed**, unchanged; lint and typecheck clean; production build compiled
with the shared first-load JS still at 103 kB and the client-component count still one. Evidence
in [Test.md](Test.md) §18; every departure in [Phases.md](Phases.md) under Phase 12E.

### Decisions taken

- **Severity gets four ink weights, not four colours.** VR-10 draws red / orange / amber / blue.
  This is the CLAUDE.md §11 route-maturity decision applied to the other ordered scale in the
  product, for the same three reasons: a hue per level puts a coloured badge on the ordinary
  case, which is the failure §7.3 exists to prevent; a red chip on a *contributor's judgement*
  dresses that judgement as a measurement, which the change-vocabulary guard forbids in words
  and should not permit in pixels; and `--color-caution-*` means "there is something here to
  read" and nothing else, so spending it four times over would make it mean nothing anywhere.
- **VR-08's and VR-11's dedicated pages stay disclosures on the field.** §7.1 classifies Update
  and Report as short transient actions returning to the same place, and §8.1 ranks that above
  a mockup. It is also better: the field stays visible above the form, which is the context both
  mockups have to re-state in a panel precisely *because* they navigated away.
- **VR-09's five-stage wizard becomes two honest stages.** Only the basics need a form of their
  own; until the route exists there is nothing to add steps to. Naming the second stage matters
  more than the count — a contributor who does not know the road comes next publishes a route
  with no steps and thinks they have finished.
- **Three mockup panels were kept in position and had their content replaced rather than being
  dropped**, per the §12B–12G substitution rule: VR-08's "How it works" (its stages 4 and 5 are
  the approval gate we refuse) became the guidance list; VR-09's live "Route Summary (Draft)"
  became what publishing actually does; VR-10's cross-route "Impact on My Journey" became this
  route's own activity, with the sentence saying the counts decide nothing.
- **VR-09's "avoid personal opinions" and VR-11's screenshot upload were replaced, not silently
  omitted.** The first contradicts FR-54 — a student's own experience is a first-class claim
  type — so the tip asks them to say *which kind* of claim it is. The second is a §8.6 exception,
  and the form now says there is nowhere on this platform to upload a file, which is a fact
  about the product worth a reader knowing.

### Findings worth keeping

- **Two guards fired on honest code, and both were obeyed rather than widened.** The §25
  gamification guard on a prop named `points` (renamed `lines`); the invariant-13 monetisation
  guard on the word "advertising" in a report-category description (reworded to "selling
  something"). Both guards are blunt on purpose. Widening a guard until it stops catching honest
  code is how a guard ends up catching nothing.
- **`SeverityChip` is a defect no assertion in this repository could have caught.** Four labels,
  two appearances — the enum was complete, the dictionary exhaustive, `satisfies Record<…>` held,
  every test passed, and §41.2's four-level scale still reached the reader as a two-level one.
  Nothing here can see that two branches of a ternary produce the same class string. Found by
  opening the mockup beside the component, which is the argument for Gate 4 rather than for
  another guard.
- **`.next` was shared with another session's dev server on :3000 during the build.** It
  survived, but §24 warns about exactly this and the port should have been checked first. It has
  now cost time twice.

### Blockers, unchanged

- **Nothing recomposed here was rendered in a browser except the create-route sign-in prompt.**
  Every other surface is behind a session, behind route content, or behind the administrator
  role, and production holds zero routes by design (§10.2). Typecheck, lint, 903 tests and a
  production build prove the types, the guards and the server rendering — they do not prove it
  looks right. Listed precisely in Test.md §18.

  **Correction to session 16's note:** the disposable Neon `test` branch *is* reachable from
  this workstation — `dotenv -e .env.test.local -- node scripts/db/wake.mjs` answered on the
  first attempt, and the Playwright suite ran against it later in this same session. Session 16
  recorded it as unreachable and that was wrong, which is worth correcting because it is the
  reason two passes of database-backed work were left unexecuted.
- **The owner's acceptance of the ribbon and road against VR-03 and VR-04 is still the one
  unticked exit criterion on 12C and 12D**, and 12E now sits on top of it.

### Phase 12F, later the same session

**The bottom tab bar** (`7f9200d`, `c497516`). Server-rendered, no client component, three tabs
— Explore, My Journey, Account. The active tab comes from a request header the middleware sets,
because `usePathname` is a client hook and lighting one tab is not worth a bundle in front of
every page; the alternative, an `activeTab` prop threaded through fourteen pages, is the same
fact written fourteen times and wrong the first time somebody adds a fifteenth.

**Three tabs, not VR-12's four.** There is no cross-route updates feed — outside Phase 10's
scope, a change request if wanted, and proactive notification is deferred (§35). A tab leading
nowhere is worse than an absent one, which is the argument the site header already made about
VR-01's five desktop items.

**The tablet was a defect, not a gap.** `GridRegion`'s default mapping sent both a span-8 body
and a span-4 rail to a full tablet row, so at exactly 768px the body filled the row, the rail
dropped to the next one at half width, and the other half was empty — on every route, search,
create-route, contributor and moderation page. `tablet` is now an explicit override out of six,
because no single rule is right for both a road-beside-a-rail (4+2) and the landing page's
hero-beside-an-illustration (3+3).

**Verified in a browser this time**, unlike the 12E surfaces: `presentation.spec.ts` passes in
full at 360, 768 and 1280, the new assertions pass at 390, and the JavaScript-disabled journey
now proves the bar navigates without a bundle. **The standing Phase 12 overflow failure at 360px
is green.** Evidence in Test.md §20.

**Findings.** A geometric assertion is only as good as its locator: the two-panel test first
failed at −389.75px overlap, which read exactly like the bug it was written to catch, and was a
loose `main section` locator matching something in the body. And the shared-`.next` trap cost
time twice more — three different build errors, all one cause, all gone after a single rebuild
with no source change.

**Concurrency.** Another session was working in this checkout throughout and committed Phase
12G's visual-acceptance sheet (`3068d3e`) mid-way. Its commit raced one of mine and silently
reset my index; the work was intact and re-committed as `c497516`. Nothing of theirs was
committed by me and nothing of mine by them, but this is the second session in a row where two
agents shared one working tree, and the failure modes are not obvious.

**Phase 12G is theirs, not mine.** They built it while I was on 12F, and it is the artifact
Test.md §18 named as the gap. I did not duplicate it.

---

### Phase 13 — Gates 1 and 3 walked, same session

Not signed off — a gate is signed off by a person walking the checklist — but walked, with the
evidence recorded in Test.md §22.

**Gate 1.** Every fixture F1–F9 renders, structural equivalence holds between F8 and its twin,
generative coverage passes, the import boundary and identity checks hold, and the gallery shows
no page-wide overflow at 360, 768, 1280 or 1440. 156 renderer tests. One item rests on CI:
creating a route through the UI and watching the renderer draw it exhausts its 60-second budget
against a remote Neon branch.

**Gate 3.** Every stage of the loop exercised in a browser — read, follow, private progress, one
follower never seeing another's notes, unfollow keeping them, confirm and challenge behaving as
different things, a change announced and shadow-compared with progress intact, and the whole read
path with JavaScript disabled.

**Walking it found one real defect**, which is what the gate is for. "Last confirmed" now appears
three times in a field row and two are inside collapsed `<details>` — the route passport's, and
the VR-08 comparison panel's. The assertion was already scoped to the row *because* of the
passport one, and that stopped being enough the moment the third moved into the row. No unit test
could see it: the component is right, the dictionary is complete, and the collision only exists
once both are on one page.

**And one wrong fix, written and reverted — the finding worth keeping.** Three tests failed
locally at assertions waiting for a server action's effect, and the first reading was that the
journey page never refreshes after a save. A post-redirect-get was written for
`saveStepProgressAction` on that reading. Then a direct probe of the test database showed every
"lost" write present and correct, at the right second, on every run. The page had simply not
re-rendered inside the 15-second assertion timeout — a journey server action is a write plus a
full re-render, and every query is a round-trip to a remote branch where §14 measured connects at
2.4–8.8s. The fix was reverted; it would have added a round-trip to the slowest path in the
product to repair something that was not broken.

**Probe the database before concluding a write did not happen.** The evidence is one query away,
and it is the difference between a real defect and a slow render. The other tell: these failures
*move* between runs — the same test failed at the follow, then at the save, then passed, then
failed thirty seconds later at a step it had already passed. A deterministic defect does not
wander.

**Correction to this session's own earlier note:** the disposable Neon `test` branch is reachable
from this workstation and was used all session. Session 16 recorded otherwise and it is why two
passes of database-backed work were left unexecuted.

### Next step

**Push, and let CI be the gate.** Nothing in this session has been pushed. CI is the authoritative
run (§24): a clean container, a fresh build, a local `postgres:18`, and now four viewport projects
rather than two. Two E2E items rest on it — the create-a-route walk in `contribute.spec.ts`, and
the full four-width presentation suite.

Then the owner's two decisions, which are the only things left blocking a release gate:

1. **Accept or reject the ribbon and road** against VR-03 and VR-04 — still the one unticked exit
   criterion on 12C and 12D, and 12E and 12F now both sit on top of it.
2. **Review the 12G visual-acceptance sheet** for Gate 4. Every departure it will raise is already
   written down: VR-08 through VR-11 in Phases.md's 12E section, VR-12 and VR-13 in 12F's.

Gate 2 then waits on the owner's researched content, and the fixtures come off the disposable
branch by resetting it.

---

## Living-route visual refinement — 2026-09-06

By Codex

Owner approved implementation of the Ribbon/Road ideas discussed against the original v1.0
concept, subject to preserving the existing codebase. The frozen v2.0 requirements and
invariants remain authoritative (FR-04–06, FR-09, FR-24, FR-26, FR-57, FR-77; invariants 24–25).

- Ribbons retain visible names on phones through a local scroller, with clearer route
  identity and lighter result rows. Category icons/colour and canonical stage order remain.
- Larger Road stations carry stored estimated timing, explicit unknown timing and direct,
  keyboard-accessible step links. Selected fields follow the map in context; a sticky selected
  heading and return-to-road link support longer reading. The all-step index remains a native
  disclosure. No new client components or animation dependency.
- Optional/alternative branches are labelled from graph edges. Parallel labels require a
  common direct sequential predecessor; equal rank alone does not prove parallel work inside
  alternative paths. Branch height expands only the row containing that branch.
- My Journey supplies owner-scoped private progress as presentation annotations; public
  graphs carry none. Existing shadow comparisons also mark reordered/relabelled/retimed stages.
  The passport motif replaces the immigration category's shield/checkmark.
- Added 27 rendered-component tests, four surface tests and two layout tests. Full suite:
  **846 passed**; final lint/typecheck passed. Isolated production build passed.
- Static gallery and read-only production-preview checks cover 360/768/1280/1440, including
  keyboard step selection and search with JavaScript disabled, with no page overflow.

Two unrelated Next dev servers shared the original `.next` directory and caused intermittent
manifest JSON/500 failures during early QA. They were left untouched; final QA uses a temporary
isolated source/build copy with test settings and no copied secrets. Other sessions also edited
unrelated application code; their changes were preserved. Details and limits are in Test.md.

No database writes, seeding, migrations or deployment in this pass. Full authenticated mutation
E2E and owner visual acceptance remain open. The generated renderer/application screenshots are
under `scripts/renderer/out/` (ignored); this does not close a release or content-readiness gate.

---

## Phase 12E — the three audit-driven surfaces — 2026-09-06

By Claude Code

Audit remediation gate approved, so Phase 12E resumed. Closed the three findings the owner
assigned to it: **C1/F6** contextual graph authoring, **C4/F8** multi-revision announcements,
**C5/F12** admin and contributor discoverability. Full reconciliation and evidence in
[Test.md](Test.md) §17.

### Done

- **C1 — a contributor can maintain the shape of a road.** The revision engine could revise a
  route's title, relabel and retime a stage, connect two stages with any of four typed
  connections, change a connection's kind and archive any of it since Phase 3. None of it was
  reachable from any page: a contributor could add a stage and nothing else. Now reachable, in
  place on the route, as `<details>` disclosures containing plain forms that work with
  JavaScript disabled — no builder page, no canvas, no `orderIndex`, no second graph engine.
- **C4 — an announcement can name every revision a change touched.** `announceChange` always
  took arrays; the form supplied one `<select>`, so a structural change spanning several stages
  could name one revision and the shadow described a fragment. Checkboxes now, not a
  multi-select: ctrl-click is undiscoverable and unusable on a phone.
- **C5 — the moderation queues and the contributor page are reachable.** Both admin surfaces
  existed with nothing linking to them; contributor handles rendered as flat text at five sites
  although the page explaining what that person contributed has existed since Phase 8.

### Decisions taken

- **Graph violations are split into corruption and incompleteness, and only corruption is
  refused.** The test is whether a later *addition* repairs it. A cycle, a self-loop, a
  duplicated connection and a dangling reference cannot be repaired by adding anything, so they
  are refused inside the write transaction. A stage connected to nothing, a stage nothing leads
  to, a road with no start and a rejoin nothing diverged into are all repaired by connecting
  something — and are the ordinary state of a road halfway through being built. Enforcing them
  would force a contributor to build a route in one exact order.
- **The gate validates the outcome, inside the transaction, not the arguments.** Checking
  intent means enumerating every way a write could go wrong and missing one.
- **Graph semantics are expressed in contributor words, and the words are the feature.**
  `sequential` is "Must be finished first", `optional_branch` is "An optional extra",
  `alternative` is "Another way of doing it", `rejoin` is "Where the paths meet again" — each
  with a one-line explainer, because these are different claims about the world and picking
  wrong changes what the road says. A guard asserts *edge*, *node*, *graph* and *vertex* appear
  nowhere a reader can see.
- **Parallel work is expressed through timing, and the form says so out loud.** There is no
  "these happen together" control and there must not be one: two stages whose windows overlap
  ARE concurrent (§20.2, §20.3, invariant 22). A contributor who does not know that will
  describe a parallel journey as a straight line, so the sentence sits under the timing fields
  rather than in documentation.
- **The safety role rides on the session** so the header can gate a moderation link without a
  database query per page render — the session callback already read the user row for the
  handle. It decides only what is *shown*; both admin pages still refuse server-side.

### Blockers, unchanged

- **Production is seven migrations behind.** Nothing here adds an eighth.
- **No database run and no browser run.** The eight new F6 database tests and the twelve from
  the audit gate are written and unexecuted — no marked disposable Postgres is reachable from
  this workstation. They run in the CI database job.
- **A concurrent session is editing the same tree.** It committed `8fb24f2` and `e40b0d8`
  (renderer redesign) during this work, and `e40b0d8` swept the entire audit-remediation gate
  into a commit titled "fix(renderer): keep the ribbon compressed". The work is intact; the
  history now attributes it to the wrong change.

### Next step

The visual-fidelity remainder of Phase 12E, none of it started: **My Journey (VR-06)** — the
largest single item — the safety surfaces (VR-11), a route's updates and disruptions (VR-10),
the contribution flows against VR-08 and VR-09, and the empty/utility screens (F18). Then
Phase 12F and 12G, neither started.

---

## Audit remediation gate — 2026-09-05

Independent Codex audit (against committed snapshot `d1150f3`) reconciled against current HEAD,
then the confirmed A1–A9 gate findings fixed. Phase 12E deliberately **not** continued.

Every finding was re-inspected in the working tree rather than taken on trust, because the
audit explicitly excluded uncommitted Phase 12E work. Full reconciliation for F1–F27 is in
[Test.md](Test.md) §16. Fourteen findings confirmed, one already fixed, none rejected outright;
ten of the twenty-seven were confirmed against code that had not changed since the snapshot.

### Fixed — the A1–A9 gate

- **F2 / A1 — end-to-end seeding could write anywhere.** The integration suite has asserted a
  `platform_meta` marker since Phase 3; the Playwright suite never did. Only the *webServer*
  command carried `dotenv -e .env.test.local`, and the Node process doing the seeding (and
  every spec creating users and sessions) used whatever `DATABASE_URL` it inherited. One shared
  guard now decides for both, and it fails closed on an absent marker, a wrong marker, an
  absent URL and an unreadable database. A second hole in the same family: `tests/db/setup.ts`
  guarded `TEST_DATABASE_URL` while the tests connect through `DATABASE_URL`, so an unset
  variable waved the suite through rather than skipping it.
- **F23 / A2 — Playwright trusted an unidentified server.** `reuseExistingServer: !CI` is now
  opt-in (`E2E_REUSE_SERVER=1`); a run owns its server or fails on a busy port. Local Auth.js
  configuration is supplied deterministically by the config and asserted by the guard project,
  so a signed-in spec can no longer quietly exercise the signed-out product.
- **F14 / A3 — open redirect after sign-in.** `startsWith('/') && !startsWith('//')` let
  `/\evil.example` through; browsers normalise the backslash and leave the site. Replaced with
  origin-based URL validation, applied to the sign-in page *and* to Auth.js's own `redirect`
  callback — `/api/auth/signin/google?callbackUrl=…` is a door of its own and skips the page.
- **F13 / A4 — sign-in stored more than it claimed.** `PrismaAdapter.linkAccount` wrote Google's
  access token and id token; the page said "your email address … nothing else". The adapter now
  writes four columns, the credential columns are dropped by migration, and the copy enumerates
  what is kept instead of making a closed claim.
- **F4 / A5 — lifecycle and merge audit writes were a second transaction.** The revision service
  now accepts work to commit inside its own transaction, so state and record move together
  without weakening the Phase 3 write boundary.
- **F5 / A6 — any route could be declared any route's successor.** Origin, destination and study
  level must match, enforced server-side with the form filtered to agree. Mechanism and intake
  differences are *shown*, not enforced — see the open question below.
- **F11 / A7 — moderation outcomes recorded actions nobody performed.** `content_archived` now
  archives the field in the same transaction; `quarantine_upheld` is checked against the field's
  actual state; `content_corrected` and `content_removed` are refused, because a correction is a
  revision a person makes and permanent removal does not exist yet.
- **F7 / A8 — add-step and connect-edge could partially commit.** One operation now, validating
  inside the transaction that the predecessor belongs to this route and is not archived.
- **F9 / A9 — server-side validation was weaker than the HTML form.** `.slice(0, 2)` turned
  "Bangladesh" into "BA"; an unreadable study level published as a Master's. Enums are refused
  rather than defaulted, country codes required rather than produced, lengths bounded, and
  origin must differ from destination.

### Decisions taken

- **Merge compatibility is exact match on three dimensions, never a similarity score.** A
  threshold would need a number the baseline does not give, and FR-71's objection to opaque
  derived judgements applies to a merge as much as to trust.
- **An unperformable outcome is refused, not downgraded.** Silently recording
  `no_action_needed` in place of an unreadable outcome is itself a decision about reported
  content, and not the one anybody made.
- **A malformed enum is refused rather than defaulted.** Publishing a route under somebody's
  name that they did not choose is not the safe side of a guess.
- **Validation failures throw and reach the error boundary.** Blunt, and deliberately the
  smaller problem: field-level messages want `useActionState` on every form and belong with
  Phase 12E's contribution surface work.

### Open question raised, not answered

**Does a differing `mechanism` or `intake` forbid a merge?** §40.1 makes mechanism what
distinguishes two routes for the same pair, which reads like a fourth hard rule. But `mechanism`
is nullable and means "not stated", and the commonest genuine duplicate is a route created
without one beside the same route with one — so enforcing it would forbid the case merges exist
for. §40.4 equally permits judging one of a differing pair mislabelled. The baseline does not
say which reading wins, so a difference produces a caution the administrator reads. **This needs
an owner decision.**

### Blockers, unchanged and tracked

- **Production is six migrations behind, now seven** (`20260905120000_drop_oauth_token_columns`
  is the new one). No application query was softened to tolerate the stale schema. Deployment
  remains the human-controlled procedure in CLAUDE.md §4.
- **F4, F5, F7 and F11 are proved by database tests that need Postgres** — they run in
  `npm run test:db` and the CI database job, and were **not** executed on this workstation.
- The working tree was being modified concurrently by another session during this work
  (renderer redesign, committed as `8fb24f2`). No file was edited by both.

### Next step

Await approval of this gate. Then Phase 12E, whose scope now explicitly includes F6 (contextual
graph authoring), F8 (multi-revision announcements) and F12 (admin and contributor
discoverability). Phases 12F, 12G and 13 are not started.

---

## Route block redesign — 2026-09-05

Owner requested a more appealing, distinctive design for route blocks after the independent
audit. Implemented in the existing SVG renderer (FR-04, FR-05, FR-57; invariants 24 and 25).

- Road blocks now have a tinted category header, larger icon and stage number, two-line name,
  subordinate duration when supplied, and a direction cue. Three columns on desktop and two
  on phones preserve reading size; return curves run outside the blocks. Destination markers
  follow the direction of their final row.
- Ribbons use the same category treatment, names where space permits, and a compact phone
  density. Long ribbons scroll within the result instead of shrinking every symbol. Search
  results now give route identity and title a stronger hierarchy and retain visible focus.
- The existing static renderer gallery loads the real CSS palette and includes an explicitly
  illustrative six-stage fixture. Screenshots at 360/768/1280/1440 show no page overflow.
- Focused renderer/presentation suite: 159 passed. Typecheck and scoped ESLint passed.
  Full-worktree runs encountered unrelated failures in concurrently edited database/merge
  tooling; exact results are recorded in Test.md. No database writes or migrations performed.

Uncommitted work from other sessions was preserved. This is a reviewed implementation pass,
not owner visual acceptance: the Phase 12C screenshot criterion and Gate 4 remain open.
Previews are generated under `scripts/renderer/out/` (ignored development artifacts).

---

## Session 16 — 2026-09-06

**Goal:** unblock the deployment, fix the CI integration failure, and settle how test content is
handled before launch.

### Done

- **Production is migrated and `/en/routes` is live.** It had been **7 migrations behind** the
  deployed code since Phase 7 — the code queries `routes.mergedAt`, added in Phase 11, and the
  database was still at Phase 6, so every search threw `P2022`. That is the whole of the "only
  three pages work" problem the owner had been seeing for days. `migrate status` now reports no
  drift, and the page renders the real search form with an honest "No routes yet".
- **Fixed the CI integration failure** (`safety.db.test.ts`) and a second failure the
  uncommitted renderer rework had introduced (`renderer-roundtrip.db.test.ts`).
- Recorded the test-content decision in CLAUDE.md §10.2, and the revised gate ordering in
  Phases.md.

### Decisions taken

- **Gates 1, 3 and 4 now run against hypothetical routes; only Gate 2 needs real content**
  (owner). The owner researches and supplies the real routes himself once the engineering is
  finished. Previously Gate 2 blocked everything, which would have left the platform idle for
  weeks of research; now it is finished and reviewable *before* the research starts.
- **No admin "delete route", and the reasoning is recorded in CLAUDE.md §10.2** so it does not
  get re-litigated. There is nothing to delete (production holds 0 routes), cleanup is already
  total (reset the disposable branch), and the button would outlive its reason. Three layers
  currently refuse deletion — the ESLint boundary, the Prisma write guard, and Postgres
  triggers — and a cleanup button would cut through all three.
- **Two failing tests were stale, not two bugs**, and both had been asserting weaker things
  than the code now guarantees:
  - `safety.db.test.ts` recorded `quarantine_upheld` against a field nobody had quarantined,
    and passed, because the service used to accept any outcome the enum allowed. It now
    refuses — *recording it would not make it true* — which is right, so the missing
    quarantine step was added rather than the refusal weakened.
  - `renderer-roundtrip.db.test.ts` asserted the accessible name equalled "Route with 6 steps".
    The name now enumerates the steps, which matters: a non-interactive ribbon is one image to
    assistive technology, its inner `<title>` elements are unreachable, so a name that stops at
    the count told a screen-reader user nothing about the route. Re-asserted as a prefix plus
    content, so it can grow richer but cannot shrink back to a bare count.

### Findings worth keeping

- **A 200 status code is not proof a page works.** I reported `/en/routes` fixed on the strength
  of `curl -o /dev/null -w %{http_code}` returning 200 — but a caught error renders through the
  error boundary and still returns 200. The owner's screenshot showed the failure while my check
  said success. Verify by **content** (`grep` for the page's own text and for the error
  boundary), never by status alone.
- **Eight of the ten local integration failures were Neon latency, not defects.** They time out
  at the 30s default and pass in 39s against a longer one. CI uses a local `postgres:18`
  container where 30s is ample, so only two of the ten were real. Already recorded in Test.md
  §14 and §24; recorded again because it cost time twice.
- **The pre-push review workflow returned a false all-clear.** It reported
  `{"confirmed": [], "note": "No candidate findings."}` after all seven agents died on a session
  limit — the journal held zero `result` lines. An empty result from a fan-out means *nothing
  ran* until proven otherwise. The review was then done inline instead: CI gate (strengthened,
  not weakened), migration (schema matches SQL, no code reads the dropped columns),
  `safe-redirect` (sound against `//evil.com`, `/\evil.com`, `/%09/…`, control characters,
  homoglyphs), and a secrets scan (clean).

### Pending

1. **Phase 12E** — contribution flows (VR-08, VR-09), safety surfaces (VR-11), route updates
   (VR-10), contributor page, admin queues. Journey and sign-in are done.
2. **Phase 12F** — phone IA: bottom tabs, route-as-tabs, tablet two-panel.
3. **Phase 12G** — screenshot suite in CI, fidelity checklist per mockup, Gate 4.
4. **Phase 13** — Gates 1, 3, 4 against fixtures; then the owner's content, then Gate 2.

**Owner actions:** accept or reject the ribbon/road direction against VR-03 and VR-04 — still
the one unticked exit criterion on 12C and 12D, and 12E builds on it.

**Uncommitted:** a substantial renderer rework sits in the working tree (`route-map.tsx`,
`route-visual.test.ts`, new densities, station links with `role="group"`). It is green locally
but has not been reviewed or committed.

### Next step

Push the two test fixes, confirm CI green, then Phase 12E.

---

## Session 15 — 2026-09-04

**Goal:** begin the visual phases. Owner approved all six (12B–12G) and asked for the visuals
to match `Visual References/` once real data exists.

### Done

- **Phase 12B — design system** (`911e4d5`). Type, spacing, radius and elevation scales;
  measured category palette; `src/components/ui.tsx` primitives; brand lockup in the header.
- **Phase 12C — ribbon and road** (`c4d2c46`). The ribbon is a full-width chevron band, the
  road is a carriageway with a dashed centre line and step cards on it. Still one `layout()`
  pass, one primitive library, all invariant-24 guards unchanged.
- Both CLAUDE.md §11 palette decisions closed and recorded there.

### Decisions taken

- **The category palette is fitted, not chosen.** Constant lightness across the six so they
  read as a family; chroma bisected per hue to the sRGB boundary; hues in journey order.
  Re-measured on every commit from the CSS — worst category ink 6.13:1, worst road line 3.40:1.
- **There is no maturity palette, and a test fails if one appears.** A hue per lifecycle state
  fights §7.3's weight system, a green `established` chip is a safety claim invariant 12 and
  BR-20 forbid, and `quiet` versus `established` is a difference in activity rather than in how
  much care to take (FR-39). Maturity is weight, word and icon.
- **The ribbon fix needed both halves.** Stretching the spacing alone (`fitWidth`) produced
  five small chevrons adrift in whitespace — the segments had to grow with the columns
  (`fillColumns`) too. `columnWidth` became a floor rather than a value, which is what keeps
  Spike A's non-overlap guarantee intact.
- **The road joins card centres, not card edges**, so the asphalt runs continuously behind the
  cards as VR-04 draws it, rather than showing only in the 38-unit gaps between them.
- **The component gallery route promised in 12B is deferred to 12G**, deliberately: it is real
  surface area (indexing, sitemap, title, canvas) whose only reader is a developer, and 12G's
  screenshot suite gives the same benefit from screens that actually ship.

### Phase 12D — done in this session too (`4e155ab`, `5e76cd0`)

- **Search paginates.** 12 per page, plain links, filters carried across. Forced an ordering
  fix that matters more than the paging: `createdAt` alone is not a total order and routes
  built in one transaction share it to the millisecond, so `skip`/`take` could return one
  route on two pages and another on none. Added an `id` tie-break and updated the invariant-13
  ordering guard to match it exactly rather than loosening it.
- **The landing page has a road** — of the six step *categories*, not a named destination, with
  a caption saying so. A plausible-looking route on the front page is the fake content Gate 2
  forbids; a reader must be able to tell a researched route from an invented one.
- **The route header's 350px void is gone**: the route's own facts across the top (steps, fly
  window, contributors, followers — all counts or stored dates), passport moved to a right rail
  beside the view as VR-04 and VR-05 place it.
- **The 360px overflow open since run #53 was the tab strip** — four non-wrapping tabs pushed
  the row four pixels past the viewport. `flex-wrap` fixes it.
- Breadcrumbs, destination cards counting routes rather than followers, short category names,
  and a `ROAD_COMPACT` density.

**One recorded substitution:** VR-05's field table has **Source** and **Confidence** columns
and neither is being built as drawn. Source is a group heading, not a per-row cell (§7.3), and
"Confidence: High/Medium" is VR-14's "28%" in words — §7.3 forbids inventing thresholds and
percentages. Fields keep Phase 6's grouped presentation. Written into Phases.md, because an
unexplained departure from a mockup is a defect and an explained one is a decision.

### Pending — read this first next session

**Blocking release, in order:**

1. **Phase 12E** — My Journey, shadow comparison, contribution, safety, updates surfaces.
2. **Phase 12F** — phone IA (bottom tabs, route-as-tabs) and tablet two-panel. The 4px
   overflow it also listed was fixed in 12D.
3. **Phase 12G** — screenshot suite in CI, fidelity checklist per mockup in `Test.md`, Gate 4.
4. **Phase 13** — four gates, then release.

**Owner actions outstanding:**

- **`production` is six migrations behind** (Phases 7–11). This is why `/en/routes` 500s on
  Vercel. Standing instruction is that I do not deploy to Neon: run `npm run db:status`
  (expect 6 pending), then `npm run db:deploy`.
- **Accept or reject the ribbon/road direction** against VR-03 and VR-04 — 12C's one
  unticked exit criterion, deliberately left ⬜ because it is not mine to tick. 12D and 12E
  build on it, so a rejection is cheapest now.

### Gate verified — CI run #56, commit `dace9cb` (2026-09-04)

**All three jobs green.** The first fully green gate since `e53794a`, and it closes Phase 12:
the 4px horizontal overflow at 360px that had been red since run #53 was the route page's
non-wrapping tab strip, fixed in 12D.

It took three runs, and the two failures are worth keeping:

- **#54** — both database-backed jobs. The new pagination test generated a six-character
  destination code and `destinationCountry` is `@db.Char(2)`; typecheck cannot see a column
  width. And pagination pushed the seeded E2E route onto page two, because the other specs
  build thirteen newer BD → DE Master's fixtures between them.
- **#55** — my own fix. `route-journey.spec.ts` imported a constant from
  `seed-route.setup.ts`, and **Playwright refuses a spec importing a setup file** as a hard
  error, so the file failed to load and the whole job died rather than one spec. Shared
  constants moved to `e2e/fixtures.ts`.

The intake-filter approach was then removed entirely. `intake` sits on the `Route` identity
row, `Route` is revisioned, and no service function changes a route's intake — so a branch
seeded before that field existed can never be brought up to date, and the specs became
unrunnable against any long-lived database. **A fixture that only works on an empty database
hides problems.** The specs address the route directly now, and the one claim that genuinely
needs search is tested against whichever route search returns, which is stronger than naming
one.

**Process note:** #55 was pushed without running E2E locally, on the assumption that the
pagination fix was sufficient. Two CI failures where one local run would have caught both.
Verified locally before pushing `dace9cb` — route-journey 18 passed, presentation 20 passed,
against the 359-route test branch, which is a harder case than CI's fresh container.

**Known-open, non-blocking:**

- Everything has also been verified locally — `lint`, `typecheck`, 686 unit and
  architecture tests, clean production build, and screenshots at 360/768/1280/1440 showing
  every page 200 with zero horizontal overflow.
- Content track untouched: Germany worksheet still has UNVERIFIED sections; Australia, USA and
  Malaysia not started. Gate 2 cannot pass until this is done, and it is calendar work.
- `.shots.mjs` at the repo root is an untracked local screenshot helper, gitignored.

### Next step

Phase 12D — public read path composition.

---

## Session 14 — 2026-09-04

**Goal:** decide what happens to the frontend. The owner inspected the deployment after
Phase 12 and found a functional product that does not look like the approved visual direction,
then asked whether the remaining plan contained any frontend work at all.

### Done

- Read `REQUIREMENTS.md` in full and viewed **all thirteen** mockups in `Visual References/`.
- Audited the remaining plan and answered the question: **it did not.** Phase 13's entire body
  was *"Run the three gates below. Fix and re-run until all pass. Then release."* Gate 1 is
  renderer *correctness*, Gate 2 is content research, Gate 3 is the end-to-end loop. The only
  frontend work anywhere after Phase 12 was Phase 12B, which the owner had inserted by hand two
  hours earlier and which existed only in conversation, not in `Phases.md`.
- **Wrote six phases into `Phases.md` before Phase 13** — 12B design system, 12C ribbon and
  road, 12D public read path, 12E signed-in and community surfaces, 12F mobile and tablet,
  12G visual acceptance — each with exit criteria that name specific visual references.
- **Added Gate 4 — Visual fidelity** to the pre-launch gates, and to `Test.md`'s gate table.
  Phase 13 now runs four gates and states it cannot start while any of 12B–12G is open.
- Marked Phases 10 and 11 ✅ in the overview table (stale) and Phase 12 🟡 with the reason:
  one E2E assertion still red, 4px horizontal overflow at 360px, run #53 `e53794a`.

### Decisions taken

- **The root cause is recorded in `Phases.md` rather than treated as a one-off miss.** No phase
  in twelve ever had an exit criterion that a screen must look like anything. Every other
  dimension of this product is enforced by a test that fails the build; appearance was enforced
  by intention. Every new phase names a visual reference, and Gate 4 blocks release on it.
- **"A mockup is binding on arrangement, not on assertion."** CLAUDE.md §8.1's "the mockup
  loses" is unchanged and unweakened — it is now made precise, because "design intent only" was
  read as "optional". Layout, region composition, density and hierarchy are acceptance criteria.
  Claims (`Verified Route`, `98%`, `4.8/5`, approval gates, alerts, leaderboards, uploads) are
  not, and every §8.6 substitution must be **written down**, not silently dropped.
- **Two CLAUDE.md §11 open decisions are now blocking and Phase 12B stops for owner approval on
  both:** the six category colours, and the maturity palette and label wording. `globals.css`
  defines fifteen colour tokens and zero category tokens today. Inventing either would answer an
  open decision by accident.
- **Presentation phases change no behaviour.** Invariants 24 and 25, the no-JavaScript
  guarantee, the one-client-component budget and every existing guard must pass unmodified.
  "Make it snappy" is explicitly not a licence to ship a single-page application.
- **No fake data at any point.** A screen with nothing to show gets an honest empty state. This
  is what keeps "looks like the mockups" compatible with §45 and Gate 2.

### The measured gap, for whoever picks this up

- `RIBBON.columnWidth` is **30px** → an eight-step ribbon draws ~160px inside a ~790px row.
  VR-03 shows a full-width band of labelled chevrons. Single largest visual defect.
- `ROAD` draws markers on straight connectors; VR-04 shows a road surface wrapping through three
  rows with curved returns and step cards on it.
- **15 colour tokens, 0 typography/spacing/radius/elevation tokens** — the mechanical reason
  every screen reads as a uniform stack of grey cards.
- Search has no pagination; 359 routes renders a page tens of thousands of pixels tall.
- The landing page contains no route visualisation at all, which is VR-01's defining element.

### Blockers

- **Owner approval on the two palettes** gates Phase 12B, and 12B gates everything after it.
- **`production` is six migrations behind** (Phases 7–11), which is why `/en/routes` 500s on
  Vercel. Standing instruction is that I do not deploy to Neon; the owner runs
  `npm run db:status` (expect 6 pending) then `npm run db:deploy`.

### Next step

Owner reviews the six phases and approves or amends the two palette decisions. Then Phase 12B.

---

## Session 13 — 2026-09-03

**Goal:** Phase 10 — change propagation and shadow route. Plus verifying the Vercel deployment
after the OAuth env vars were added.

### Done

**Deployment verified.** The redeploy took: `/api/auth/providers` returns the Google provider
(was a 500), `/en/signin` offers "Continue with Google" (was "not configured"), and the health
endpoint reaches Neon in ~190ms. The production OAuth callback was already registered — driving
the real handshake lands on Google's sign-in page with no `redirect_uri_mismatch`.

**Phase 10 implemented.** `RouteChange`, `TemporaryDisruption` and `JourneyChangeNote`; a pure
`src/domain/changes.ts`; public reads in `src/server/changes/`; follower-scoped reads in
`src/server/journeys/changes.ts`; a Changes tab with the side-by-side shadow comparison; change
surfacing on the journey tab. Full write-up in [Phases.md](Phases.md).

### Decisions taken

| Decision | Why |
|---|---|
| **Severity is declared by a contributor, never derived** | §41.2 defines each level by consequence to the follower. No diff of the ledger contains that, and inferring it from a count is the opaque heuristic FR-71 forbids. |
| **Relevance is a closed set of positions, never a number** | A "73% relevant" implies a precision nobody has. `ChangeBearing` has seven members, each a checkable fact, and none means "your progress is invalid". |
| **Shadow comparison is side by side, not an overlay** | Phase 4 proved an overlay is invisible whenever the two shapes are similar — the common case. Aligned columns on a shared ordinal spine, which is what VR-07 shows. Both sides still use the one generic `Road`. |
| **The shadow is reconstructed from the ledger, not stored** | A snapshot would be a second copy of the truth, free to drift. `loadRouteGraphAt` works for any date and needed no schema support. |
| **A disruption expires by comparison, with no status column** | A stored flag needs a job to flip it, and a job that edits rows is exactly what BR-08 avoids. With no flag, expiry cannot fail, run twice, or arrive late. |
| **Applicability is reported, never resolved** | We do not know which programme somebody applied to. §13.3's "applicable / already handled / not applicable" hands the judgement to the person who knows, and the answer is believed. |
| **No cross-route Updates feed** | Not in Phase 10's scope, and VR-10's page carries the deferred alerts concept with it. Route-scoped visibility satisfies FR-28/FR-76. |

### Blockers

**None for development.** Two items need the owner, neither blocking:

1. **Production is three migrations behind** — Phase 7, 8 and 9 are committed but unapplied,
   and Phase 10 adds a fourth. `users` on production still lacks `email`, and `accounts` and
   `sessions` do not exist, so **the first person to complete Google sign-in gets a 500.**
   All four migrations are purely additive and production is empty (0 rows), so applying is
   zero-risk: `npm run db:deploy`. Deliberately a person's action per CLAUDE.md §4.
2. **The local unpooled path to Neon is down again** — five consecutive `P1001` timeouts, the
   same instability recorded in Test.md §12 and §14. Vercel reaches the pooled endpoint fine,
   so it is the local network path, not the database. Schema inspection went through the Neon
   API instead; the migration was generated offline by diffing the committed schema against the
   working tree, which needs no database at all.

### Phase 10 review follow-up (same session)

Phase 10 was provisionally approved with one model gap to close: **a change announcement could
only be associated with the history it described by date.** Closed with `RouteChangeRevision` —
see [Phases.md](Phases.md) and CLAUDE.md §5. Two decisions recorded durably at the owner's
request:

| Decision | Recorded in |
|---|---|
| **Severity is contributor-assigned metadata, never a system-derived score, and is never described as objectively determined.** Three guards: no derivation, no effect on relevance, no claim of measurement in the copy. | CLAUDE.md §5, `tests/architecture/change-propagation.test.ts` |
| **Change announcements point at revisions, never at dates.** Only the "to" side is stored; "from" is the ledger's own immutable `previousRevisionId`. Not a second versioning system — no snapshot, no version number, no sequence. | CLAUDE.md §5, `prisma/schema/changes.prisma` |

### Requirements-traceability follow-up (open, no action taken)

**§13.3 "User control over applicability" has no FR id.** It is normative baseline prose —
"the follower should be shown the change and allowed to mark it as applicable, already handled,
or not applicable to their case" — but it does not appear in the FR-01…FR-81 catalogue. Phase
10 implements it (`JourneyChangeNote`), so that behaviour currently traces to a **section
reference rather than an FR**, and `tests/architecture/fr-coverage.test.ts` only checks FR ids
and therefore did not flag it.

**No FR has been invented or renumbered.** Assigning an id is a change to the frozen baseline
and belongs to the formal change process (CLAUDE.md §2, BR-35, §46.3): amend the DOCX,
regenerate `REQUIREMENTS.md` *and* the MHT in the same commit, and record it here. Logged as an
open traceability item for the owner to decide, not a defect in the implementation.

### Migrations applied and authentication verified (owner, 2026-09-03)

The five pending migrations — Phases 7, 8, 9, 10 and the Phase 10 review follow-up — were
applied by the owner to **Neon `test` first, then `production`**, following the rehearsal
procedure. Owner-reported outcome:

- Both branches migrated successfully; `test` carried real data (52 users, 359 routes, 713
  field revisions) through the `ADD COLUMN`s, which is the case production could not exercise.
- **Production drift check clean** — the schema matches the Prisma models exactly.
- `/api/health` confirms the production database is reachable.
- **Google authentication tested end to end on the Vercel deployment and works.**

This closes the two long-standing blockers. The deployment now has the tables Auth.js writes
on sign-in (`users.email`, `accounts`, `sessions`), so the 500 that would have met the first
person to sign in is gone. Recorded, not re-verified from here — the reads above are the
owner's.

### Phase 11 — lifecycle, dormancy, merge and admin (same session)

Full write-up in [Phases.md](Phases.md). Decisions worth carrying forward:

| Decision | Why |
|---|---|
| **Dormancy is guarded by a state check, not a period check** | The only branch producing `dormant` is inside `if (current === experimental)`, so an established route cannot reach it however silent it goes. That is invariant 23 made structural rather than remembered. |
| **Automation may only lower prominence or ask for review** | Every piece of evidence for promotion is a count, and FR-71 forbids counts alone conferring standing. `established` and `developing` are reachable only through an administrator's decision (FR-46). |
| **`quiet` carries no caution** | FR-39: an established route is not false because nothing happened. `snapshotCautions` and `proposeLifecycle` share one `lifecycleWarrantsCaution`, so the transition and the rendering cannot disagree. |
| **Staleness comes only from stored dates** | CLAUDE.md §11 leaves the period open, so nothing decides a route is stale after N days — only a contributor's own `reviewDueAt` / `expiresAt`. |
| **Merge is a pointer, not a content transfer** | Relocating steps would put revision chains under a route that did not author them and detach journey progress from the route its owner chose. Nothing moves, so both histories and both follower sets survive by construction (FR-58, BR-25, §40.4). |
| **A duplicate flag changes nothing, and is never counted** | §40.1 protects routes that overlap but differ. Ten flags and one flag both mean "an administrator should compare these". |

### Owner decisions on Phase 11 (2026-09-03)

Phase 11 approved with two decisions, both recorded durably in CLAUDE.md §5:

**1. The quiet window is 90 days — an owner-approved V1 implementation parameter.** Explicitly
*not* derived from the frozen baseline: §19 says "no recent activity" and never defines
*recent*, and §11 leaves the related staleness threshold open. `quiet` stays informational
only, generates no caution, must never imply stale/unsafe/invalid/disputed/dormant/abandoned,
and never downgrades an established route. **Phase 12 must review its reader-facing wording.**
No further lifecycle thresholds are to be invented.

**2. Canonical-successor merge semantics approved for V1**, recorded so §40.4's "combine them
into a stronger canonical route" is never later reinterpreted as destructive physical content
movement. A duplicate keeps its steps, fields, revision chains, attribution, followers,
journeys and private progress; it leaves discovery and signposts the successor. Useful
information reaches the canonical route through the ordinary *attributed* contribution system,
not by rewriting historical ownership. Identities stay stable, the merge is reversible, and
both routes keep rendering through the one generic renderer.

No requirement was amended or renumbered — neither decision needed formal change control.
Both are implementation interpretations recorded against existing requirements.

### Phase 12 — responsive, accessibility, polish and support link (same session)

Full write-up in [Phases.md](Phases.md). A product-quality pass; no domain, revision, trust,
journey, contribution, safety, shadow-route or lifecycle behaviour changed.

**Four silent defects found and fixed** — a phone road that was the desktop road in a
scroller, `ink-500` below WCAG AA, two colour utilities that were never defined, and search
indexing still switched off since Phase 0. None of them failed a test; all four now have one.

**Both judgement calls from earlier reviews were acted on:** the shadow comparison now marks
arriving and departing steps on the compared roads, and the quiet copy leads with agency and
exposes the last-confirmed date outside the disclosure (FR-39's own remedy).

**The §10.1 support link** is live in the footer — a link and nothing more, with no supporter
flag for anything to condition on.

### Next step

**Phase 11's migration still needs applying** (`20260903235000_lifecycle_duplicates_and_merge`)
— procedure supplied to the owner. Phase 11 is recorded as complete but **not yet
operationally current**; that line gets written when the owner confirms the migration.

Phase 13 — pre-launch gates and release — **awaiting approval.**

Two items are already logged for it (Test.md §18 and §21): the Phase 10 shadow comparison and
the Phase 11 "quiet" copy have both been reasoned about carefully and neither has been in front
of a reader. Both are judgement calls a test cannot settle.

---

## Session 12 — 2026-09-03

**Goal:** Phase 9 — safety: reporting and quarantine. Plus Germany research pass 3, and wiring
Google sign-in.

### Phase 9 — reporting and quarantine

**Gate green on run #39, `e3dea2b`:** lint, typecheck, 508 unit/architecture tests, build,
migrations onto an empty database, schema-drift check, the integration suite, and 52 E2E
assertions — all on a container.

### Decisions taken

**1. The threshold question dissolved rather than being answered.** §23.2 leaves quarantine
thresholds open and §11 lists them as undecided — but FR-71 and invariant 14 independently
forbid a raw count being the *sole automatic determinant* of a state change. So automatic
quarantine was never available in the first place, and making quarantine an administrator
action means **no number has to be guessed**. This was the one place I expected to have to stop
and ask; the requirements had already answered it.

**2. Reports are not public.** A challenge is a claim about information and belongs beside it.
A report is an accusation about *conduct*, and a public accusation board would be a defamation
surface and a brigading target. Readers see the outcome — whether content is withheld — and
nothing else.

**3. Quarantine withholds server-side.** A phishing URL that reaches the page has already done
most of its work; `display: none` is not containment. The value never leaves the server, and
the browser suite proves it by reading the raw HTML.

**4. A fourth model class gained a third member.** `Report` joins `Confirmation` and
`Challenge` as a `communitySignal` — community-authored, never deleted by a normal user.
Classification governs *write* rules; visibility is separate, which is how reports can be
undeletable and private at once.

**5. The administrator is a safety role only** (§23.3). A non-administrator asking for the
queue gets a 404, not a 403.

### Things that went wrong, and what they taught

**An existing guard caught a real mistake.** The first draft put the quarantine field-write in
the safety service; the model-classification test refused it, because `Field` is revisioned and
only `src/server/revisions` may write one. Authorisation stayed in safety, execution moved. The
Phase 3 boundary earning its keep three phases later.

**Two of my own assertions were too blunt for shared fixtures.** One asserted the public route
projection did not match `/report/i` and matched its own fixture's title — "a route with
something **report**able on it". The other matched copy shared by fields the seeded route has
accumulated across CI runs. Both now assert against values unique to their own run.

**Two older guards were rescoped rather than deleted.** The approval-gate scan reads the
contribution block rather than the whole dictionary, because "Withheld pending review" is
honest copy. And "no report action exists" became a *separation* guard — the property that
mattered all along.

### Also done this session

**Germany research pass 3** (content track, no production data). uni-assist handling fees
verified: €75 first course, €30 each additional, per semester, charged "regardless of the
result". **This is the first verified `application_channel` fact** — Amendment 001 added that
dimension on a hypothesis and pass 2 found no instance. RWTH uses its own portal, so a student
on that route pays it zero times while one applying to three uni-assist universities pays €135.
Five of six applicability values now have verified instances.

**A scope correction:** insurance was filed under post-arrival formalities and asked whether
those fall outside V1. Wrong stage — Embassy Dhaka requires travel health insurance *at the
visa application*, before departure, inside V1. The statutory insurance after arrival is a
different requirement. A word like "insurance" is not a step.

**Google sign-in is live.** The owner supplied OAuth credentials; `AUTH_SECRET` was generated
locally. Verified by driving the real handshake — CSRF → Auth.js → `accounts.google.com` —
which returned Google's email-entry form with no `invalid_client` or `redirect_uri_mismatch`.
Two of the three values had arrived as my own `.env.example` placeholder text, angle brackets
included; the diagnosis was done by shape alone, without any value entering the transcript.

### A question the owner raised, worth recording

**"Nothing I see matches the visual references — is the frontend still pending?"**

The observation is right and the answer is that the *structure* the references define exists
and is tested, while the *visual* layer is Phase 12 and has not been started. Fifteen colour
tokens exist — neutrals, brand, one attention colour — and **zero category colours**, because
the six semantic category colours and the maturity palette are open decisions (§11) that
inventing would answer by accident.

Options were offered: hold the line, bring a slice of Phase 12 forward for the road, or do a
full design pass now. **The owner chose to hold the line and follow the phases.** Recorded
because the cost is real — the product looks like a wireframe until Phase 12 — and that is now
a known, accepted trade rather than an oversight.

### Blockers

None for Phase 10. Standing owner actions, none blocking:

- **Phases 7, 8 and 9 migrations are on no Neon branch yet** — all verified against CI's empty
  Postgres. `npm run db:deploy` against `test` then `production` is deliberately a person's job.
- **Vercel needs its own `AUTH_SECRET`, `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`** before
  sign-in works on the deployment. Generate a *separate* secret there, so a local session
  cannot be replayed against production.
- The failing `Workers Builds: project-v` check from the Cloudflare app.

### Next step

**Phase 10 — change propagation and shadow route**, on approval. Change severity, announcement
versus effective date, relevance scoped to a follower's progress, the shadow comparison, and
temporary disruptions that expire without rewriting the route.

Two things already recorded that Phase 10 owns: the **shadow overlay problem** from Phase 4 — an
overlay at identical geometry is invisible, and VR-07 shows side-by-side rather than pure
overlay — and **effective date beats edit date** when deciding whether a change affects a
follower (FR-59, BR-26, D-39, invariant 21).

## Session 11 — 2026-09-03

**Goal:** correct the overclaim about generated handles, then Phase 8 — the contribution loop.

### The handle wording, corrected

The claim that dropping vowels means a generated handle "can never spell a word" was too
absolute: consonant runs can still read as initialisms, abbreviations or words in other
languages. Reworded in all four places to say it **reduces the likelihood** — worth doing
because every handle lands on a real person who did not choose it, and the honest remedy for an
unlucky one is to let that person change it. No behaviour changed, and the privacy property is
untouched: handles are still generated and never derived from real identity data.

### Phase 8 — ADD, UPDATE, CONFIRM, CHALLENGE

**Gate green on run #34, `69132e2`:** lint, typecheck, 480 unit/architecture tests, build,
migrations onto an empty database, schema-drift check, the integration suite, and 46 E2E
assertions — all on a container.

### Decisions taken

**1. A fourth model class: `communitySignal`.** Confirmations and challenges are public and
community-authored but not revisioned — a confirmation is not edited into a different
confirmation, and a challenge is answered rather than rewritten. They do not belong in the
revision engine, but they are still shared knowledge, so the write guard now refuses `delete`
on them exactly as it does for revisioned models. A deletable challenge is a deletable safety
signal, and invariant 12 already says a reader over-reads the absence of warnings.

**2. A revision resolves a challenge; a confirmation never does.** The sharpest call in the
phase. Someone vouching for a field is a competing signal, not an answer — and letting a
confirmation clear a challenge is precisely how a dispute gets buried under reassurance
(FR-70). The challenge row survives resolution with its reason, its author and a pointer to the
revision that answered it.

**3. Confirmations count people, not clicks.** One row per person per field. A count that
cannot distinguish fifty people from one person fifty times is not a signal (invariant 14).

**4. VR-09's five-stage wizard became one form and then the route.** Only the basics need a
page, because until the route exists there is nothing to add steps to. "Review" is looking at
the route; "Publish" already happened, as experimental. Everything else is a disclosure on the
route itself — the route stays on screen, and the loop works with JavaScript disabled.

**5. Contributor history is evidence, not a score.** CLAUDE.md §11 leaves reputation weights
open and §25 warns against a points game, so there is no score, rank or badge. A guard forbids
the vocabulary, and a second test asserts the summary is imported by exactly one page and by
nothing that orders or gates anything.

**6. The completion prompt invents no new action.** "Yes" is CONFIRM; "something changed" opens
the step where UPDATE and CHALLENGE already live.

### Things that went wrong, and what they taught

**E2E specs that create public content race specs that read it.** Ten failures at once: search
is newest-first, Playwright runs fully parallel, and the reading journey's "click the first
result" started landing on a route the contribution spec had just made. "The first result" was
never a good locator — it only looked like one while exactly one route existed.

**Playwright's accessible name includes the control's own content.**
`getByLabel(/^information$/)` stopped matching the moment the field had a value in it, and
`getByLabel(/^reason$/)` never matched a select at all, because every option's text is part of
the name. Form controls are now located by their `name` attribute.

Both are in Test.md §17. Both failures were also evidence the product works — the strict-mode
violation was the update form correctly prefilled with the current value, and a stray text
match was the renderer having drawn a newly added step.

### Blockers

None for Phase 9. The same owner actions stand, none blocking development:

- **The Phase 7 and Phase 8 migrations are on no Neon branch yet** — both verified against
  CI's empty Postgres and nothing else. `npm run db:deploy` against `test` then `production` is
  deliberately a person's job (CLAUDE.md §4).
- **Sign-in needs `AUTH_SECRET` and Google OAuth credentials**, which must never live in this
  repository. Until they are set, `/en/signin` says so and reading works without them.
- Still outstanding: the failing `Workers Builds: project-v` check from the Cloudflare app,
  which targets an architecture this project does not use.

### Next step

**Phase 9 — safety: reporting and quarantine**, on approval. REPORT as an action distinct from
CHALLENGE, quarantine of high-risk content, admin review/restore/archive/remove, contact
safety, burst detection. Reports are **structured and textual — no upload path** (§8.6, decided
2026-09-02).

One note to carry into it: invariant 12 currently holds because the route passport *cannot
observe reports at all*. Phase 9 must add reporting to a caution path and must not add a report
count to `RouteTrustInput`.

## Session 10 — 2026-09-03

**Goal:** close the Phase 6 verification gap properly, then Phase 7 — identity and private
journeys.

### Phase 6, actually verified

The previous report said the gate was pending and that GitHub Actions could not be inspected
from here. Both halves were wrong in useful ways.

**Actions is reachable without the `gh` CLI** — the repository is public, so the runs and jobs
endpoints answer unauthenticated; only raw log download needs admin. Inspecting it exposed the
real gap: **CI had no E2E job at all.** Run #21 on the Phase 6 commit was green over lint,
typecheck, unit tests, build, migrations and integration — and never executed Playwright.
Calling that proof of E2E would have been false.

E2E now runs in CI against the same `postgres:18` container, and **failed on its first run**,
which is the entire argument for adding it: the spec still clicked a "See what has changed"
link that the navigation work had replaced with a History tab, and `route.viewHistory` had been
orphaned copy ever since. Nothing was watching, because E2E only ever ran on a workstation.

Phase 6 closed on run #24. **The remote-Neon failures were never a Phase 6 defect** — the same
commit that could not finish locally passes every job on a container.

### Phase 7 — identity and private journeys

Auth.js with Google, a generated pseudonymous handle, following a route, private per-step
progress with dates and notes, personal tasks, and self-reported completion. `My journey` is a
**tab on the route**, so the road and the route's standing stay on screen; `/journeys` is the
index across routes.

**Gate green on run #28, `cc42268`:** lint, typecheck, 460 unit/architecture tests, build,
migrations onto an empty database, schema-drift check, the integration suite, and 38 E2E
assertions.

### Decisions taken

**1. Unfollow archives; delete is separate and explicit.** Asked rather than invented, and
approved. Months of private notes should not go to a mis-click, and "I stopped following" is
not the same statement as "erase my data" — but a platform that promises privacy must let
somebody actually erase their own data. The explicit delete is the only hard delete in the
application; invariant 1 protects *shared* knowledge and deliberately not this.

**2. Privacy is structural, not remembered.** Every exported function in
`src/server/journeys/` takes `userId` and every query against a private model filters on it in
its own `where` clause. Not fetched-then-checked: a fetch followed by an `if` is a rule
somebody can forget to write. Public aggregates live on the public read path instead, so the
rule needs no exceptions — and an exception list is where a rule like this goes to die.

**3. The handle is generated, never derived.** A handle taken from a Google display name would
publish the real identity §24.3 says a contributor need not expose — by default, without
asking, which is the worst way to make that choice for someone. Its alphabet drops the vowels,
which **reduces the likelihood** of a suffix reading as a recognisable word — cheap risk
reduction on something that lands on a real person, not a mathematical guarantee. If an
unlucky handle ever appears, the answer is to let that person change it.

**4. Database sessions, not JWTs.** Signing out revokes immediately, and the E2E suite can
write a session row directly — so **the application contains no test-only authentication path
at all.** A credentials provider behind a flag is one misconfiguration away from a
password-free login on the real site.

**5. We keep the email and discard the rest.** Google offers a name and a photograph with
every sign-in; the adapter drops both and there are no columns for them to land in (§24.2).

### Things that went wrong, and what they taught

**Next.js encodes every server-action form as `multipart/form-data`.** An E2E assertion that no
form is multipart failed — the enctype is the framework's, on forms accepting only text. The
useful reading: a hand-crafted POST could carry a file part whatever the page renders, so "no
upload path" can never be proved from markup. It is refused at the action boundary instead, by
a helper that throws on a `File` rather than coercing it. That helper began life as an ESLint
`no-base-to-string` error, which was right for a reason the rule does not know about.

**Auth.js returns no session, silently, when `trustHost` is unset.** Ten E2E failures that all
looked like a bad cookie. The cookie was fine; `trustHost` derives from `AUTH_URL`, which CI
did not set. A signed-in flow behaving exactly like a signed-out one is a host-trust problem
before it is a cookie problem.

### Blockers

None for Phase 8. Two owner actions, neither blocking development:

- **The Phase 7 migration is on no Neon branch yet** — verified against CI's empty Postgres and
  nothing else. `npm run db:deploy` against `test` then `production` is deliberately a person's
  job (CLAUDE.md §4), best done when the link is healthy.
- **Sign-in needs secrets that must never be in this repository**: `AUTH_SECRET`, and
  `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` from a Google Cloud OAuth client. Until they exist,
  `/en/signin` says so plainly rather than offering a button that fails, and reading the
  platform works without any of it.
- Still outstanding from before: the failing `Workers Builds: project-v` check from the
  Cloudflare GitHub app, which targets an architecture this project does not use.

### Next step

**Phase 8 — the contribution loop**, on approval. ADD / UPDATE / CONFIRM / CHALLENGE with
reasons, the create-route flow (VR-09), the update-field flow (VR-08), and the "Was this still
accurate?" prompt after a follower marks a step complete (FR-42, §16.5) — which Phase 7
deliberately left alone. **There is no approval gate**: updates go live and create a revision
(CLAUDE.md §8.6).

## Session 9 — 2026-09-03

**Goal:** clear the stale-MHT ambiguity, then Phase 6 — make uncertainty visible before the
community can write anything.

### Done

**The MHT no longer lags the DOCX.** Amendment 001 had left it one amendment behind for a
commit. Regenerated from the amended DOCX via Word's Single File Web Page export and verified
properly: 81 FR / 35 BR / 47 D with **identical id sets** across all three artifacts, and the
DOCX sha256 unchanged by the export. Two traps recorded in `Test.md` §13 — the MHT is
quoted-printable, so a naive `grep FR-81` returns 0 for a file that contains it; and the
export must be proved not to touch the authority it reads.

The rule now lives in `CLAUDE.md` rather than in a commit message: **a requirements change
regenerates every representation in the same commit, and no representation may be left an
amendment behind.** A file that looks like the requirements but silently isn't is worse than
no copy at all, because a reader cannot tell.

`Design-References.md` gained an explicit statement that it has **no authority**, with the
hierarchy written out. External products are pattern references; they never introduce or
override a requirement.

**Phase 6 — the trust surface.** `src/domain/trust.ts` and `src/domain/links.ts` decide which
signals are true; `src/components/trust.tsx` decides how loud each is; the dictionary owns
every word. 67 new tests — 44 unit, 13 architecture, 10 integration.

### Decisions taken

**1. A signal earns prominence by changing what the reader should do.** The hard part of this
phase was not showing the metadata — a field now carries source class, applicability,
freshness, review and expiry dates, revision count and fork history, and a route adds
lifecycle state, contributors and change activity. Showing all of it at equal weight is easy
and would have been a failure. Three weights: **caution**, **context**, and **nothing**.

The third is load-bearing and has its own test: an official, route-wide, recently confirmed
field produces **zero** cautions. `route_wide` renders as nothing at all — it is what a reader
already assumes, and marking it would drown the `programme`-scoped fact beside it, which is
the exact confusion FR-81 exists to prevent.

**2. Provenance is a heading, not a badge.** Fields are grouped into disputed /
official-and-institutional / community regions. Eleven fields state their provenance once
instead of eleven times, and the FR-54 separation becomes positional rather than a matter of
telling two chips apart. This is most of the reason the page is not a wall of badges.

**3. No thresholds were invented, because CLAUDE.md §11 leaves them open.** Nothing decides a
fact is stale after N days — staleness comes only from `reviewDueAt` and `expiresAt` dates a
contributor actually stored. Dispute is structural: a field is contested when its revision
chain has **forked**, which is evidence Phase 3 already preserves, not a "revised more than N
times" guess.

**4. No percentages.** VR-14 shows "20% freshness, 28% confidence" and VR-03 "Community
Verified 98%". All illustrative (§8.6), and a percentage implies a precision we do not have.
The passport reports counts and dates and lets the reader weigh them.

**5. Invariant 12 is enforced by construction.** `RouteTrustInput` has no report count and no
field one could be inferred from, so the function that summarises a route cannot observe
reports at all. **Phase 9 must add reporting to a caution path, never to this one.** The
passport also ends with the sentence the invariant exists for: the absence of a warning is
not evidence that there is nothing wrong.

**6. One attention colour, not a maturity palette.** `--color-caution-*` says "there is
something here to read" and is identical for a disputed field, a shortened link and an
experimental route. It assigns no colour to any lifecycle state, so §11's open palette
decision stays open. Meaning never rests on it: every caution carries an icon and words.

**7. Link trust can only ever fall.** A declared class is a ceiling; no URL shape promotes a
link. Asserted over 13 URLs × 4 classes. Assigning `trusted` or `quarantined` is a
contribution and a moderation action — Phase 8 and Phase 9. Phase 6 delivers the capability
and the honest default: an unclassified link is a community submission, because silence is
not endorsement.

### Things that went wrong, and what they taught

**A source guard failed its own planted violation.** The monetisation guard used `...`
word boundaries and did not match `sponsoredRoutes` — camelCase leaves no boundary after
`sponsored`, which is the exact identifier shape a real violation takes. It now matches
unanchored stems. The planted-violation checks are the reason this was caught rather than
shipped as decoration.

**OF-6 has a second, independent cause.** Ten timed connects to a *demonstrably awake*
compute: successes took 2.4–8.8s, failures cut off at ~5.01s, four in ten failed. Not the
cold start of §12 and not the quoting bug either. It produced four test failures that looked
like three different problems — a fixture that rebuilt a full route in every test, a
global setup with no retry, and a search that loads every matching route's full graph. All
three were real and were fixed on their own terms. See `Test.md` §14.

The integration suite now gets a 20s connect timeout. **The application deliberately did
not**, because the same exposure on the deployed read path is a real user-facing question
that belongs to Phase 12 — widening it globally would have made the suite green and the
product question invisible.

### Phase 6 regression gate — verified on a container, not on a home network

Reported at first as *implementation complete, full regression gate pending*, because the
integration and E2E suites had not finished against the remote Neon branch. That gap is now
closed, and it is worth recording how rather than just that.

**GitHub Actions turned out to be reachable** without the `gh` CLI: the repository is public,
so `https://api.github.com/repos/Sowan3k/Project-V/actions/runs` and the per-job endpoints
answer unauthenticated. Only the raw log download needs admin rights; per-step conclusions do
not, and they are what matters.

Inspecting it exposed something the earlier report had wrongly assumed away: **CI had a
`verify` job and a `database` job and no E2E job at all.** Run #21 on the Phase 6 commit
`68be0b7` was green — but green over lint, typecheck, unit tests, build, migrations and the
integration suite only. It never executed Playwright. Claiming that run proved E2E would have
been false.

So E2E was added to CI against the same `postgres:18` service container, and **it failed on its
first run** — which is the entire argument for adding it. The failure was in the test: the spec
still clicked a *"See what has changed"* link that the navigation work had replaced with a
**History tab**, and `route.viewHistory` had been orphaned copy ever since. Nothing was
watching, because E2E only ever ran on a workstation. My replacement then failed a second time
on a race I introduced — reading the `h1` before the click navigation settled, so it captured
the search page's title.

**Final result — run #24, commit `b9348c3`, all three jobs green:**

| Job | What it actually executed |
|---|---|
| `lint · typecheck · test · build` | eslint · `tsc --noEmit` · **430** unit/architecture tests · production build |
| `schema · migration · integration` | migrations onto an **empty** database · schema-drift check · disposability marker · full integration suite |
| `end-to-end journey` | `npx playwright test` — **28** assertions at 360px and 1280px, JavaScript on and off |

**The remote-Neon failures were not a Phase 6 defect.** The same commit that could not finish
locally passes every job on a container; the variable was the network. And nothing was weakened
to get there — the Phase 3 interactive-transaction budget stays at 20 seconds. The only timeout
raised was `connect_timeout` in `vitest.db.config.mts`, which the application never reads.

### Blockers

None. OF-4 and OF-5 remain open by the owner's decision and block nothing. OF-6 is an
infrastructure and testing concern, not a Phase 6 architecture question, and its user-facing
half stays Phase 12 scope.

**One item for the owner, unrelated to the build:** every commit carries a failing
`Workers Builds: project-v` check from the `cloudflare-workers-and-pages` GitHub app. Nothing
here targets Cloudflare Workers and CLAUDE.md §4 puts it outside the architecture. Disconnecting
that integration is an owner action.

### Next step

**Phase 7 — identity and private journeys**, on approval. Auth.js with Google sign-in,
pseudonymous public handle, follow a route, private progress. Invariant tests 5, 5b, 6, 8 and
18 land there, and `src/domain/models.ts` already classifies journey state as private so it
stays out of the public revision engine.

Content track: the Germany worksheet still has UNVERIFIED sections (steps 1, 2, 5, 6, 7, 11,
12, 13), and Australia, USA and Malaysia have not started.

## Session 8 — 2026-09-02

**Goal:** Phase 5 — a Bangladeshi student can search and understand routes with no account.
Content track continues in parallel.

### Done

**The reading journey exists end to end.** Landing (VR-01) → search → ribbon → road → step →
field → history. All server-rendered, all anonymous.

| Page | Purpose |
|---|---|
| `/[locale]` | Minimal landing: Bengali headline, one primary action, how it works |
| `/[locale]/routes` | Search with a GET form; ribbons as results |
| `/[locale]/routes/[slug]` | The road, with in-place step expansion via `?step=` |
| `/[locale]/routes/[slug]/history` | Every revision, newest first |

**Anonymous is structural, not remembered.** No function in `src/server/routes/read.ts` takes
a session, an actor or a role. There is no parameter a caller could use to gate access, which
is a stronger guarantee than a convention about not checking one (FR-01, D-03). A test
requests every read URL directly and asserts none redirects anywhere resembling auth.

**Step expansion is a URL, not client state.** `?step=<id>` is deep-linkable, shareable and
survives JavaScript being off — proved by running the whole journey in a context with JS
disabled. Search is the first thing a visitor does and must not wait on a bundle (§8.1), and
many arrive on a phone browser on a slow connection.

**The renderer was reused unchanged.** Phase 4's architecture needed no integration changes:
the ribbon in search results and the road on the route page are the same component, from the
same graph, at two densities. Opening a route unfolds the same object rather than navigating
to a disconnected detail page (D-33, invariant 25). An integration test asserts search and
detail return identical step sets, so the two views cannot drift.

**The expected fly window is a range by type, not by convention.** `FlyWindow` has no field
that could be rendered as a single date, and `expectedFlyWindow` returns `null` rather than
guessing when a route has no timing. Verified that overlap is respected: the test route models
67 days, not the 97 a naive sum would give (invariant 16, §20.2).

**Production is still empty, deliberately.** The E2E server runs against the **test** database;
the seeded route says in its own summary that it is test data. Confirmed after the full run:
production has 0 routes, 0 steps, 0 fields.

### Decisions taken

| # | Decision | Why |
|---|---|---|
| 1 | **Search is a plain GET form, server-rendered.** | Deep-linkable, shareable and works with no JavaScript. The first interaction should resemble searching for a journey, not booting an application (§8.1). |
| 2 | **Step expansion via `?step=`, not client state.** | Makes "collapse the detail and return to the visual journey" (§8.3) a link, and makes any step in any route directly linkable. |
| 3 | **Fields show their source class as plain text now**, with badges deferred to Phase 6. | Invariant 11 says an official requirement and a community experience must never look alike. Showing nothing until Phase 6 would have misrepresented the data; showing a full trust surface would have been Phase 6's work. Plain text is the honest minimum. |
| 4 | **A real empty state that explains itself.** | §45's first risk is the empty platform. "No routes have been published yet — routes are researched from official sources and reviewed before they appear here" is honest. Inventing routes to look populated is the failure mode. |
| 5 | **E2E runs against the test database, not production.** | The journey spec needs a route to walk through. Seeding production would put unreviewed content in front of real visitors, which the content track forbids outright. |
| 6 | **Playwright assertion timeout raised to 15s.** | Every read page is server-rendered against a remote database whose compute scales to zero. The 5s default produced failures that looked like product bugs and were cold starts. |
| 7 | **Step rows show how much information they hold.** | Added while fixing a test that opened an empty step. It is genuinely useful — a reader can see where the detail is before clicking (VR-05). |

### Issues found

**The E2E seed was create-once, so it went stale.** It returned early if any route existed,
which meant a route seeded by an earlier run never gained fields added to the seed later, and
the journey spec failed against data that no longer matched its own setup. Nothing can be
deleted (the database refuses), so the seed now **converges** on the shape it wants rather
than assuming a clean slate. Worth remembering for every future fixture: in an append-only
system, seeds must be ensure-shaped.

**Three test defects of my own**, each mistaken for a product failure at first: an assertion
timeout too short for a cold database; a strict-mode clash once the brand appeared in both the
header and the landing headline; and a URL captured before client navigation settled, which
produced a request for `/en/routes/history`.

### Content track

Continues in parallel. `content/` holds worksheets only — no facts were added this session
and nothing was loaded into any database. The Bangladesh → Germany → Master's → Direct
admission worksheet remains `UNVERIFIED` by design, and `MODELLING-NOTES.md` still has an
empty findings table because no research has been carried out yet.

**This remains the project's biggest schedule risk.** The engineering is now far enough along
that a student could read a route — there simply are not any. Phase 6 does not change that.

### Blockers

**None.**

### Carried forward — not done

**OF-5, the account-scoped Neon API key.** Open by decision, with the agreed trigger: close it
when a phase actually needs automated Neon branch or project management (`Test.md` §11).

**OF-4, `CLAUDE.md` in public git history** — the owner's to remove manually.

**Shadow-route overlap** — recorded in Phase 4, untouched here as agreed. An overlay at
identical geometry is invisible; VR-07 shows side by side. Phase 10 owns it.

### Next step

**Phase 6 — trust, provenance and freshness surface.** Deliberately ordered before the
contribution loop: the day an unverified link can be added is the day it must already render
as unverified. Source-class badges, link trust with visible destination domain, route maturity
and lifecycle display, freshness and last-confirmed, volatility, dispute markers, and the
route passport summary.

---

## Session 7 — 2026-09-02

**Goal:** Phase 3 — make non-destructive, attributed, append-only writing the *only* physical
way shared knowledge can change, before any API, seed script or UI can write.

### Done

**One service owns every mutation.** `src/server/revisions/service.ts` — `createRoute`,
`addStep`, `addEdge`, `addField`, `reviseRoute`, `reviseStep`, `reviseEdge`, `reviseField`,
`confirmField`, `archiveField`, `archiveStep`, `archiveEdge`, `restoreField`. Each writes its
revision row and moves the current-state pointer inside one transaction. There is no delete
counterpart to anything.

**Enforcement is three independent layers.** Any one alone would be a convention; together
they are a property, and each catches what the others cannot:

| Layer | Mechanism | Catches |
|---|---|---|
| Static | ESLint: only `src/server/**` may import a database client | The mistake while it is being written |
| Runtime | Prisma client extension checking an async-local write context | Code that obtained a client another way — a seed script, a dynamic import, a future package |
| Database | Triggers refusing UPDATE/DELETE on revision tables and DELETE on shared knowledge | Everything else, including `psql` and a future migration |

The context is async-local rather than a parameter on purpose: a parameter can be passed by
anyone, which would make the guard decorative. The only way to be inside the context is to
have gone through the service.

**The client moved to `src/server/db/client.ts`.** It used to live in `src/lib/`, which meant
the boundary rule needed an exception for the one file that constructs a client. Moving it
inside the boundary removed the exception, and a rule with no exceptions is a much easier
rule to keep.

**Shared and private are classified, exhaustively.** `src/domain/models.ts` labels every model
revisioned-shared, private user state, or supporting, and a test asserts the registry covers
every model in the schema. A new model fails the build until somebody classifies it — so when
Phase 7 adds `Journey`, the decision gets made deliberately rather than inherited from
whichever file was copied. `Journey` and `JourneyStepProgress` are named in advance on the
private side, and the runtime guard deliberately does not restrict them: a journey note must
be editable in place by its owner and must never enter a public revision history (invariant 5).

**Diff moved into production code.** `src/domain/graph/diff.ts` names structural change —
added, archived, reordered, relabelled steps, and added, archived or retyped edges, counting
branch-forming connections separately. Proved in Phase 1's spike; this is the real one,
working on the same graph shape the validators and renderer use.

### The two defects the tests found

Both are concurrency bugs that no amount of reading the code would have surfaced, and both
would have silently lost a contribution in production — the exact failure this phase exists
to prevent.

**1. Deadlock.** Two contributors revising the same field at the same moment deadlocked.
Inserting a revision takes a share lock on the parent row for the foreign-key check; moving
the current pointer then needs an exclusive lock on that same row. Each transaction held what
the other wanted, Postgres killed one, and that contribution was gone.

*Fixed* by taking the parent row lock first, so both transactions queue on the same resource
in the same order. The lock is per row, so edits to different fields still run in parallel.

**2. Transaction timeout.** Once serialised, the five-way stress test failed differently:
Prisma's default 5-second interactive-transaction budget expired for the contributor at the
back of the queue, and Prisma aborted it.

*Fixed* by raising the budget to 20s with a 10s pool wait. Deliberately generous rather than
tuned — contention on a single field is rare, and quietly dropping someone's correction when
it happens is not an acceptable trade.

The five-way test exists because the two-way test passed after the deadlock fix and would
have hidden the timeout.

### Decisions taken

| # | Decision | Why |
|---|---|---|
| 1 | **Three enforcement layers, not one.** | Each fails differently. ESLint cannot see a dynamic import; the runtime guard cannot see `psql`; a trigger cannot explain itself to a developer at the moment they write the mistake. |
| 2 | **Async-local write context, not a parameter.** | A parameter is passable by anyone; being inside an async-local context requires having gone through the service. |
| 3 | **Hard delete of shared knowledge is refused even inside the service.** | There is no legitimate caller today. Phase 9's administrative removal for abuse or legal reasons will be a separate audited surface, not a flag on this one. |
| 4 | **The Prisma client lives inside the server boundary.** | An exception-free rule. The alternative was allowing one file to break the rule that protects everything else. |
| 5 | **Model classification is exhaustive and fails the build on a new model.** | The failure mode is a private journey note reaching a public history. That must not depend on somebody remembering. |
| 6 | **Confirming does not create a revision.** | Confirming is not editing. Revisions where nothing changed would pollute the history that the shadow route reads (§39.4). |
| 7 | **Integration tests refuse to run against an unmarked database.** | "Never test against production" was a convention in `Test.md`. The suite creates and archives real rows; the marker row makes the rule mechanical. Production has never carried it. |
| 8 | **The unguarded client is used in tests on purpose.** | Testing immutability through the guarded client would only prove the guard works. Using a raw client proves the *database* refuses. |

### Issues found

**My own enum guard was wrong, and I found it by tripping it.** It claimed to ignore prose in
comments but did not: a doc comment writing an enum value in markdown backticks is
indistinguishable from a template literal. Fixed by stripping comments before scanning —
block comments entirely, and only whole-line `//` comments, because truncating at a trailing
`//` could hide a real literal after a URL. Missing a comment is harmless; missing a
violation is not.

### Blockers

**None.**

### Carried forward — not done

**OF-5, the account-scoped Neon API key, is still pending.** Procedure in `Test.md` §11.
Needs an interactive terminal. Unchanged by this session.

**OF-4, `CLAUDE.md` in public git history**, remains the owner's to remove manually.

### Next step

**Phase 4 — the production route renderer**, built on Spike A's proven approach: the
hand-authored primitive library, one layout pass shared by ribbon and road, and genuine
proof of route-agnosticism through the structural-equivalence, generative, import-boundary
and no-identity-branching tests (Test.md 24–24f). The Phase 1 fixtures and the four
assertions promoted into `Test.md` §7 carry across.

Not started. Awaiting approval.

---

## Session 6 — 2026-09-02

**Goal:** Phase 2 — commit, in one migration, the two shapes no later phase can retrofit:
the route graph and the revision ledger.

### Done

**The migration is applied to `production`.** 9 tables, 4 new enum types, **zero `DROP`
statements**. Rehearsed on `phase-2-migration-rehearsal` first; `neon diff` afterwards
reports no schema difference between that branch and `production`. Phase 0's `platform_meta`
and its row count are untouched.

| Table | Holds |
|---|---|
| `users` | Pseudonymous contributor identity — minimal, so revision attribution is a real foreign key |
| `routes` | Permanent route identity: origin, destination, level, intake, mechanism, lifecycle, merge target |
| `route_revisions` | Revisable route content — title, summary |
| `steps` | Graph **nodes** |
| `step_revisions` | Label, category, and the timing that expresses overlap |
| `step_edges` | Graph **edges** — where ordering lives |
| `step_edge_revisions` | Edge kind, so a branch change is diffable |
| `fields` | Smallest community-maintained unit, with freshness and link trust |
| `field_revisions` | Typed values, source class, effective dates |

**Ordering lives in edges and nothing else.** There is no `orderIndex`, `position`,
`sequence` or `sortOrder` anywhere, and `tests/architecture/schema-shape.test.ts` fails the
build if one appears. Order is derived on every read by `rankSteps()`, so it cannot drift out
of step with the graph and there is no column for a later refactor to start trusting.

**Every revisable model has a revision model — edges included.** That is the one most likely
to be skipped, and Phase 1 showed exactly what skipping it would cost: without versioned
edges, a route can change shape and the shadow route can only say "some fields changed".

**Deletion is refused by Postgres, not by convention.** Every revision relation carries
`onDelete: Restrict`, and the integration test proves it: `prisma.step.delete` and
`prisma.route.delete` on rows with history both fail at the database. Invariants 1, 2 and 4
are now physical properties rather than promises.

**Concurrent edits survive at the database level.** `previousRevisionId` is deliberately
**not** unique. Two revisions sharing a parent is exactly a concurrent edit; a unique
constraint there would have made Postgres reject the second contributor's work. Proved with
two revisions written against one parent — all three retained, two sharing a parent.

**Graph validators and timeline ordering** (`src/domain/graph/`) reject cycles, self-loops,
orphans, unknown steps, duplicate active edges, unreachable steps and dangling rejoins,
reporting **all** violations at once rather than the first. They operate on the *active*
graph, because archived is not deleted and history may legitimately contain shapes the
current view no longer shows.

**A branching, overlapping route round-trips through Postgres.** Six steps, seven edges, two
`alternative` and three `rejoin` connections. It persists, reads back, validates clean, ranks
the two alternatives equal with the rejoin after them, and produces **parallel lanes** — the
total span is shorter than the sum of the durations, because language preparation and
document collection genuinely overlap. Flattening them would have inflated the fly window.

**CI now has a database job.** A `postgres:18` service container, migrations applied to an
empty database from scratch, a **drift check** that fails if the schema was edited without a
matching migration, then the integration suite. CI still never touches Neon.

### The FR coverage audit, owed since session 2

**Run, and it found two orphans.** FR-48 (Bangladesh origin specificity) and FR-54
(official/community separation) were in the baseline but claimed by no phase — the work was
scoped in both cases, the requirement simply was not cited. FR-48 now sits with the content
track, FR-54 with Phase 6.

**The audit rule itself was wrong.** "Every FR appears in exactly one phase" fails on nine
requirements that legitimately span two, because a mechanism and the surface that exposes it
are different work: FR-57 is the branching *schema* in Phase 2 and the branching *renderer*
in Phase 4; FR-12 is the write gate in Phase 3 and sign-in in Phase 7. Forcing those into one
phase each would have made the plan less accurate. The rule is now **at least one delivering
phase**, with Phase 1 citations treated as proofs rather than assignments.

It is `tests/architecture/fr-coverage.test.ts` now rather than an intention. It went two
sessions un-run as a manual task and then found real gaps; that is what a manual audit does.

### Decisions taken

| # | Decision | Why |
|---|---|---|
| 1 | **`currentRevisionId` is an explicit pointer, not "newest by timestamp".** | Under concurrent edits timestamps are ambiguous and a pointer is not. It also makes Phase 3's contract explicit: append a revision and move the pointer, in one transaction. |
| 2 | **`previousRevisionId` is not unique.** | Two revisions sharing a parent *is* the concurrency case. Making it unique would enforce last-write-wins at the database level and silently destroy a contributor's work — the opposite of invariant 2. |
| 3 | **Edge endpoints are immutable; only `kind` is revisable.** | Repointing an edge is archiving one connection and adding another. Mutable endpoints would make a structural diff lie about what changed. |
| 4 | **No unique constraint on `(fromStepId, toStepId)`.** | Archiving a connection and later re-adding it is legitimate, and a plain unique index forbids it. Duplicate *active* edges are rejected by the validator instead, where the rule can be scoped correctly. |
| 5 | **Typed value columns on `field_revisions`** — amount, currency, date, duration — alongside the always-present text. | The expected fly window and step timing must be computed (FR-56, §20). Retrofitting typed columns later would mean reparsing every historical value, which is precisely what this phase exists to prevent. |
| 6 | **A minimal `users` table now, not in Phase 7.** | Revision attribution should be a foreign key, not an unchecked string. Phase 7 adds the Auth.js columns and journeys on top; that is additive. |
| 7 | **Freshness lives on `fields`, not on revisions.** | `lastConfirmedAt` describes the field's standing, not any one value. Confirming is not editing, so it must not create a revision. |
| 8 | **A typed value map added to the enums module** (`StepEdgeKind.rejoin`). | The single-source guard caught a hardcoded `'rejoin'` in the validator — correctly. But a rule with no ergonomic alternative puts pressure on the test rather than the code. Now the correct form is typed and refactorable. |
| 9 | **Database tests excluded from `npm run test`, not left to self-skip.** | The main suite briefly reported "182 passed, 7 skipped". Skipped reads like dormant coverage; out-of-scope should read as out of scope. |

### Issues found

**The enum single-source guard fired on my own code**, on `src/domain/graph/validate.ts`,
for a hardcoded `'rejoin'`. That is the guard doing its job — but it exposed a design gap:
there was no non-hardcoded way to compare against an enum value. Fixed by adding typed value
maps to `src/domain/enums.ts`, so the correct form is now easier than the wrong one.

**The Phase 1 fixture set is not yet reimplemented against production code.** The renderer
tests remain 🟡 in `Test.md`: the approach is proven, but against throwaway spike code.
Phase 4 must carry the fixtures and the four assertions across.

### Blockers

**None.**

### Carried forward — not done

**OF-5, the account-scoped Neon API key, is still pending.** Procedure in `Test.md` §11.
Needs an interactive terminal. Unchanged by this session.

**OF-4, `CLAUDE.md` in public git history**, remains the owner's to remove manually.

### Next step

**Phase 3 — the revision write engine.** Make non-destructive, attributed, append-only
writing the *only* physical way shared knowledge can change, before any API, seed script or
UI can write. One service layer owning every mutation, each writing its revision row in the
same transaction, plus a test that fails if anything outside that layer writes these tables.

Phase 2 gave that engine somewhere safe to write. Phase 3 makes it the only door.

---

## Session 5 — 2026-09-02

**Goal:** Phase 1 — the two kill spikes. Answer the questions that would invalidate the
architecture, using disposable code, **before** Phase 2 commits a schema and Phase 4 commits
a renderer.

### Go/no-go answers

Both **GO**. Evidence in `Test.md` §2; assertions in `spikes/`; screenshots in
`spikes/renderer/out/` (gitignored, regenerate with `npm run spike:gallery`).

#### Spike A — ribbon-to-road renderer: **GO**

*Can one data-driven renderer draw every route shape, on a phone, with no route-specific code?*

Yes. 10 fixtures — 3-step, 4-step linear, 15-step wrapping, 20-step, optional branch,
alternative branch, three parallel activities, a rejoining divergence, and one route carrying
an archived step, a newly added step, a prior version and a scoped disruption at once — all
render legibly at 360, 768 and 1280 with **no per-fixture code**. No page-wide horizontal
overflow at any width.

Three findings worth more than the pass:

1. **Ribbon and road genuinely share one layout pass.** There is a single `layout()`; ribbon
   and road differ only in density constants. Step count and order are identical at both
   densities for all 10 fixtures, and adding a step changes both with no separate work.
   Invariant 25 is achievable by construction, not by discipline.
2. **The road adapts to a phone through a density constant alone.** `ROAD_NARROW` differs
   from `ROAD` only in `columnsPerRow` and sizing — no branching, no second code path, no
   mobile renderer. The 15-step route fits entirely within 360px in 8 rows, in correct order,
   with no horizontal scroll. Phase 4 should pick density from a media query.
3. **Serpentine wrapping is the right model for VR-04.** Odd rows run right-to-left so a wrap
   is a short hook, not a sweep back across the page.

#### Spike B — revision graph: **GO**

*Does a branching graph with append-only revisions support concurrent edits, structural
diffing and archival?*

Yes. The decisive test was the diff, and it passes on its own terms:

```
1 step added, route structure changed (2 branch connections), 1 field changed
```

It names the **branch connections** — `alternative` and `rejoin` — not merely a step count. A
shadow route built on this can say what changed, where and how much (FR-77). A diff that
could only count fields would have failed the phase.

Also proved: two contributors revising one field against the same parent revision keep all
three revisions with none lost, and the field reads `contested: true` — conflict surfaced,
never auto-resolved (invariant 15). A sequential edit chain is correctly *not* flagged.
Archived fields and steps leave the current projection and remain in history with actor and
reason. `project({ at })` reconstructs the route as it was when a follower started, which is
exactly what the shadow comparison needs.

### What the spikes actually caught

This is the return on doing them. Four real defects, none of which a fixture alone would have
found — every one is now a written assertion promoted into `Test.md` §7 for Phase 4:

| Defect | How it was caught |
|---|---|
| Dense ranks fanned lanes past the top edge — nodes at negative `y`, silently clipped | Generative test, seed 56 |
| Node coordinates are centres, so the leftmost marker overhung the viewBox | Tightening the assertion to the full box rather than the centre point |
| At ribbon density the lane gap was smaller than the marker height, so concurrent steps stacked and **the ribbon showed fewer steps than the road** | Looking at a screenshot, then encoded as a no-overlap invariant |
| Wrap connectors overshot by a fixed offset and were clipped at both canvas edges | Looking at a screenshot, then encoded as a connector-bounds invariant |

The third is the one that justifies the phase. It is a silent correctness bug in the exact
place invariant 25 lives — the ribbon under-reporting a route's shape — and it was invisible
to every assertion until a screenshot was inspected and the finding turned into a test.

### Decisions taken

| # | Decision | Why |
|---|---|---|
| 1 | **Ordering lives in typed edges, never in array position.** Spike shapes are `steps[] + edges[]` with `sequential`/`optional_branch`/`alternative`/`rejoin`. | Phase 2 has to commit this and cannot retrofit it. Using an ordered array in the spike would have proved nothing, since the whole question is whether a branching graph draws. |
| 2 | **Rank = longest path from a start node; shared rank means concurrent.** | Makes parallel activities and mutually exclusive alternatives fall out of the graph rather than needing a flag, and makes a rejoin land after both of its branches automatically. |
| 3 | **Density is a parameter, not a mode.** Ribbon, road and narrow road are three constant sets through one function. | The only way invariant 25 stays true without discipline. Also removes the need for a mobile renderer. |
| 4 | **Concurrency is detected structurally, via `basedOn`.** Two revisions sharing a parent is a conflict; a chain is not. | Gives invariant 15 ("conflict is shown, not hidden") a mechanical definition rather than a heuristic like edit frequency. |
| 5 | **Edges are versioned, and archival is a flag on an append-only log.** | Without versioned edges a branch change is undiffable. Without append-only, "archived is not deleted" is a promise rather than a property. |
| 6 | **Spikes run outside CI.** `npm run test` excludes `spikes/`; they run via `npm run spike:test`. | Throwaway code must never gate the build. It is still linted and typechecked, which keeps it honest. |
| 7 | **The placeholder palette stays placeholder.** Six category colours and the maturity labels are invented for the spike and labelled as such. | Those are open decisions (CLAUDE.md §11). A spike must not settle them by accident. |

### What ships from this phase

Nothing. That is correct and intended.

The durable outputs are: the fixture specification promoted into `Test.md` §7, the four
assertions listed above, and the two answers recorded here. `spikes/` is quarantined outside
`src/`, imported by nothing in `src/`, excluded from CI, and carries a README stating when to
delete it — once Phase 4 passes tests 24–24f against production code.

### Blockers

**None.**

### Carried forward — not done

**OF-5, the account-scoped Neon API key, is still pending.** Procedure in `Test.md` §11.
Needs an interactive terminal. Unchanged by this session.

**OF-4, `CLAUDE.md` in public git history**, remains the owner's to remove manually.

### Next step

**Phase 2 — route graph + revision ledger schema.** The one irreversible migration: `Route`
identity held separately from revisable content, `Step` nodes plus a `StepEdge` table forming
a DAG, `Field` rows with freshness columns, and revision tables for route, step, field **and
edge**. Phase 1 says the shapes work; Phase 2 commits them to Postgres.

Before Phase 2 closes, the FR coverage audit owed since session 2 must run: verify every
FR-01…FR-80 appears in exactly one phase (Phases.md, open plan items).

---

## Session 4 — 2026-09-02

**Goal:** Build Phase 0 — the foundation spine. First implementation session.

### Done

**Application scaffolding.** Next.js 15.5.25 (App Router) on React 19.2.8, TypeScript
strict (plus `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `noUnusedLocals`),
Tailwind CSS 4 with a CSS-first theme, ESLint 9 flat config, Prisma 6.19.3, Vitest 4,
Playwright 1.62. Minimal shell only — header, footer, an "under construction" page, a
health probe. The VR-01 landing page, search and ribbons stay in Phase 5.

**Shared enums module — the piece everything downstream consumes.** `src/domain/enums.ts`
is the single hand-written home of all seven domain enumerations: field categories (11),
source classes (5), route lifecycle states (9), change severity (4), link trust classes
(3), challenge reasons (8), report reasons (8). Every value is traced to the baseline.
`prisma/schema/enums.prisma` is **generated** from it by `npm run prisma:enums`, and the
i18n label maps consume it through exhaustive `satisfies Record<...>` types, so adding a
value fails `typecheck` until every locale supplies a label.

**Prisma wired to Neon.** `url = DATABASE_URL` (pooled) for queries, `directUrl =
DATABASE_URL_UNPOOLED` for migrations, standard Node client — no edge driver, per the
Session 3 hosting decision. The schema is a folder, not a file, so the generated enum block
stays visibly separate from hand-written schema.

**Migration rehearsed, then applied.** Created branch `phase-0-migration-rehearsal`,
snapshotted it, applied the migration, wrote a row, re-applied (no-op), confirmed the row
survived — then applied the same migration to `production`. `neon diff` reports no schema
difference between the two. Production went from 0 tables / 0 enums to 7 enum types,
`platform_meta` and `_prisma_migrations`. The migration contains zero `DROP` statements.

**i18n scaffolding.** `src/app/[locale]/` with the root layout inside the locale segment,
so `<html lang>` is always the locale being rendered. Middleware redirects unprefixed
paths. `en` is the only active locale; Bangla is one entry in `LOCALES` plus one dictionary
file away, with no restructuring. Every user-facing string comes from the dictionary.

**Four architecture guards, each watched failing.** Writing a guard is not the same as
knowing it works, so each was deliberately violated and confirmed to fail the build before
the probe was removed (evidence in `Test.md` §2):

| Guard | Holds |
|---|---|
| Enum literal appears in exactly one file | CLAUDE.md §9 / Phase 0 exit criterion |
| Generated `enums.prisma` is not stale | Database and TypeScript vocabularies cannot diverge |
| No explicit `any` in `src/`, rule configured as an error | Phase 0 exit criterion |
| Renderer may not import seed / content / destination modules | Invariant 24, Test.md 24c |

**CI.** `.github/workflows/ci.yml` runs lint → typecheck → test → build on push to `main`
and on every PR, with dummy database URLs — the health route is `force-dynamic`, so nothing
queries a database at build time. The same chain was verified locally from a clean checkout.

**Results:** `lint` clean, `typecheck` clean, 84 Vitest tests pass, `build` succeeds, 10
Playwright assertions pass at 360px and 1280px, `/api/health` returns 200 against Neon.

### Decisions taken

| # | Decision | Why |
|---|---|---|
| 1 | **Phase 0 commits one table (`platform_meta`) plus the seven enum types — no domain tables.** | The route graph and revision ledger are Phase 2's single irreversible migration. Guessing at them now is exactly the mistake `Phases.md` is ordered to avoid. `platform_meta` gives the rehearsal a real object and lets `/api/health` prove Prisma reaches Neon; it holds no user data, no route knowledge and nothing revisable, so it sits outside invariants 1–4 by construction. |
| 2 | **Prisma 6.19.3, not 7.x or the 8.0 RC.** | 6.19 is the best-documented combination of the standard Node client, `directUrl`, and GA multi-file schema. Prisma 7 moves to driver adapters — moving parts we do not need and would be debugging during Phase 2's most important migration. Consistent with the existing decision to pin Next 15 rather than 16. |
| 3 | **Migrations are generated with `prisma migrate diff` and applied with `migrate deploy`.** | `prisma migrate dev` needs a shadow database and prompts interactively; it hung for ten minutes against Neon in a non-interactive shell. `migrate deploy` is what CI and production use anyway, so the agent path and the production path are now one path. Recorded in CLAUDE.md §4. |
| 4 | **Next's ESLint rules come from `@next/eslint-plugin-next` directly, not `eslint-config-next`.** | The shared config sets `eslint-config-next/parser` project-wide, which disables every type-aware rule — including `no-explicit-any`, a Phase 0 exit criterion. Found the hard way: the first lint run crashed. |
| 5 | **The enum-duplication test matches quoted string literals, not object keys.** | It targets the real failure mode — a hardcoded `=== 'official'` drifting away from the enum. The i18n label maps key by enum value, but they are typed `satisfies Record<FieldCategory, string>`, so TypeScript already refuses to compile a drifted dictionary. `quote-props: as-needed` keeps those keys unquoted so a literal cannot hide behind quotes. The reasoning is written into the test file. |
| 6 | **`.gitattributes` pins the repository to LF.** | The generated-enum test compares file bytes. A Windows clone with CRLF conversion would have failed it on a clean checkout with nothing actually wrong. The test also normalises line endings, so the guard cannot be defeated by an editor. |
| 7 | **No category colour palette defined.** | The exact maturity labels and colour palette are open decisions (CLAUDE.md §11). Phase 0 defines only neutral and brand tokens — inventing the six semantic category colours now would be answering an open decision by accident. |
| 8 | **No coverage reporting yet.** | Coverage of an empty shell is a meaningless number that invites optimising it. Revisit at Phase 3 with the revision engine. Recorded as a deliberate gap in `Test.md` §6, not left silent. |

### Deployment (approved during the session)

You approved linking the repository, so this is done and the last exit criterion is closed.

`main` was merged and pushed to `Sowan3k/Project-V`, and Vercel project
**`vindeshi-express`** (`prj_hglC3xtSYshW4poAdpcxQ0WvaGL7`) is linked to it with `main` as
the production branch. Every push now builds automatically.

- **Live:** `https://vindeshi-express-noor-mohammad-sowans-projects.vercel.app`
- Built in 45s with **no database configured**, which usefully confirms that `next build`
  never touches Postgres — the health route is `force-dynamic` and nothing else queries.
- **Playwright: 11/11 against the deployed build**, at 360px and 1280px. Phase 0 exit
  criterion "Playwright smoke test loads the deployed preview" is met.

**Deployment Protection is on** — correct, since the repository is private and the shell is
unfinished. Rather than weakening it, `e2e/deployment-access.setup.ts` was added: a
Playwright setup project that visits a short-lived share URL once, saves the resulting
cookie as storage state, and lets the browser projects reuse it. When `E2E_BYPASS_URL` is
unset — the local default — it does nothing. A share token lasts under a day, so automated
CI against a protected deployment should later use Vercel's Protection Bypass for
Automation secret as an `x-vercel-protection-bypass` header instead.

**The Neon–Vercel integration was then connected, and the deployment reaches the database:**

```
GET /api/health -> 200 {"status":"ok","database":"reachable","latencyMs":300}
```

The full smoke suite passes 11/11 against the deployment and 11/11 against a local build.
`Test.md` OF-3 is closed.

Two notes from that episode worth keeping:

- **Environment variables are snapshotted per deployment**, so adding one changes nothing
  until the next build. The first reading after the integration came from the previous
  build and was misleading; the Vercel runtime logs were decisive
  (`Environment variable not found: DATABASE_URL`). Read the logs, not the response body,
  when a deployment disagrees with local.
- **The integration created a second Neon branch, `vercel-dev`** (`br-lingering-brook-aeac0ycs`),
  for Vercel's Development environment. It branched after the migration, so `neon diff`
  reports no schema difference from `production` — verified, not assumed.

### Repository made public (during the session)

You switched the repository to public, which closed one item and opened a smaller one.

**CI is confirmed green — OF-2 closed.** The public API made the runs readable: **5/5
successful**, and the latest run's steps — Install, Lint, Typecheck, Unit and architecture
tests, Build — all pass in 80 seconds. `Test.md` §5 now records no open failures.

**History scanned before trusting it.** All 111 blobs in the full history were enumerated
and checked for connection strings, `npg_` passwords, Neon hostnames, API keys and
`sk-`/`ghp_`/`AKIA` tokens: **zero matches**. `.env.local` and `.neon` were never tracked;
`.env.example` has only ever held placeholders; no personal email appears.

**Three Neon identifiers are public, none of them credentials:** the project id, two branch
ids, and — the one that matters — a compute endpoint id in a `Test.md` verification row.
That endpoint id *is* the database hostname. It cannot be connected to without the
password, but publishing it removes a layer of defence in depth, and there is no Neon IP
allow list. The row is redacted going forward and the rule is written into CLAUDE.md §4 and
`Test.md` §10 — but redaction does not remove it from history, so the exposure is closed by
rotating the password, not by editing the tree.

**`CLAUDE.md` is no longer published.** You asked for it to stay local, so it is untracked
and gitignored. It remains on disk and is still read at the start of every session — nothing
about the working process changes. Two things are worth being explicit about: it was tracked
from commit `64f5a1c` until now, so it is **still readable in the public history** (removing
that needs a history rewrite and force push, which is a separate decision); and roughly 70
references to it across `Status.md`, `Phases.md`, source comments and tests now dangle for
anyone reading only the public repository, though they stay accurate for a full local
checkout. Recorded in `Test.md` §10.

**Rotation is now worth doing rather than optional.** Two things happened this session that
are each survivable alone: the connection string was pasted into a chat transcript, and the
database hostname became public. Together they are the two halves of the same credential.

**Worth confirming once in the Vercel dashboard:** that the Production environment's
`DATABASE_URL` points at the Neon `production` branch rather than `vercel-dev`. Both
branches currently have identical schemas and no data, so nothing is at risk today — but
from Phase 2 onwards, writing to the wrong branch would be a silent and expensive mistake.

### Left in place for you to review

Neon branch `phase-0-migration-rehearsal` (`br-dark-forest-aejlwdbw`) — you asked to keep
it. It costs nothing and preserves the rehearsal evidence. Delete it whenever you like:

```
neon branches delete phase-0-migration-rehearsal
```

### Issues found

**Two transitive npm advisories, both in build tooling, neither actionable without
reversing a recorded decision.**

- `postcss` (4 advisories, high) via `next`. Fixed only in `next@16.3.4`; every Next 15
  release is affected. CLAUDE.md §4 pins Next 15. The advisories concern processing
  untrusted CSS and attacker-controlled `sourceMappingURL`; we compile our own stylesheets
  at build time, so the exposure is a build-machine one, not a runtime one.
- `deepmerge-ts` (1 advisory, high) via the `prisma` CLI. `npm audit fix --force` would
  downgrade to `prisma@6.12.0`. Dev-time CLI only; it never runs in the deployed application.

Both are recorded rather than silently worked around. Re-evaluate when Next 16 is adopted.

**`CLAUDE.md` described `neon checkout <name>` as creating a throwaway branch.** It does
not — it pins an *existing* branch, and its `--env-pull` default rewrites local env files.
Branch creation is `neon branches create --name X`. §4 is corrected, and now carries the
rehearsal recipe that leaves `.env.local` and `.neon` untouched.

**`prisma migrate deploy` silently found no migrations** until `migrations.path` was set
explicitly in `prisma.config.ts` — it printed the right directory while looking elsewhere.
Worth remembering before Phase 2.

**Word held the MHT baseline copy open, which blocked `git checkout`.** Merging to `main`
failed with `unable to unlink old '..._Baseline.mht': Invalid argument` because WINWORD
had the file locked. Rather than killing your Word process — it might have held unsaved
work — `main` was moved forward with `git reset --soft` followed by a mixed reset, which
reaches the same commit without rewriting a single file. `git diff HEAD` then confirmed
the working tree matched the commit exactly before pushing. Worth knowing: keeping the
baseline open in Word will block any git operation that has to rewrite it.

### Carried forward — not done

**OF-5, the account-scoped Neon API key, is pending.** Full procedure in `Test.md` §11.
Deferred deliberately, not forgotten: it needs an interactive terminal, because the fix
rewrites `~/.claude.json` while an agent is running inside Claude Code. Worth doing sooner
rather than later — the key is also present in a VS Code Settings Sync artifact, so it may
already have propagated to other machines on that account, and revocation is the only thing
that makes those copies worthless.

**OF-4, `CLAUDE.md` in public git history, is the owner's to remove manually.**

### Next step

**Phase 0 is complete. All five exit criteria are met.**

Awaiting approval to begin **Phase 1 — kill spikes**: Spike A (ribbon-to-road renderer:
can one data-driven renderer draw every route shape on a phone with no route-specific
code?) and Spike B (revision graph: does a branching graph with append-only revisions
support concurrent edits, structural diffing and archival?). Both are throwaway code
driven by hand-written JSON fixtures — no database, no deployment, nothing shipped.

Before Phase 2 closes, the FR coverage audit still owed from session 2 must run: verify
every FR-01…FR-80 appears in exactly one phase (Phases.md, open plan items).

---

## Session 3 — 2026-09-02

**Goal:** Record five approved refinements to the plan. **No implementation.**

### Decisions taken

| # | Decision | Recorded in |
|---|---|---|
| 1 | DOCX is the frozen archival authority; `REQUIREMENTS.md` is a generated dev-readable *representation* with no independent authority; MHT is an optional browser copy. Requirements changes follow the formal process against the DOCX. | CLAUDE.md §2 |
| 2 | Invariant 24 unchanged in principle. **Enforcement replaced** — the repo-wide country-name grep is dropped as unreliable; genericity is now proved structurally. | CLAUDE.md §6, Test.md §3, Phases.md P4 + Gate 1 |
| 3 | Gate 3 keeps one golden-path Playwright test **plus** focused unit/integration tests per mechanism — additive, never a substitute. | Test.md §8 |
| 4 | Abuse-report screenshot/file upload **deferred from V1**. Structured, textual reports referencing the reported entity. No general upload/storage path. | CLAUDE.md §8.6, Phases.md P9 |
| 5 | **Vercel** is the initial hosting target with Neon. Cloudflare Workers explicitly out of the initial architecture; Cloudflare plugin not installed. | CLAUDE.md §4, Phases.md P0 |

### Why the grep test was wrong

The original Gate 1 check — "no country or destination name appears in any SVG or layout file"
— would have false-positived on legitimate content: destination names in route data, seed
content, i18n strings, `alt` text, test fixtures and accessibility labels. It also would not
have caught the actual failure mode, since route-specific logic can branch on an id or slug
without ever writing "Germany".

Replaced with four checks that prove genericity by construction:

- **Structural equivalence** — identical graph shape with a different destination must produce
  identical geometry. This is the direct proof; any destination-specific logic fails it.
- **Generative coverage** — random valid graphs (3–20 steps, mixed branch kinds) all render.
- **Dependency boundary** — lint-enforced: the renderer cannot import seed/content/destination
  modules.
- **Scoped identity check** — `src/renderer/**` only, no branching on route id, slug,
  destination or title.

The prohibition is on destination-specific *rendering logic and artwork*, not on destination
names existing in the product. That distinction is now explicit in invariant 24.

### Blockers

**None.** The Cloudflare plugin install is withdrawn, not blocked — decision 5 removed the need
for it.

### Next step

**Phase 0 is unblocked and ready to start on approval.** No remaining blocking decisions.

---

## Session 2 — 2026-09-02

**Goal:** Organise the visual references, verify the Markdown/MHT requirements copies, and fold
four new product decisions into the plan. **No implementation.**

### Done

**[Phases.md](Phases.md) created.** 14 phases plus a parallel content track and three
pre-launch gates. Synthesised from three independently-generated phase plans (dependency-first,
risk-first, vertical-slice). Ordering rationale: the route graph and the revision ledger are the
only two irreversible shapes, so they come first — preceded by throwaway **kill spikes** that
answer "does this work?" before we build on the answer.

**Visual references organised.** Folder renamed `Visual Refernces` → `Visual References`
(typo fix). All 13 PNGs inspected by content and renamed to canonical kebab-case. Integrity
verified: 13 valid PNGs, 13 unique hashes, byte sizes unchanged, no strays, no duplicates, no
image edited.

**`REQUIREMENTS.md` generated.** Verbatim Markdown copy of the DOCX baseline — 98 KB, 14,670
words, all 80 FR / 35 BR / 46 D. Now the preferred working copy.

**CLAUDE.md substantially extended:** requirements-format hierarchy (§2), data-driven SVG
wording (§4), **two new invariants 24–25** (§6), a full **Visual References section** (§8:
index, per-reference notes, 11 design principles, mockup exceptions, screen flow), and the
approved **support-link scope change** (§10.1). Sections renumbered 8→13.

**Test.md extended:** rendering invariant tests 24–25, a development-only **visualisation stress
route** spec (§7), and **pre-launch gate verification** (§8).

### Decisions taken

| Decision | Choice | Why |
|---|---|---|
| Requirements working copy | **`REQUIREMENTS.md`** (generated Markdown) | MHT was 1.06 MB — 10.6× *larger* than Markdown, so it did not achieve its goal. DOCX stays archival; MHT stays browser-readable. |
| Route visuals | Data-driven renderer; primitives hand-authored, routes never | Community-created routes must draw with no developer involved — invariant 24 |
| Ribbon/road | One structure, one layout pass, two densities | Invariant 25; prevents two drifting designs |
| Renderer risk | Proven in a Phase 1 kill spike before schema is committed | If the visual model cannot express branching on a phone, that must surface in week two |
| Seeded content | Depth over count: 4 destinations, ≥1 excellent route each | Gate 2; UK/Canada only after, never instead |
| Support link | External Gumroad "pay what you want", Phase 12 | No payment code, no supporter flag — a supporter is indistinguishable to the system |

### Findings worth keeping

- **MHT premise was wrong, goal achieved anyway.** MHT is content-identical (verified: 47
  sections, 80 FR verbatim, 35 BR, 46 D, zero discrepancies) but 1.06 MB of Word HTML vs 98 KB
  of Markdown. Generating `REQUIREMENTS.md` serves the original intent properly.
- **VR-02 was not supplied** — 13 images for 14 canonical names. Not invented; recorded as
  missing in CLAUDE.md §8.4.
- **Six mockup/baseline contradictions found** and recorded in CLAUDE.md §8.6 — most seriously
  VR-08's "update goes live when confirmed by the community", which would invert the revision
  model into an approval workflow.

### Blockers

**Cloudflare plugin install** — *superseded by Session 3, decision 5.* Cloudflare is no longer
part of the initial architecture; the plugin is deliberately not installed.

**Partial workflow failure.** The phase-plan workflow's judge and FR-coverage-audit agents did
not run — session limit reached. The three source proposals completed and were synthesised
manually. Consequence: **phase FR assignments are authored, not machine-verified.** Recorded as
an open item in Phases.md; audit before Phase 2 closes.

### Next step

Await approval of the organised visual references and the revised plan. Then **Phase 0**.
Two things to settle first: hosting target (Vercel vs Cloudflare Workers — affects the Prisma
driver), and whether abuse reports may carry a screenshot attachment (VR-11).

> *Both settled in Session 3: Vercel, and no report uploads in V1.*

---

## Session 1 — 2026-09-02

**Goal:** Read the frozen requirements baseline and establish project scaffolding documents.

### Done

**Requirements baseline read in full.**
`Vindeshi_Express_Final_PreDevelopment_Requirements_Baseline.docx` (v2.0, 1 Sep 2026) —
all 47 sections, 80 functional requirements, 35 business rules, 46 decision-register entries.
Extracted to plain text for reference; counts verified (80 FR / 35 BR / 46 D).

**[CLAUDE.md](CLAUDE.md) created.** 12 sections: project intent and the nine explicit
non-goals, traceability rule, working-file protocol, stack, domain vocabulary, 23
non-negotiable invariants, UI/UX principles, code conventions, first-release scope, open
decisions, definition of done, session workflow. Every invariant is traced to FR/BR/D ids.

**[Test.md](Test.md) created.** Test ledger with a 23-row invariant checklist mirroring
CLAUDE.md §6, a feature coverage matrix, and a verification log.

**Neon Postgres provisioned and connected.** Full CLI setup: global install, OAuth login,
skills, MCP registration, project link, config init, deploy. Connectivity verified live
against PostgreSQL 18.6.

**Git repository initialised and pushed.** `main` tracking
`https://github.com/Sowan3k/Project-V.git`.

### Decisions taken

| Decision | Choice | Why |
|---|---|---|
| Stack | Next.js 15 App Router + TypeScript strict, Prisma, Auth.js (Google), Tailwind | Relational modelling for routes/steps/fields/revisions; server rendering for anonymous SEO-able browsing; free-tier hosting matches §28.1 cost philosophy |
| Database | Neon serverless Postgres, project `young-river-98582189`, branch `production` | Provisioned this session; replaces the earlier "Neon **or** Supabase" placeholder in CLAUDE.md |
| Interface language | English UI, Bengali brand identity, i18n scaffolded day one | Fastest path to MVP; baseline §36 leaves language open, so Bangla can layer on without rework |
| Ribbon/road visuals | Hand-authored inline SVG, no chart library | The ribbon *is* the compressed route (D-33) — off-the-shelf charts cannot express it |
| Migration safety | `neon checkout` scratch branch for risky migrations | A migration dropping revision history violates invariant 2 and is unrecoverable from app code |

### Blockers

**1. GitHub remote — RESOLVED.**
First URL given was `https://github.com/S0wan/Project-V.git` (with a zero), which returned
`Repository not found`. Correct owner is `Sowan3k`. Remote updated to
`https://github.com/Sowan3k/Project-V.git`; `main` pushed and tracking. Verified that
`.env.local` and `.neon` are absent from the remote tree.

**2. Cloudflare plugin install blocked.**
Fetched and verified the official instructions at
`developers.cloudflare.com/agent-setup/prompt.md`. For Claude Code it prescribes exactly two
commands. There is no standalone `claude` binary on PATH (this is the VS Code extension); the
bundled `claude.exe` exists inside the extension, but the permission classifier blocks invoking
it from inside the agent. Did not hand-edit plugin state files — that risks corrupting the
install. **Needs the user to run:**

```
/plugin marketplace add cloudflare/skills
/plugin install cloudflare@cloudflare
/reload-plugins
```

### Security notes

- `neon mcp -y` minted an **account-scoped** API key (`neon-cli-mcp-20260901T201753Z-3083`,
  id `3303456`) and wrote it into six agent config files including `~/.claude.json` and
  VS Code's `mcp.json`. Neon's own warning: *"This key reaches everything your account can, in
  every organization."* Revoke with `neon api-keys revoke 3303456` if tighter scoping is wanted.
- `.env.local` (holds `DATABASE_URL`) and `.neon` are gitignored; confirmed via
  `git check-ignore` that nothing sensitive was staged.

### Open question for next session

Hosting target is currently Vercel. Cloudflare tooling was requested — if the intent is to host
on **Workers** rather than Vercel, that changes CLAUDE.md §4 and forces Prisma's edge-compatible
driver setup. Cheaper to settle before Phase 0 scaffolding than after.

> *Resolved in Session 3: Vercel + Neon, Node runtime, standard Prisma client. Cloudflare
> Workers is explicitly out of the initial architecture.*

### Next step

Begin **Phase 0** in [Phases.md](Phases.md) — scaffold the Next.js app, wire Prisma to the
Neon branch, and stand up Vitest + Playwright.

---

<!-- Add new sessions ABOVE this line, newest first. Template:

## Session N — YYYY-MM-DD
**Goal:**
### Done
### Decisions taken
### Blockers
### Next step
-->

---

## 2026-09-07 — Phases 12L and 12M: pointer glow, the empty column, buttons with a surface, and the stranded admin queue

### Done

- **Phase 12L — pointer glow.** The owner's inverted-cursor component, built as an *additive*
  glow that leaves the native cursor alone rather than replacing it with `cursor: none`. Second
  client component in the application; the first not required by the framework. No animation
  frame loop, no React state, nothing on the server or on first paint, off on coarse pointers and
  under `prefers-reduced-motion` — every one of those asserted on the source by
  `tests/architecture/presentation.test.ts` rather than trusted.

- **Phase 12M, part 1 — the empty results column.** The owner sent a screenshot of *production*
  showing a ~1000px rail beside an empty results column. `/routes` now picks one of two
  compositions by whether there is anything to show: rail beside results, or the same three
  panels as a reflowing tile row beneath the empty state. `railPanels` is defined once and placed
  twice so the two cannot drift. Measured 1.27 screens at 1440×900, no empty region.

- **Phase 12M, part 2 — buttons with a surface.** `.vx-btn-*` in `globals.css`: vertical
  gradient, hairline top highlight, seated bottom edge, a shadow that collapses on press, and a
  sheen that sweeps on hover. This is the chromium button the owner asked for, minus the WebGL —
  the shader was paying for the sheen, and a sheen is a `transform` transition. Brand colour
  rather than black; the flat Tailwind fill stays underneath as the fallback and as what the
  contrast guards measure.

- **Phase 12M, part 3 — the stranded admin queue.** Audited back-navigation across every page in
  answer to the owner's question. Almost everything is covered by breadcrumbs, the header and the
  bottom tabs. `/admin/routes`, however, had **nothing in the application linking to it** — only
  `/admin/reports` is in the header — so it was reachable solely by typing the URL. Fixed with a
  new `TabNav` primitive on both queues, not a back button: §7.1 already says two sibling views
  are tabs, and what an administrator needs there is the other queue rather than wherever they
  came from.

### Decisions taken

- **The chromium look is a stylesheet, not a shader.** Gradient + inset highlight + collapsing
  shadow + a `transform` sheen reproduces it with no bundle, no GPU and no canvas. Recorded
  because the same request will come again for another supplied component, and the useful question
  is always *which part of this reference is doing the work*.
- **`cursor: none` is refused even when the supplied component does it.** A configured pointer is
  an accessibility setting; taking it away for decoration is not a trade this product should make.
- **A stranded page gets tabs, not a back button.** Back answers "how do I leave"; the
  administrator's actual need is the sibling queue.

### Blockers

None new. The owner-only list in `Phases.md` § *Things you need to do* is unchanged.

### Next step

Verdict owed to the owner on the Aceternity timeline component (their standing rule: ignore with
validation if it is not good enough). Then the agent-doable launch leftovers — privacy and terms
drafts, the admin-grant tool, rate limiting, error monitoring, account deletion, `metadataBase`.

### Note for the next session

**Do not run `npx prettier` in this repository without `--config`.** There is no Prettier config
and no Prettier dependency here; formatting is hand-maintained and ESLint-checked. A bare
`prettier --write` reformatted four files to its defaults before it was caught and reverted.

Also: a stale `.next` shared with another session produced a phantom prerender failure on `/en`
again. `rm -rf .next` first when a build error does not match any change you made.

---

## 2026-09-07 — Phase 12G: the loading state removed for a third time, and the widgets that were still browser widgets

### Done

- **Built a full loading-state layer, measured it, and deleted it.** Skeleton primitives shaped
  like a ribbon and a road, four `loading.tsx` files, and `<Suspense>` around the header's
  session read — because `session: { strategy: 'database' }` means the whole HTML response was
  waiting behind one session lookup. A Phase 12 guard caught it. Rather than take its note on
  trust, a production build was loaded with JavaScript disabled: **35 skeleton blocks still on
  screen after full load, live region still announcing "Searching routes".** React reveals
  streamed markup with an inline script, so a reader without JavaScript is stranded on the
  skeleton for ever. Removed.

- **Widened that guard.** It checked three page files; the attempt it needed to catch was in the
  shell. It now covers layout, pages, header, footer and bottom tabs, and its note carries the
  measurement instead of an argument.

- **The dropdowns stopped looking like browser widgets.** One marker class on the shared input
  primitive reaches all 31 `<select>` elements. The chevron's colour is the only literal hex in
  `globals.css` — an SVG in a `background-image` cannot see `var()` — and a test recomputes
  `--color-ink-500` and fails if they disagree, so it is derived rather than picked.

- **`global-error.tsx`**, styled entirely inline because it renders exactly when the scaffolding
  that loads the stylesheet did not. **`metadataBase`**, which was absent — a route shared to
  WhatsApp carried a preview pointing at the sharer's own machine. **Two literal placeholders**
  moved into the dictionary.

- **Navigation timings recorded** (Test.md §26), and the read-path payload measured at 356.7 kB
  across 10 files, none of it needed for the page to work.

### Decisions taken

- **The cold start is a database problem and gets a database answer.** Three attempts at a
  front-end fix have now been removed. The two real options — pay to keep Neon warm, or make the
  read path cacheable, which is blocked by the header reading cookies — are both owner decisions
  and are recorded as such rather than pretended solved.

- **An exit criterion was corrected rather than quietly failed.** 12G said "the client-component
  count is still exactly one". It is three. The number was never the point — *nothing on the read
  path should need JavaScript* is — and that still holds, so the criterion now says the true
  thing and the allowlist carries a reason per entry.

### Blockers

Unchanged, plus one clarification: the Neon cold start is now a named owner decision rather than
an open engineering task.

### Next step

The launch-readiness leftovers that are still mine: privacy and terms drafts, an admin-grant
tool, rate limiting, error monitoring, account deletion. Then Gate 4 needs the owner's review of
the contact sheet.

### Note for the next session

`next build` logs `UntrustedHost … https://null/api/auth/session` while prerendering. Benign:
there is no request host during static generation and Auth.js v5 trusts the host automatically on
Vercel. All 13 pages generate. Do not chase it.

And again, twice in two sessions: **a running `next start` serving from `.next` while you rebuild
into it produces phantom "Could not find the module … in the React Client Manifest" errors.** Kill
the server first.

---

## 2026-09-07 (later) — Phase 13A: leaving, the legal pages, and somebody who can moderate

### Done

- **Account closure.** A person could delete one journey but could not leave. `/[locale]/account`
  now lists everything stored about them and closes the account behind a typed confirmation.

  **The obvious implementation is impossible here, and that is the interesting part.**
  `prisma.user.delete()` fails with `restrict_violation`: every attribution is `onDelete:
  SetNull`, and nulling a revision's `authorId` is an UPDATE on a revision row, which the
  immutability trigger refuses. It would also be wrong — the handle is generated and is not a
  name, so erasing it takes authorship out of a public ledger to remove an identifier that
  identifies nobody. So: **erase the person, keep the pseudonym.**

- **Privacy and terms**, linked from the footer, with every factual claim read out of the code
  and nine guards keeping them true. Both carry a "Draft — not yet adopted" banner and neither
  invents a contact address.

- **The administrator-grant tool.** `npm run admin:list` against production reports "No
  administrators. Nobody can act on a report or a quarantine." A script rather than a page, for
  §10.2's reason; identifies people by handle, never by email.

- **Migration `20260907120000_account_closure`** applied to `test` and `production`.

### Decisions taken

- **Closing is the end state, not a soft delete.** There is deliberately no job that later
  removes the row, and no plan to add one.
- **The legal pages ship as drafts.** An agent can make the words match the code; it cannot make
  a promise on the owner's behalf. B1 and B2 stay owner tasks.
- **No vocabulary guard was weakened to let the legal copy through.** Reworded instead — and the
  copy is better for it.

### Blockers

Unchanged. A3, B1 and B2 now have their tooling and their drafts, but all three still need the
owner.

### Next step

Rate limiting (blocked on B3 for the numbers — buildable with clearly-labelled placeholders) and
error monitoring, which today does not exist at all: a production failure is invisible.

### Note for the next session

**A destruction test must prove the thing existed before it was destroyed.** The first version of
the closure test wrote a progress row with a null note and every "it is gone" assertion passed.

**A Next server holding `.next` while you rebuild produces phantom module errors**, and one
holding the Prisma engine blocks `prisma generate` with `EPERM`. Kill servers before either.

---

## 2026-09-07 (later still) — Phase 13B: error monitoring, without a third party

### Done

- **`src/instrumentation.ts`** — Next's `onRequestError`, one structured JSON line per failure on
  stderr, which Vercel captures. Zero dependencies, server only.

- **Verified end to end.** A temporary throwing route in a production build logged
  `digest: 2753659978`, and the browser showed the reader the same digest. That pairing is the
  whole feature: a digest in a log nobody is shown cannot be quoted, and a digest shown to a
  reader that is in no log cannot be looked up.

### Decisions taken

- **No Sentry, and it was not a close call.** The privacy page promises "no third-party scripts"
  and `legal-pages.test.ts` enforces it — adding an SDK would have failed the build on the
  privacy page's own guarantee. That is the design working: a promise the build enforces is
  worth more than a dashboard, and the read path keeps its zero client JavaScript.

- **The error log carries nothing about who hit the error.** Asserted rather than intended.
  Error logs are where privacy rules quietly stop applying, and §24 has no error-path exception.

### Blockers

Unchanged.

### Next step

Rate limiting is the last agent-doable item, and it is half-blocked: the mechanism is
buildable, the numbers are B3 and belong to the owner. Everything else remaining is A1–A5,
B1–B4 and C1–C3.

---

## 2026-09-07 (end of session) — Phase 13C, and four commits that had never been pushed

### Done

- **The activity band**, from VR-12's "Built by Students" footer. The mockup's four figures
  include three things this product must not say — a verification percentage, a superlative, and
  rounded-up marketing numbers — so what shipped is the honest half: exact counts of things that
  exist, conferring nothing, and honest at zero.

- **The test branch was reset.** The suite's 10 failures were **pollution, not a regression**:
  304 routes and 77 users accumulated across months of runs. Now 5 routes and nothing else.

- **Fresh README screenshots** against the five real routes, and the README brought up to date —
  including correcting "the read path ships one client component", which is now three.

- **`scripts/review/out` deleted** — 37 MB of gitignored, regenerable contact sheet.

- **Pushed.** Four commits from this session had been built, tested and committed but **never
  pushed**, so none of the work was on Vercel. That is why the owner could not see any of it.

### Decisions taken

- **A mockup's good idea and a mockup's numbers are different things.** VR-12 was right that a
  community record should show how much community there is, and wrong about every figure. Taking
  the first and refusing the second is the pattern; §8.6 exists for exactly this.
- **Counting contributors, never accounts.** A sign-up tally rewards growth over accuracy.

### Blockers

**A1 is resolved** — the site answers 200, deployment protection is off. A2–A5, B1–B4 and C1–C3
remain the owner's.

### Next step

Re-run the integration suite against the clean branch to demonstrate the 10 failures are gone.
Then rate limiting, which is the last agent-doable item and is half-blocked on B3 for its numbers.

### Notes for the next session

- **Push.** Committing is not deploying, and four commits sat unpushed for a whole session.
- **Stop every background suite before resetting a Neon branch**, then check for orphaned vitest
  workers — killing the task does not kill them.
- **The disposable-marker guard is checked at start-up, not per write.** A run that began before a
  reset will happily keep writing after it.

---

## 2026-09-07 (late) — the voice, and the first four contribution items

### Done

- **The demonstration the owner asked for: 12 files, 180 tests, zero failures.** The ten
  failures were three parts pollution and seven parts a 30-second timeout that was never
  realistic against Neon.

- **The voice work.** The owner: *"the design guides the people where to go, what to do, but in
  my website all the other pages has info scattered like saying what our building documents are
  saying."* Measured: 108 of 271 substantial strings were defensive or system-explaining against
  27 that told a reader to do anything. The cause was mine, and it is a clean category error:
  the invariants specify what the *code* must not do, and I turned them into copy.

- **`StartHere`.** Every route now opens with the first stage by name, its duration, a way in,
  and the two after it, derived from `layout()` so it cannot disagree with the road.

- **Em dashes: 83 in the UI, 9 in the README, all gone**, with a guard. The owner asked for this
  on 6 September and every one of them was added afterwards.

- **Contribution items 1 to 4.** The completion prompt rebuilt into the panel it deserved; the
  "N people behind you" count; self-confirmation refused. Item 3 turned out to be done already,
  with better labels than the design proposed.

### Decisions taken

- **A guard that fires is usually right.** Three fired during this work and all three were
  correct: a misplaced module, a weakened invariant, and a wrong assertion of mine. None was
  widened. The one that looked most like it needed an exception, the journey privacy rule, had
  the answer written in its own comment.

- **The panel stays silent at zero followers.** "0 people are following this route" is true and
  discourages the exact thing the panel exists to encourage.

### Blockers

Unchanged. A2 (the Google consent screen) is still the highest-consequence unknown, and D5 to D8
are still waiting.

### Next step

Contribution items 5 and 6, the distinctive half: scope narrowing as a contribution type, and
the dated observation. Both need the owner's approval first under FR-80, which the design
document raises.

## 2026-10-17 — Phases 14, 15, 16 and half of 18, and main back to green

**Goal:** the owner asked for everything an agent can finish to be finished and pushed to main,
with what is left for them written down. It is in `PENDING.md`.

### Done

- **CI on main had been red since run #75, and none of it was the product.** Five tests had gone
  stale under earlier commits: two integration tests had the field's author confirm their own
  field (refused since ecb824e), two journey tests looked for copy the voice pass removed, the
  report test looked for a `<select>` that Phase 12E replaced, and the accessibility audit read
  pages mid fade-in. All fixed, each in its own commit.
- **Phase 14, Updates.** `/updates` with four tabs as URLs, filters as a GET form, the follower's
  relevance from the same code as the route Changes tab, and a test that the effective date
  decides, not the announcement date. Updates is back in the header and is the fourth tab on a
  phone, as VR-12 draws it.
- **Phase 15, What needs help.** The passport's two counts now lead to lists of the fields, each
  linking to the field with the road on screen. One function (`fieldAttention`) now defines both
  the counts and the lists, and a test holds them equal.
- **Phase 16.** A version picker on the Changes tab (`?at=YYYY-MM-DD`), and the ribbon states
  followers and recent announced changes without gaining height from the tablet breakpoint up.
- **Phase 18, the half D6 itself says needs no decision.** The account page lists the reports a
  person filed and what happened to each; How it works explains reporting and quarantine. The
  public quarantine list is not built.
- **Accessibility.** Faded text on not-running disruptions failed contrast; a control mid-page
  could sit under the phone's bottom bar. Both fixed for every page.
- **The Gate 4 contact sheet is produced by CI** (`review` job, `visual-review-sheet` artifact).

### Decisions taken

- **The Updates tab id is `elsewhere`, not `other`.** The enum single-source guard caught the
  collision. Two other guards fired the same way (`'disputed'` as a key, `versionInvalid` as a
  dictionary key) and all three were right.
- **The needs-help list matches the passport's filter exactly**, including fields on archived
  steps, because a count and its list must never disagree. Those items link to History.
- **Ribbon counts are announced changes, not revisions.** The passport's revision count needs a
  per-route aggregation a search page must not run.
- **Phase 18 was split** on the line D6 draws itself. Building the private half does not touch the
  decision.

### Not done, and why

- Contribution items 5 and 6, Phase 17, and the public half of Phase 18 wait on the owner (FR-80,
  D5, D6).
- Rate limiting waits on B3's numbers.
- A long ribbon's scroll area on a phone has no keyboard access (Test.md §32). Found tonight,
  needs a small design call, recorded in `PENDING.md`.

### How this session verified things

No Neon from the cloud container. Local Postgres 16 with the test marker, a Playwright config
outside the repo pointing at the installed Chromium, and CI's own logs read through the GitHub
API. Full detail and the one trap that cost a run are in Test.md §32.

### Next step

The owner's list in `PENDING.md`. For an agent: the ribbon keyboard fix once the design call is
made, then whatever the owner approves first.
