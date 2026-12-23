# ভিনদেশী এক্সপ্রেস · Vindeshi Express

**Studying abroad becomes far easier when you can see the whole road before you take the first
step. That is what this builds.**

A student in Dhaka who wants to do a Master's in Germany has to solve about forty problems in a
particular order. Which documents, authenticated by whom. Whether the degree is recognised, and
who decides that. Which English test, taken where in Bangladesh, valid for how long. What counts
as proof of funds. Which embassy has jurisdiction, and how far ahead the appointment has to be
booked. Almost none of it is written down in one place, and the part that is written down goes
out of date quietly.

Vindeshi Express puts one such path on screen as a road, with every stage in order, and lets the
people who have already walked it keep the road accurate for the people behind them.

---

## How it works

Search `origin → destination → study level → intake`. Each way of getting there comes back as a
**ribbon**: the route compressed into a single band you can compare at a glance.

Open a ribbon and it unfolds into a **road**, the same route at full size, with every **step** in
sequence: documents, tests, admission, funding, visa, departure. Open a step and you get its
**fields**, which are the smallest thing anyone maintains. A field is one requirement, one
procedure, one contact, one address, one cost, one deadline, or one person's experience. Each
carries its own source, its own last-confirmed date, and its own history.

Sign in and you can **follow** a route. That gives you a private journey: the live public route,
plus your own progress, your own target dates, your own notes. Nobody else can see any of it. If
the public route changes while you are partway along it, you are shown what changed, where, and
whether it lands ahead of you or behind you. The **Updates** page collects those changes across
every route you follow, so you do not have to open each one to find out.

Anyone signed in can improve a route. Four actions, deliberately small: **add**, **update**,
**confirm** that something is still true, or **challenge** something that is not. Every one of
them writes a revision and keeps the previous value.

---

## What it looks like

Every route below is **research content on a disposable database, not published content**. These
are five real Bangladesh-origin Master's routes (Malaysia, the UK, Japan, Germany, Austria),
written from official sources to exercise the software against the kind of content it is actually
for. The production database holds zero routes and always has; see *Where the project stands*.

### The landing page

Pick a country and a level, or open a route from the chart. Every band sits on one scale of
months, so the long wait in the Germany route is visible before anything is opened.

Nothing here needs an account. Search, routes, steps, sources and safety signals are all readable
signed out. Signing in only unlocks contributing and private tracking.

![The Vindeshi Express landing page. A Bengali headline, one line that reads "Every step to study abroad from Bangladesh, and how long it takes", and a search with a country and a level. Below, a chart titled "How long each route takes" lists Austria, Germany, Japan, Malaysia and the United Kingdom with their flags. Each has a coloured band on a scale of months. Four are 9 to 11 months long and Germany is 36](docs/screenshots/landing.png)

### Ribbons

A ribbon is a whole route in one band: the same stages in the same order as its road, small enough
to compare several at once. A wider block takes longer. Colour and icon both name the kind of
stage, so nothing depends on colour alone.

![The Routes page, showing five routes on one scale of months. A key names seven kinds of stage: Documents, Tests, Admission, Funding, Visa, Departure and Other. Each row has a flag, a country, a length, a count of steps, the words "Experimental" and "Read with care", and an estimated fly window. Under the Germany band a note reads "Longest: Wait for appointment eligibility, about 27 months"](docs/screenshots/ribbon.png)

### The road

A route is a graph, not a list, so it draws as one. This is a part of the Germany route, where it
forks three ways: apply directly, apply through uni-assist, or get a VPD first. The three meet
again at university admission. Drag the field to follow the road, or zoom out to see all of it.

The road is a bundle of fine strands. They draw together at each stage and divide at a choice, and
from three months up a stage grows a root for every month it takes. The strands give when you touch
them and then settle back. The server draws the road at rest, so none of this is needed to read it,
and it stays still if your device asks for less motion.

To the right is the route's standing, stated plainly: experimental, no second contributor has
checked it, and nothing here has been checked by an authority.

![The route page for Bangladesh to Germany, with 18 stages and about 36 months. The road is a bundle of fine strands. It runs from stage 5, "Check which application channel your university uses", and splits under the label "Choose one" into stages 6, 7 and 8. They join again at stage 9, "University admission". A panel headed "About this route" shows who the route is for, a button to open stage 1, and a section headed "Before you rely on this route"](docs/screenshots/route-road.png)

### A field, and where it came from

Opening a stage keeps the road on screen and shows what is known about that stage beside it. Stage
14 is a twenty-seven-month wait for a consular appointment. That kind of fact decides whether a
route is possible at all, and it is hard to find written down. It also changes: this picture shows
the position in September 2026, and in November the embassy ended that waiting list and moved
applications to an online portal.

Inside, the information is grouped by **who is making the claim**. An official rule and somebody's
experience can never merge into one field or overwrite each other. Each one says what kind of
source it has and whether anyone has confirmed it.

![Stage 14, "Wait for appointment eligibility", open beside its road. The road shows a long bundle of dark red strands marked "about 27 months", with a small stem for each month. The panel links to the stages before and after it. Under "From official and institutional sources" it warns that the queue is separate from visa processing and is more than 27 months, says it applies to applicants from Bangladesh, and is marked "Official source" and "Not yet confirmed by anyone"](docs/screenshots/step-fields.png)

### Adding a route

A guide starts when somebody presses *Add a route*, and only then. It has three parts: the journey,
the stages and the name.

Programmes differ, so each stage says who needs it. An MOI letter can be another way to do IELTS. A
GRE can be for some programmes only. Anyone can rename a stage, move it, or add one that is not on
the list, and the road draws the branches from those answers. Nothing is ticked in advance.

A stage that fits none of the kinds can have its own. Its contributor names the kind, then picks an
icon and a colour from a short list. Any stage can say how long it takes, as one number or a range.

![The second part of the guide, headed "What are its stages?". Four stages are ticked. "Choose programmes" and "Take IELTS or a similar test" say "Everyone does this". "Get a medium of instruction (MOI) letter" says "Another way to do the stage above". "Take GRE or GMAT" says "Only some programmes need this"](docs/screenshots/add-route.png)

### On a phone

Most students arrive on a phone browser, so the phone gets its own layout rather than a squeezed
copy of the desktop one: tabs at the bottom, and a road that runs down the screen.

<img src="docs/screenshots/phone-route.png" alt="The same Germany route on a phone. The title, its length, its estimated fly window and its standing come first, then the ribbon, then a road running down the screen with numbered stages and a card for each. Tabs at the bottom read Explore, My journey, Updates and Sign in" width="360">

---

## Where the project stands

The application is built and tested end to end. Search, ribbons, roads, steps, fields, private
journeys, the contribution loop, change propagation, shadow comparison, the cross-route Updates
page, reporting and quarantine all work.

What does not exist yet is route content. The production database holds zero routes and always
has, because of a rule the whole project rests on:

> A fabricated route is worse than an empty platform. A reader cannot tell an invented route from
> a researched one, and the moment that difference stops being visible, nothing else here is
> worth anything.

So the seed content is researched by hand before launch, and until then the only routes that
exist live on a disposable database, label themselves as fixtures, and are removed by resetting
that database rather than by any delete path in the product. There is no admin delete button, and
that was a decision rather than an omission.

---

## What it refuses to be

- **Not an agency or a consultancy.** It submits nothing on anyone's behalf and takes no fee.
- **Not a document vault.** It never collects passports, transcripts, test certificates, bank
  statements, visa documents or admission letters. There is no upload endpoint anywhere in it, so
  there is nothing to leak.
- **Not a verifier.** It never verifies a user's claimed progress and never claims to have
  verified a route. It shows sources, dates and who said what, and lets you judge.
- **Not for sale.** No sponsorship, advertisement or payment can move a route up the results,
  raise its standing, change how a source is classified, or affect a moderation decision.
- **Not a scholarship finder, a ranking site, a social feed, or a booking service.**
- **Not built on AI.** The dependency list is six packages long and none of them is a model.

It also stores very little, says exactly what, and lets you leave. The privacy and terms pages
in the application are written from what the code actually does, and a test re-checks each claim against the
source on every commit. No OAuth tokens are kept, the email never reaches your session, there is
no name or photo column, and there is no upload path anywhere.

Closing your account erases your email, the link to your Google account, every session, and every
followed route with all of its progress, dates and notes. Your contributions stay, signed with a
handle that was generated and is not your name, because taking authorship out of a public record
other people depend on would damage the record without protecting you.

---

## The rules the code actually obeys

Every row below is enforced by something other than good intentions: a test, an ESLint boundary,
a Prisma client extension, or a Postgres trigger.

| Rule | How it is held |
|---|---|
| Shared knowledge is never destroyed | No delete path exists for routes, steps or fields for any normal user. Obsolete content is challenged and archived. Postgres triggers refuse `DELETE` even from psql. |
| Every edit keeps the old value | All revisioned writes go through one service. A raw `prisma.field.update()` anywhere else is refused at runtime and blocked at lint time. |
| Nobody owns a route | There is no owner check on any edit. The person who created a route has no rights over it that you do not have. |
| Private progress stays private | Journey queries take the session user id as a required argument, so a query that forgets to scope itself does not compile. |
| Progress never requires proof | Marking a step complete asks for nothing. There is no upload path to ask with. |
| An official rule and someone's experience never merge | They are different claim types, cannot overwrite one another, and are grouped separately on screen. |
| Silence is not safety | Nothing derives a safe or verified badge from an absence of reports. |
| Counts decide nothing on their own | Follower numbers, votes and report volume never automatically archive, rank, promote or trust anything. |
| Estimates are labelled as estimates | An expected departure window is a planning aid and is worded as one, never as a date you will fly. |
| The renderer knows nothing about routes | No country, destination or route may need bespoke artwork or special-cased code. Proved by a test: two routes with identical structure and different destinations must lay out to identical geometry, label text aside. |

---

## Built with

Next.js 15 and React 19 on the App Router, TypeScript in strict mode, Prisma against
Prisma Postgres, Auth.js for Google sign-in, Tailwind for styling, Vitest and Playwright for
tests, deployed on Vercel.

The route visuals are a data-driven SVG renderer built from hand-authored primitives, with no
chart library. A strand, a stage card, a mark and a band are drawn once each; every route in
existence is assembled from those.

Every colour, size and corner comes from one set of tokens in `src/app/globals.css`: a linen ground,
near-black actions and one coral accent. Text is set in Inter, headings in Playfair Display and the
Bengali in Mina. The site serves the fonts itself. A test measures the contrast of the text
and stage colours.

**The read path works with JavaScript switched off.** That is not a boast, it is the requirement:
a student in Dhaka on a slow connection is the person this is for. Search, ribbons, roads, steps,
fields, sources and history all render on the server and need no script to be read.

Nine client components exist, and the list is asserted by a test so that a tenth is a decision
rather than a drift. Two are the error pages, which Next requires to be client components. Two draw
the moving flowers behind the page. One lets you drag and zoom the road. One lets you reorder a list.
One marks the section you are in.
Two help with the forms: they show one part at a time, and open the box for your own words. Without
any of them the pages still read and the forms still send.

The same rule is why there is no analytics, no tracking and no error-reporting SDK. Server errors
are logged through Next's own `onRequestError` hook as structured JSON, so the digest a reader is
shown is the digest in the log, and nothing is sent to anybody.

---

## Running it

```bash
npm install
cp .env.example .env.local     # fill in DATABASE_URL, AUTH_SECRET and the Google client
npm run db:deploy              # apply migrations
npm run dev                    # http://localhost:3000
```

On Vercel the build applies new migrations to the live database first. If one fails, the build fails
and the live version stays. A preview build never changes a database that already holds tables.

```bash
npm run lint                   # eslint, including the database import boundary
npm run typecheck              # tsc --noEmit
npm run test                   # vitest: unit, architecture and invariant tests
npm run test:e2e               # playwright
npm run build                  # production build

npm run db:status              # is the linked branch up to date with prisma/migrations?
npm run db:objects             # tables, enum types and row counts
npm run db:studio              # inspect data

npm run admin:list             # who holds the safety role
npm run admin:grant -- --handle <handle>
npm run admin:revoke -- --handle <handle>
```

The safety role is granted from a workstation rather than from a page in the product. It gates
quarantine and report handling and nothing else. Ordinary contribution is outside its reach, and
no role can delete shared knowledge. A page that could grant it would be a page that can grant it
to anybody, for ever, reachable by whoever holds it that year.

One warning worth reading before you run anything that writes. Test writes are refused unless the
target database positively identifies itself as disposable, and the check fails closed: an
unreachable database counts as unknown, and unknown is not permission. Shared route knowledge is
deliberately undeletable, so a mistaken seed against production is not something an apology
undoes.

---

## Reading the repository

The written record is part of the project and is meant to be read, not skimmed:

| File | What is in it |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | The rules: vocabulary, the invariants listed above, conventions, and the argument behind each one |
| [`REQUIREMENTS.md`](REQUIREMENTS.md) | The frozen baseline: 81 functional requirements, 35 business rules, 47 recorded decisions |
| [`Phases.md`](Phases.md) | The plan, phase by phase, with exit criteria and the four pre-launch gates |
| [`Status.md`](Status.md) | A session log: what was done, what was decided, what is blocked |
| [`Test.md`](Test.md) | The test ledger, including the defects that no test caught and why |
| [`Visual References/`](Visual%20References/) | The mockups that define design intent |

Every behaviour traces to a requirement id. Every deliberate departure from a mockup is written
down together with the rule that forced it, because an unexplained difference is a defect and an
explained one is a decision.

---

## Licence

Licensed under the [GNU Affero General Public License v3.0](LICENSE) or later.

The AGPL is the right fit for a public good. You may use, study, change and share this freely.
If you run a modified version as a service that other people can reach, you have to publish your
changes too. In other words, this can be forked and improved by anybody, and it cannot be quietly
turned into a closed commercial study-abroad product.

Copyright © 2026 the Vindeshi Express contributors.

---

## Supporting it

The platform is free and stays free. No paid features, no premium routes, no paid rankings.

There is one voluntary support link in the footer and it is the only monetisation of any kind.
It changes nothing at all: the platform never sees a payment, and a supporter is indistinguishable
from a non-supporter to the system. Not by policy, but by construction, because no supporter flag
exists for anything to read.

<div align="center">
<br>
<sub><b>Every step before you fly.</b></sub>
</div>
