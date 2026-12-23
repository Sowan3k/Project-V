import type {
  ChallengeReason,
  ChangeSeverity,
  FieldApplicability,
  FieldCategory,
  FollowerChangeStance,
  JourneyStepStatus,
  LinkTrustClass,
  OwnKindIcon,
  OwnKindTone,
  ReportOutcome,
  ReportReason,
  SourceClass,
  RouteChangeKind,
  RouteLifecycleState,
  RouteMechanism,
  StepCategory,
  StepEdgeKind,
  StudyLevel,
} from '@/domain/enums'
import type {
  ChangeBearing,
  ChangeNote,
  DisruptionBearing,
  StepChangeMark,
} from '@/domain/changes'
import type { StageFit } from '@/domain/graph/compose'
import type { StarterStageId } from '@/domain/starter-stages'
import type { LinkCautionId } from '@/domain/links'
import type { AttentionReason, FieldGroupId, FieldSignalId, RouteCautionId } from '@/domain/trust'

/** A number of days in the unit a person would say it in. */
function lengthOf(days: number): { n: number; unit: string; words: string } {
  const [n, unit] =
    days < 14 ? [days, 'day'] : days < 60 ? [Math.round(days / 7), 'week'] : [Math.round(days / 30), 'month']
  return { n, unit, words: n === 1 ? `1 ${unit}` : `${n} ${unit}s` }
}

/**
 * English interface strings.
 *
 * Wording rules that are not negotiable here:
 *   - No "verified" claim anywhere. We are not an admission or immigration authority
 *     (CLAUDE.md §8.6, BR-20). Sources, freshness and maturity only.
 *   - Estimates read as estimates (invariant 16).
 *   - Self-reported aggregates say so (invariant 17).
 *
 * Enum label maps are typed as exhaustive Records, so adding an enum value in
 * src/domain/enums.ts fails typecheck until every locale supplies a label. Their keys are
 * intentionally unquoted — see the note in tests/architecture/enum-single-source.test.ts.
 */
export const en = {
  brand: {
    /** Bengali brand identity, English interface (CLAUDE.md §4). */
    nameBn: 'ভিনদেশী এক্সপ্রেস',
    nameEn: 'Vindeshi Express',
    /** Working candidate, not a frozen name — D-32, CLAUDE.md §11. */
    nameIsProvisional: true,
    tagline: 'Community-maintained routes for studying abroad',
  },

  common: {
    skipToContent: 'Skip to content',
    /** Accessible names for the landmarks a screen-reader user navigates between. */
    primaryNavigation: 'Primary',
  },

  /**
   * Primary navigation — Phase 12B.
   *
   * Two items, because two pages exist. VR-01, VR-03 and VR-04 show five; three of them
   * (Updates, Community, Resources) are pages this product does not have, and a nav link to
   * a page that does not exist is worse than an absent one. The mockups are binding on
   * arrangement, not on inventory.
   */
  nav: {
    home: 'Home',
    howItWorks: 'How it works',
    routes: 'Routes',
    myJourney: 'My journey',
    /**
     * Shown only to an administrator — Phase 12E, audit F12.
     *
     * "Moderation", not "Admin": §23.3 confines the role to safety, disputes, abuse and
     * annual maintenance, and there is deliberately no approval queue for it to sit at the
     * head of. "Admin" would suggest it runs the platform; it does not, and ordinary
     * contribution is outside its reach entirely.
     */
    moderation: 'Moderation',

    // ── The phone's bottom bar — Phase 12F, VR-12 and VR-13 ──────────────────────
    //
    // "Explore" rather than "Routes", which is the mockups' own word for this tab and the
    // better one on a phone: the header link names the noun you are going to, the bottom tab
    // names what you are about to do.
    //
    // Phase 14 added the fourth tab VR-12 draws. It had been left out because there was no
    // cross-route updates page for it to lead to; now there is one.
    explore: 'Explore',
    updates: 'Updates',
    account: 'Account',
    phoneNavigation: 'Main sections',
  },

  /**
   * What a browser tab, a shared link and a search result say — Phase 12.
   *
   * The description is the product's own one-line answer, not the Phase 0 placeholder that
   * stood here until now ("This platform is being built"), which was still being served to
   * every link preview months after the platform stopped being under construction.
   */
  meta: {
    description:
      'Compare the ways to reach an overseas study destination, open a route to understand every step, and privately follow it as your own journey. Community maintained, free, and no document upload.',
    searchTitle: 'Routes',
    journeysTitle: 'My journeys',
    signInTitle: 'Sign in',
    newRouteTitle: 'Add a route',
    routeChanges: (route: string) => `What has changed — ${route}`,
    routeHistory: (route: string) => `History — ${route}`,
    routeJourney: (route: string) => `My journey — ${route}`,
    updatesTitle: 'Updates',
  },

  notFound: {
    title: 'This page does not exist',
    body: 'Check the address, or start from the list of routes.',
  },

  footer: {
    notAnAgency:
      'Vindeshi Express is not an education agency, consultancy or application service.',
    privacy: 'Privacy',
    terms: 'Terms',
    /** "Support", never "Donate" (CLAUDE.md §10.1). What it does not change is on the terms page. */
    support: 'Support',
    supportOpensExternal: 'Vindeshi Express (opens gumroad.com in a new tab)',
    pauseGround: 'Pause background',
    playGround: 'Play background',
  },

  /**
   * The four kinds of connection between stages — Phase 12E, FR-57, D-37, §40.3.
   *
   * ═══════════════════════════════════════════════════════════════════════════════════════
   * **These words are the feature.** The schema calls them `sequential`, `optional_branch`,
   * `alternative` and `rejoin`, which is exactly right for the schema and useless to the
   * person maintaining a route. A student who knows the APS certificate must be done before
   * the visa appointment, and that a blocked account and a scholarship letter are two ways of
   * proving finance, is describing `sequential` and `alternative` — and would never find them
   * under those names.
   *
   * Each carries an explainer because these are genuinely different claims about the world,
   * and choosing the wrong one changes what the road tells the next reader. The explainers are
   * written as the contributor's own test — "is that true of this route?" — not as
   * definitions of graph terms.
   *
   * Note what is absent: there is no "parallel" kind, and there must not be one. Two stages
   * happen at the same time when their TIMING overlaps, never because an edge says so
   * (§20.2, §20.3, invariant 22). `timingExplainer` below is where that is said to the person
   * who needs to know it.
   */
  stepEdgeKind: {
    sequential: {
      label: 'Then',
      explainer: 'The later step starts when the earlier one is done.',
    },
    optional_branch: {
      label: 'Optional',
      explainer: 'Some people do this and some skip it.',
    },
    alternative: {
      label: 'One of these',
      explainer: 'Another way to do the same thing. You do one, not both.',
    },
    rejoin: {
      label: 'Paths meet',
      explainer: 'Different paths come back together at the later step.',
    },
  } satisfies Record<StepEdgeKind, { label: string; explainer: string }>,

  /**
   * Maintaining the shape of a road — Phase 12E, audit F6.
   *
   * Plain verbs throughout. "Remove this connection", not "archive this edge"; "Take this
   * stage off the road", not "set archivedAt". The notes beside the destructive-sounding ones
   * say what actually happens, because "remove" reads as deletion and nothing here deletes
   * (FR-21, FR-45, BR-15, invariant 4).
   */
  structure: {
    maintainLede:
      'Anyone signed in can correct the shape of a route. Every change keeps the earlier version, nothing is deleted, and nothing waits for approval.',

    reviseRoute: 'Rename this route',
    routeTitle: 'Route name',
    routeSummary: 'What it covers',

    reviseStep: 'Correct this step',
    stepLabel: 'Step name',
    stepCategory: 'Kind of step',
    earliestStart: 'Earliest start, in days from the beginning',
    /** Overlapping times are the only way a route says two steps happen together (§20.2). */
    timingExplainer: 'Steps whose times overlap are drawn side by side, as work done at the same time.',

    connectSteps: 'Connect two steps',
    connections: 'Connections between steps',
    connectionKind: 'How are they connected?',
    fromStep: 'Earlier step',
    toStep: 'Later step',
    connect: 'Connect them',
    removeConnection: 'Remove this connection',
    restoreConnection: 'Put this connection back',

    archiveStep: 'Take this step off the route',
    restoreStep: 'Put this step back',
    archiveStepNote: 'It stays in the history and can be put back. Anyone following this route keeps their progress.',
    restoreStepNote: 'It returns to the route with everything it had.',
    archivedNote: 'off the route',

    archiveField: 'Take this information off the route',
    restoreField: 'Put this information back',
    archiveFieldNote: 'It stays in the history and can be put back.',

    reason: 'Why? (optional)',
    save: 'Save change',

    /** What the next addition would complete. Never worded as an error (§7.3). */
    unfinishedTitle: 'Not finished yet',
    unfinished: {
      orphan_step: 'Not connected to anything',
      unreachable_step: 'Nothing leads to',
      no_start: 'No step starts this route',
      dangling_rejoin: 'Paths should meet here, but only one arrives',
    },
    connectionTo: 'to',
  },

  studyLevel: {
    bachelors: "Bachelor's",
    masters: "Master's",
    phd: 'PhD',
    other: 'Other level',
  } satisfies Record<StudyLevel, string>,

  routeMechanism: {
    direct_admission: 'Direct admission',
    government_scholarship: 'Government scholarship',
    university_scholarship: 'University scholarship',
    other_mechanism: 'Other route type',
  } satisfies Record<RouteMechanism, string>,

  stepCategory: {
    documents_preparation: 'Documents and preparation',
    language_testing: 'Language and testing',
    admission_university: 'Admission and university',
    funding_scholarship: 'Funding and scholarship',
    immigration_visa: 'Immigration and visa',
    travel_departure: 'Travel and departure',
    other_stage: 'Something else',
  } satisfies Record<StepCategory, string>,

  /**
   * The same six categories in one or two words — Phase 12D.
   *
   * Not a second vocabulary: these are the *same* categories, named for places where the full
   * form does not fit. A step card on the road is about 130 units wide for its text, and
   * "Documents and preparation" truncates to "Documents and pre…" — which is worse than a
   * short name, because a reader cannot tell whether the label was cut or the step is
   * genuinely called that.
   *
   * The full names stay everywhere there is room, and stay the accessible name in the
   * renderer's `<title>`, so nothing is lost to a screen reader.
   */
  stepCategoryShort: {
    documents_preparation: 'Documents',
    language_testing: 'Tests',
    admission_university: 'Admission',
    funding_scholarship: 'Funding',
    immigration_visa: 'Visa',
    travel_departure: 'Departure',
    other_stage: 'Other',
  } satisfies Record<StepCategory, string>,

  /**
   * How this works — Phase 12J.
   *
   * Reference for somebody who has already looked at a route and is confused, not a sales
   * page. Wording rules that carry requirements rather than tone:
   *   - It never claims the platform checks anything (BR-20, invariant 12).
   *   - It states the limits in our own words rather than leaving a reader to discover them.
   *   - It contains no example route: an invented one is the single thing this platform
   *     cannot afford (§45, Gate 2, CLAUDE.md §10.2).
   */
  howItWorks: {
    title: 'How it works',
    lede: 'One route, drawn two ways: a band to compare, a road to follow.',
    bandTitle: 'The band',
    bandLede: (country: string, length: string) =>
      `Bangladesh to ${country}, ${length}. A wider block takes longer.`,
    longest: (step: string, length: string) => `Longest step: ${step}, ${length}`,
    keyTitle: 'Kinds of step',
    roadTitle: 'The road',
    roadLede: 'The same route, opened. Each step holds its papers, costs and deadlines.',
    openRoute: 'Open this route',
    sourcesTitle: 'Two kinds of information, never mixed',
    officialTitle: 'Official',
    officialBody: 'Published by a university, an embassy or a government. The source is named, and linked where its address is recorded.',
    communityTitle: 'Community',
    communityBody: 'Written by people who made the journey. Useful, but it is their experience.',
    limits:
      'Nothing here has been checked by an authority. The absence of a warning is not evidence that a fact is right. Confirm it at the official source.',
    contributingTitle: 'When something is wrong',
    actions: [
      { label: 'Still accurate', value: 'You checked, and nothing has changed.' },
      {
        label: 'Correct this',
        value: 'You know the right value. It appears at once, and the old value stays in the history.',
      },
      {
        label: 'Flag a problem',
        value: 'You know it is wrong, but not what is right. The value stays and is marked for review.',
      },
      {
        label: 'Report as unsafe',
        value: 'It is dangerous: a scam, a phishing link, or a private person’s details.',
      },
    ],
    safetyTitle: 'If something is dangerous',
    safetyLede: 'Report it from the item it is on. An administrator reads every report.',
    safetyMore: 'What happens to a report',
  },

  landing: {
    headlineBn: 'বিদেশে পড়াশোনার পথ খুঁজুন',
    headline: 'Every step to study abroad from Bangladesh, and how long it takes.',
    country: 'Study in',
    anyCountry: 'Any country',
    anyLevel: 'Any level',
    findMyRoute: 'Find a route',
    chartTitle: 'How long each route takes',
    chartUnit: 'Estimated months from the first step',
    tickStart: 'Start',
    lengthUnknown: 'Length not recorded',
    allRoutes: (n: number) => `All ${n} routes`,
    steps: [
      'Choose a country.',
      'Open a route to see each step, its cost and its source.',
      'Sign in only to save your progress or correct a step.',
    ],
  },

  search: {
    title: 'Routes',
    filtersLabel: 'Filter routes',
    keyLabel: 'Kinds of stage',
    origin: 'From',
    destination: 'To',
    studyLevel: 'Level',
    intake: 'Intake',
    mechanism: 'Type',
    any: 'Any',
    submit: 'Search',
    reset: 'Clear',
    resultCount: (n: number) => (n === 1 ? '1 route' : `${n} routes`),

    fieldLabel: 'Routes on one time axis',
    axisLabel: 'Months from the start',
    scaleLabel: 'Time scale',
    scale: { fit: 'Fit', quarters: 'Quarters', months: 'Months' },
    sortLabel: 'Sort',
    /** A page can only put its own rows in order, so with more than one page it says so. */
    sortPageLabel: 'Sort this page',
    sort: { newest: 'Newest', shortest: 'Shortest', longest: 'Longest', country: 'Country A to Z' },
    moreFilters: 'More options',
    moveRow: (title: string) => `Move ${title}`,
    moveRowHint: 'Drag, or use the up and down arrow keys',
    longestStage: (label: string, duration: string) => `Longest: ${label}, ${duration}`,
    /** Two months and the word "Est.", always. The full caveat is on the page once. */
    flyWindowShort: (from: string, to: string) => `Est. fly window ${from} to ${to}`,
    flyWindowCaveat: 'Fly windows are estimates from each route’s own timing, not a guarantee.',
    partialTiming: 'Some stages have no timing yet',

    emptyTitle: 'No routes match',
    emptyTitleNoFilters: 'No routes yet',
    showAll: 'Show all routes',
    withoutFilter: (filter: string, count: string) => `Remove ${filter} (${count})`,

    pagination: 'Pages of routes',
    pageOf: (page: number, total: number) => `Page ${page} of ${total}`,
    firstPage: 'First',
    previousPage: 'Previous',
    nextPage: 'Next',
    lastPage: 'Last',
  },

  route: {
    start: 'Start of the route',
    destination: 'Departure',
    stepAdded: 'New',
    stepArchived: 'Archived',
    stepDisrupted: 'Temporary disruption affects this step',
    stepChanged: 'Changed',
    previousRoute: 'Previous route',
    selectedStep: 'Selected step',
    timingUnknown: 'Timing not recorded',
    routeRelationships: {
      alternative: 'Choose one',
      optional: 'Only if it applies to you',
      parallel: 'Do these at the same time',
    },
    tabOverview: 'Route',
    tabHistory: 'History',
    tabsLabel: 'Route views',
    /*
     * Where to begin, 2026-09-07.
     *
     * The owner noticed that every page described the system and none of them told a reader
     * what to do. The only instruction near the road was "Select a step to see the information
     * inside it", which describes a control rather than guiding anybody.
     *
     * "Start here" is deliberately plain. It names a stage rather than an interaction, and it
     * promises nothing about the route: the duration beside it is the route's own stored
     * estimate, shown the same way it is shown everywhere else.
     */
    startHereTitle: 'Start here',
    roadLabel: 'The full road',
    steps: 'Steps',
    stepCount: (n: number) => (n === 1 ? '1 step' : `${n} steps`),
    // Phase 16, FR-10. Stated on the ribbon; never a reason for its position in the list.
    ribbonFollowers: (n: number) => `${n} following`,
    ribbonRecentChanges: (n: number, days: number) =>
      n === 1 ? `1 change in ${days} days` : `${n} changes in ${days} days`,

    /**
     * Labels for the route header's stat band — Phase 12D, VR-04/VR-05.
     *
     * `followersLabel` is the one that has to be exactly right. §26 and invariant 17: a
     * follower count says how many people are tracking this route privately, and nothing
     * whatever about whether any of them succeeded. "Following privately" rather than
     * "students" or "users on this route" keeps both facts in the label — the number is
     * people, and their progress is not ours to describe.
     */
    /** The header panel is a landmark; it needs a name a screen reader can skip by. */
    factsLabel: 'About this route',
    betweenCountries: (from: string, to: string) => `${from} to ${to}`,
    stageCount: (n: number) => (n === 1 ? '1 stage' : `${n} stages`),
    checkFirst: 'What to check first',
    viewLabel: 'View',
    viewMap: 'Map',
    viewTable: 'Table',
    readMore: 'Read more',
    whoFor: 'Who it is for',
    openFirstStage: 'Open stage 1',
    stagePosition: (n: number, total: number) => `Stage ${n} of ${total}`,
    previousStage: 'Previous stage',
    nextStage: 'Next stage',
    comesAfter: 'Comes after',
    leadsTo: 'Leads to',
    moreAboutField: 'More',
    editTitle: 'Edit this route',
    /** The table view of the same stages. */
    table: {
      number: 'No.',
      stage: 'Stage',
      category: 'Kind',
      time: 'Time',
      start: 'Starts',
      official: 'Official facts',
      startDay: (n: number) => `Day ${n}`,
      notRecorded: 'Not recorded',
      move: (stage: string) => `Move ${stage}`,
      sortBy: 'Sort by',
      none: 'None',
      caption: 'Every stage of this route',
    },
    /** One or two words before a short official fact on the zoomed-in map. */
    factLabel: {
      cost: 'Cost',
      deadline: 'Deadline',
      duration: 'Time',
      document: 'Documents',
      requirement: 'Needed',
    },
    flyWindowShort: (from: string, to: string) => `${from} – ${to}`,
    openStep: 'Open this step',
    noSteps: 'This route has no steps yet.',
    noFields: 'No information has been added to this step yet.',
    history: 'Route history',
    /**
     * What a revision was made to — Phase 12H.
     *
     * The ledger used to print the union member itself, uppercased, so a reader saw FIELD and
     * had to work out what it meant. These are the same three things in words a student reads.
     */
    historyKind: {
      route: 'Route details',
      step: 'Stage',
      field: 'Information',
    },
    historyEmpty: 'No changes recorded yet.',
    historyLede: 'Every earlier value is kept.',
    historyFull: 'Show all',
    source: 'Source',
    lastConfirmed: 'Last confirmed',
    neverConfirmed: 'Not yet confirmed by anyone',
    fieldCount: (n: number) => (n === 0 ? 'no information yet' : n === 1 ? '1 item' : `${n} items`),
    revisionCount: (n: number) => (n === 1 ? '1 version' : `${n} versions`),
    duration: 'Typical duration',
    days: (n: number) => (n === 1 ? '1 day' : `${n} days`),
    /**
     * The short form that fits on a step card on the road — Phase 12C, VR-04.
     *
     * Rounded to the largest unit that still says something useful, because a card has room
     * for three words and "about 6 weeks" is more use at a glance than "43 days".
     *
     * **"about", always.** Invariant 16 and BR-18: a duration is a planning aid, never a
     * promise, and a bare "6 weeks" on a road reads as a commitment the platform is in no
     * position to make. The long form beside the field keeps the exact number.
     */
    /** A second length makes it a range: "2 to 4 months", or "3 weeks to 2 months". */
    durationShort: (days: number, longest?: number | null) => {
      const from = lengthOf(days)
      const to = lengthOf(longest ?? days)
      if (from.words === to.words) return `about ${from.words}`
      return from.unit === to.unit ? `${from.n} to ${to.words}` : `${from.words} to ${to.words}`
    },
    startsAfter: (n: number) => `Can start about day ${n}`,
    startsAfterShort: (n: number) =>
      n < 16 ? 'from the start' : `from month ${Math.round(n / 30.4) + 1}`,
    deadline: 'Deadline',
  },

  field: {
    label: 'Route, scrolls in both directions',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit the whole route',
    close: 'Back to the route',
  },

  flyWindow: {
    label: 'Expected fly window',
    /** Never a date. Wording is deliberate — this is a planning aid, not a promise (BR-18). */
    value: (from: string, to: string) => `Roughly ${from} to ${to}`,
    estimate: 'An estimate from this route’s own timing, not a guarantee.',
    inline: (from: string, to: string) => `Expected fly window (estimate): ${from} to ${to}`,
    partial: 'Some steps have no timing yet, so the real journey is likely longer.',
    unknown: 'Not enough timing information yet',
    months: (n: number) => (n === 1 ? 'about 1 month' : `about ${n} months`),
  },

  notPublished: {
    title: 'This route is not available',
    body: 'It may have been archived, merged into another route, or never existed.',
  },

  fieldCategory: {
    requirement: 'Rule or requirement',
    procedure: 'Procedure',
    document: 'Document',
    contact: 'Contact',
    address: 'Address or location',
    link: 'Link or source',
    cost: 'Cost or fee',
    deadline: 'Deadline or date',
    duration: 'Duration or waiting time',
    community_experience: 'Community experience',
    warning: 'Warning or dependency',
    other_information: 'Something else',
  } satisfies Record<FieldCategory, string>,

  /**
   * Applicability labels — FR-81.
   *
   * Phrased as what changes if the reader changes something, because that is the question a
   * student actually has. "Programme-specific" is accurate but abstract; "applies to this
   * programme only" tells them the requirement does not follow them elsewhere.
   */
  applicability: {
    route_wide: 'Applies to this whole route',
    origin_specific: 'Applies to applicants from this country',
    application_channel: 'Depends on the application channel',
    institution: 'Applies to this university only',
    programme: 'Applies to this programme only',
    intake: 'Depends on the intake',
  } satisfies Record<FieldApplicability, string>,

  sourceClass: {
    official: 'Official source',
    institutional_public: 'Institutional public source',
    community_confirmed: 'Community confirmed',
    community_submission: 'Community submission',
    disputed_under_review: 'Disputed',
  } satisfies Record<SourceClass, string>,

  /**
   * The trust surface — Phase 6.
   *
   * Every label here is deliberately static, with no interpolation. Counts and dates are
   * composed at the render site from labels that already exist, which keeps each map an
   * exhaustive `Record` — so adding a signal in src/domain/trust.ts fails typecheck until
   * every locale has words for it, rather than silently rendering an id to a reader.
   *
   * Wording rules, non-negotiable:
   *   - Nothing claims anything is verified, safe or checked (BR-20, invariant 12).
   *   - A caution says what is true, not what to feel.
   */
  trust: {
    /** Field-level signals. Order of appearance is decided by src/domain/trust.ts. */
    fieldSignal: {
      source_disputed: 'Disputed, under review',
      history_forked: 'Contested: two contributors corrected this from the same starting point',
      open_challenge: 'Challenged: somebody says this needs review, and no correction has been made yet',
      withheld: 'Withheld: reported, and hidden by an administrator while it is reviewed',
      unverified_submission: 'Community submission, not corroborated by anyone else',
      past_expiry: 'Past the expiry date given for it',
      not_yet_effective: 'Not in effect yet',
      review_due: 'Due for review',
      narrow_scope: 'Applies only to',
      scope_not_stated: 'Scope not stated',
      changed_recently: 'Changed recently',
      never_confirmed: 'Not yet confirmed by anyone',
    } satisfies Record<FieldSignalId, string>,

    /**
     * Group headings. Official requirements and community experience sit in separate,
     * labelled regions rather than being told apart by a badge colour (FR-54, invariant 11).
     */
    fieldGroup: {
      group_disputed: {
        title: 'Disputed information',
        note: 'Contributors do not agree. Treat it as unsettled.',
      },
      group_official: {
        title: 'From official and institutional sources',
        note: 'Rules change. Check the source and its date.',
      },
      group_community: {
        title: 'From the community',
        note: 'Personal experience, not an official rule.',
      },
    } satisfies Record<FieldGroupId, { title: string; note: string }>,

    /** Route-level cautions — FR-11, FR-74. */
    routeCaution: {
      lifecycle_not_established: 'This route has not reached established standing yet',
      no_information: 'This route has steps but no information inside them yet',
      disputed_information: 'Some information on this route is disputed or contested',
      information_needs_review: 'Some information is past the review date given for it',
      content_quarantined: 'Something on this route has been reported and withheld while it is reviewed',
      no_confirmations: 'Nobody has confirmed any of this information yet',
      single_contributor: 'No second contributor has checked this route yet',
    } satisfies Record<RouteCautionId, string>,

    linkCaution: {
      link_quarantined: 'Quarantined. This link is not opened from here',
      unparseable: 'This address cannot be read, so we cannot tell you where it goes',
      unsupported_scheme: 'Not an ordinary web address, so it is not opened from here',
      insecure_scheme: 'Not a secure (https) address',
      embedded_credentials: 'This address is written to look like one site and goes to another',
      ip_address_host: 'Goes to a numeric address rather than a named site',
      punycode_host: 'This domain name may be imitating another one',
      known_shortener: 'A shortened link. The real destination is hidden',
      not_corroborated: 'Submitted by a community member and not corroborated',
    } satisfies Record<LinkCautionId, string>,

    /**
     * What we recognise about a domain — never a claim about the content behind it. We are
     * not an admission or immigration authority (BR-20).
     */
    linkTrust: {
      trusted: 'Recognised official domain',
      community_submitted: 'Community-submitted link',
      quarantined: 'Quarantined link',
    } satisfies Record<LinkTrustClass, string>,

    /** Whom a narrower claim covers, as a plain line under it. */
    scopeNote: {
      origin_specific: (country: string) => `For applicants from ${country}`,
      institution: 'For this university only',
      programme: 'For this programme only',
      intake: 'Depends on the intake',
      application_channel: 'Depends on how you apply',
    },
    cautionLabel: 'Read with care',
    goesTo: 'Goes to',
    fullAddress: 'Full address',
    noSourceLink: 'No link recorded for this source.',
    opensExternally: 'Opens an external site in a new tab',

    passport: {
      readWithCare: 'Before you rely on this route',
      standing: 'Standing',
      sources: 'Information',
      official: (n: number) => `${n} official`,
      community: (n: number) => `${n} from the community`,
      disputedShort: (n: number) => `${n} disputed`,
      confirmedLabel: 'Confirmed by a reader',
      confirmedOf: (n: number, total: number) => (n === 0 ? 'None yet' : `${n} of ${total}`),
      reviewLabel: 'Past review date',
      contestedLabel: 'Disputed or contested',
      contributors: (n: number) =>
        n === 0 ? 'No named contributors' : n === 1 ? '1 contributor' : `${n} contributors`,
      /** Phase 15. The counts lead to the fields they count. */
      seeWhich: 'See which fields',
      recentChanges: (n: number, days: number) =>
        n === 1 ? `1 change in the last ${days} days` : `${n} changes in the last ${days} days`,
      /**
       * FR-41 and invariant 17, in the wording itself. §26 is explicit that the copy reads
       * "116 users marked this journey completed" and never "116 verified visas" — we do not
       * check, and the sentence must not imply that we did.
       */
      followers: (n: number) =>
        n === 0 ? 'Nobody is following this route yet' : n === 1 ? '1 person is following this route' : `${n} people are following this route`,
      selfReportedCompletions: (n: number) =>
        n === 1
          ? '1 user marked this journey completed'
          : `${n} users marked this journey completed`,
      selfReportedNote: 'Self-reported by followers. Nobody checked, and nobody was asked to prove anything.',
      firstPublished: 'First published',
      lastChanged: 'Last changed',
      lastConfirmed: 'Last confirmed',
      never: 'Never',
      moreDetail: 'Dates and activity',
      /**
       * Invariant 12, said out loud (BR-04, D-19). The most dangerous reading of a clean
       * page is "nothing is flagged, so this is fine". This paragraph exists to deny it.
       */
      noVerificationClaim:
        'Nothing here has been checked by an authority. Confirm anything that matters against its official source.',
    },
  },

  /**
   * My Journey — Phase 7. FR-23, FR-24, FR-26, FR-41.
   *
   * The wording carries two guarantees the code cannot: that this is private, and that
   * nothing here is checked by anyone.
   */
  journey: {
    tab: 'My journey',
    title: 'My journey',
    indexTitle: 'My journeys',
    indexEmpty: 'You are not following a route.',
    findRoute: 'Find a route',
    privateBadge: 'Private to you',
    privateExplainer: 'Only you can see your progress, dates and notes. You are never asked for a document.',
    follow: 'Follow this route',
    unfollow: 'Stop following',
    unfollowNote: 'Your notes and dates are kept.',
    resume: 'Follow again',
    resumed: 'Your earlier progress is saved.',
    deleteSummary: 'Delete this journey',
    deletePermanently: 'Delete permanently',
    deleteExplainer: 'Erases your progress, dates, notes and tasks for this route. This cannot be undone.',
    signInToFollow: 'Sign in to follow this route and record your progress.',
    overall: (done: number, total: number) => `${done} of ${total} stages done`,
    next: 'Next',
    openStage: 'Open this stage',
    stagesTitle: 'Stages',
    stageOf: (n: number, total: number) => `Stage ${n} of ${total}`,
    previousStage: 'Previous stage',
    nextStage: 'Next stage',
    closeStage: 'Close stage',
    stageNeeds: 'What this stage needs',
    targetOn: (date: string) => `Target ${date}`,
    nothingLeft: 'No stages left',
    routeChanged: 'The stages of this route have changed since you started.',
    seeChanges: 'See what changed',
    manage: 'Manage this journey',
    status: 'Status',
    targetDate: 'Target date',
    actualDate: 'Completed on',
    privateNote: 'Private note',
    save: 'Save',
    markCompleted: 'Mark this journey completed',
    unmarkCompleted: 'Not completed after all',
    completedNote: 'You marked this journey completed. The platform does not verify it.',
    tasksTitle: 'Your tasks',
    newTask: 'New task',
    addTask: 'Add',
    removeTask: 'Remove',
  },
  account: {
    title: 'Your account',

    whatWeKeepTitle: 'What is stored',
    keepsHandleLabel: 'Handle',
    keepsHandle: 'Generated. Never your name or anything from your Google profile.',
    keepsEmailLabel: 'Email',
    keepsEmail: 'With your Google account identifier, used only to recognise you when you sign in. Never displayed.',
    keepsJourneysLabel: 'Journeys',
    keepsJourneys: 'The routes you follow, with each status, date, private note, task and answer about a change. Only you see them.',
    keepsContributionsLabel: 'Contributions',
    keepsContributions: 'Your edits, confirmations, challenges and reports, under your handle.',
    keepsNothingElse: 'No documents, passports, transcripts or bank statements. Nothing on this site accepts an upload.',

    // Phase 18, the half that needed no decision. Only the person who filed a report sees it.
    reportsTitle: 'Reports you filed',
    reportOpen: 'Waiting for a moderator',
    reportHandled: (date: string) => `Looked at on ${date}`,
    reportFiledOn: (date: string) => `Reported on ${date}`,

    viewPublicPage: 'View your public page',

    closeTitle: 'Close your account',
    closeLede: 'This cannot be undone. Signing in again starts a new account with no history.',
    closeDestroysTitle: 'Erased',
    closeDestroysEmail: 'Your email address and the link to your Google account.',
    closeDestroysSessions: 'Every session. You are signed out everywhere.',
    closeDestroysJourneys: 'Every journey: statuses, dates, notes and tasks.',
    closeKeepsTitle: 'Kept',
    closeKeepsContributions: 'Your contributions, under your generated handle, because other people rely on them.',
    closeConfirmationLabel: 'Type CLOSE to confirm',
    closeConfirmationPhrase: 'CLOSE',
    closeConfirmationMismatch: 'That did not match. Nothing has changed. Type CLOSE exactly.',
    closeButton: 'Close my account permanently',

  },

  /** The guide for somebody adding a route. It appears for nobody else. */
  length: {
    label: 'Usual length in days (optional)',
    from: 'Shortest or usual length, in days',
    between: 'to',
    to: 'Longest length, in days',
    hint: 'One number, or a range. For example 30 to 60.',
  },

  /** For anything the lists do not cover. The contributor names it and chooses how it looks. */
  own: {
    level: 'Which level?',
    levelHint: 'For example, a diploma or a language year.',
    mechanism: 'Which type?',
    mechanismHint: 'For example, an exchange or a transfer.',
    information: 'What is it about?',
    informationHint: 'For example, interview questions.',
    kind: 'What kind of stage is it?',
    kindHint: 'For example, a professional exam. It shows on the stage.',
    icon: 'Icon',
    tone: 'Colour',
    preview: 'It will look like this',
    icons: {
      icon_pin: 'Pin',
      icon_exam: 'Exam',
      icon_interview: 'Interview',
      icon_work: 'Work',
      icon_office: 'Office',
      icon_home: 'Home',
      icon_health: 'Health',
      icon_calendar: 'Calendar',
      icon_waiting: 'Waiting',
      icon_letter: 'Letter',
      icon_phone: 'Phone',
      icon_payment: 'Payment',
      icon_online: 'Online',
      icon_photo: 'Photo',
      icon_book: 'Book',
      icon_people: 'People',
    } satisfies Record<OwnKindIcon, string>,
    tones: {
      tone_brown: 'Brown',
      tone_plum: 'Plum',
      tone_navy: 'Navy',
      tone_olive: 'Olive',
      tone_gold: 'Gold',
      tone_grey: 'Grey',
    } satisfies Record<OwnKindTone, string>,
  },

  build: {
    progress: 'Steps to add a route',
    next: 'Continue',
    back: 'Back',
    outline: [
      'Say where the route goes.',
      'Choose its stages, and change them to fit.',
      'Add facts to each stage, with a link to the source.',
    ],
    parts: [
      {
        mark: 'Journey',
        title: 'Where does it go?',
        note: 'One route covers one country, one level and one way in.',
      },
      {
        mark: 'Stages',
        title: 'What are its stages?',
        note: 'Tick the ones this route needs. Rename them, move them, or add your own.',
      },
      {
        mark: 'Name',
        title: 'Name it and add it',
        note: 'Say what makes this route different from others to the same country.',
      },
    ],
    sameCountry: 'Choose a different country from the one you start in.',
    similarTitle: 'These routes already exist',
    similarNote: 'If one is yours, open it and improve it. If not, press Continue again.',
    titlePattern: '{level} in {country}',
    reviewTitle: 'Its stages',
    reviewNone: 'None yet. You can add them on the route.',

    starter: {
      choose: 'Choose programmes',
      papers: 'Prepare academic papers',
      test: 'Take IELTS or a similar test',
      moi: 'Get a medium of instruction (MOI) letter',
      'own-test': 'Take the university’s own test',
      'admission-test': 'Take GRE or GMAT',
      certificate: 'Get a professional certificate',
      apply: 'Apply to the university',
      scholarship: 'Apply for a scholarship',
      offer: 'Get the admission letter',
      funds: 'Show proof of funds',
      'visa-papers': 'Prepare visa papers',
      visa: 'Apply for the visa',
      travel: 'Book travel',
    } satisfies Record<StarterStageId, string>,
    fit: {
      everyone: 'Everyone does this',
      some: 'Only some programmes need this',
      instead: 'Another way to do the stage above',
    } satisfies Record<StageFit, string>,
    fitOf: (name: string) => `Who needs ${name}`,
    fitTitle: 'IELTS or MOI? A test only some need?',
    fitExample:
      'IELTS or MOI: tick both, put MOI under IELTS, and choose “Another way to do the stage above”. GRE for a few: choose “Only some programmes need this”.',
    startPlain: 'Start with one stage that everyone does. Then add the choices.',
    ownStage: 'Your own stage',
    addOwn: 'Add your own stage',
    edit: 'Change',
    editStage: (name: string) => `Change ${name}`,
    moveStage: (name: string) => `Move ${name}. Use the up and down arrow keys.`,
    stageName: 'Stage name',
    stageKind: 'Kind of stage',
    stageKindHint: 'It sets the colour and icon. For a new kind, choose “Something else”.',
    orderNote: 'They join in this order. You can change it later on the route.',

    guideTitle: 'Your route is live. Now add facts.',
    guideNote: 'Open a stage, write one thing a student must know, and link the official page.',
    guideEmpty: 'Your route is live. Now add its stages.',
    guideProgress: (done: number, total: number) =>
      `${done} of ${total} ${total === 1 ? 'stage has' : 'stages have'} a fact`,
    guideStage: (facts: number, timed: boolean) =>
      `${facts === 0 ? 'no facts' : facts === 1 ? '1 fact' : `${facts} facts`}${timed ? '' : ', no length'}`,
    guideNext: (stage: string) => `Next: ${stage}`,
    guideDone: 'Every stage has a fact. You can keep adding more at any time.',
    guideClose: 'Finish the guide',
    guideOpen: 'Guide me through this route',
    addWhat: 'What do you want to add?',
    addMore: 'The form has more kinds.',
    kinds: {
      requirement: 'A rule',
      cost: 'A cost',
      document: 'A document',
      deadline: 'A deadline',
      procedure: 'How to do it',
      community_experience: 'Your experience',
    } satisfies Partial<Record<FieldCategory, string>>,
    kindHelp: {
      requirement:
        'Write the rule as the office states it. Under “Who it applies to”, say if only some programmes ask for it, or if it covers the whole route.',
      cost: 'Give the amount and the currency, and say what it pays for.',
      document: 'Name the document, who issues it, and whether it needs attestation or translation.',
      deadline: 'Give the full date and what must be done by then.',
      procedure: 'Say what to do first, then next, in short steps.',
      community_experience: 'Say what happened and when. Leave out names and personal details.',
    } satisfies Partial<Record<FieldCategory, string>>,
    changeTitle: 'Change anything',
    changeNote: 'You can do this now or later. The older version always stays in the history.',
    change: {
      add: 'Add a stage, another way, or one only some need',
      stages: 'Rename a stage, set its length, or take it off',
      connect: 'Change how two stages are joined',
      name: 'Rename the route',
    },
    stageLength: 'This stage has no length yet. Add it under “Correct this step”.',
  },

  contribute: {
    /*
     * Example values, not labels — Phase 12G.
     *
     * These were literals in the JSX. Harmless-looking, and precisely the kind of string that
     * makes a second locale a rewrite rather than a new file: the country code example a
     * Bangladeshi reader recognises is not necessarily the one an English form would show, and
     * "2027 autumn" is an English intake convention with an ordering that does not survive
     * translation. CLAUDE.md §4 asks for i18n scaffolding from day one so Bangla can be added
     * without rework, and a literal in a component is exactly the rework.
     */
    intakeExample: '2027 autumn',

    signInToContribute: 'Sign in to edit this route',
    confirm: 'Still accurate',
    update: 'Correct this',
    challenge: 'Flag a problem',
    challengeExplainer: 'Use this when you know something is wrong but not what the right answer is.',
    value: 'Information',
    reason: 'Why are you changing it? (optional)',
    note: 'What is wrong? (optional)',
    challengeReason: 'Reason',
    saveUpdate: 'Save correction',
    updateLive: 'Goes live immediately. The old value stays in the history.',
    raiseChallenge: 'Flag it',

    currentTitle: 'Now',
    proposedValue: 'Correct value',
    sourceClass: 'Who says so?',
    sourceClassHint: 'Choose “Official source” only for something an authority publishes.',
    applicability: 'Who it applies to',
    applicabilityHint: 'Leave all of these empty if you are not sure.',
    sourceUrl: 'Link to the source (optional)',
    addField: 'Add information to this step',
    addFieldSubmit: 'Add this information',
    addStep: 'Add a step',
    addStepSubmit: 'Add this step',
    fieldCategory: 'Kind of information',
    stepLabel: 'Step name',
    stepCategory: 'Kind of step',
    place: 'Where does it go?',
    placeNone: 'Not connected yet',
    placeAfter: 'After, for everyone',
    placeSome: 'After, only if it applies',
    placeInstead: 'Another way to do',
    createRoute: 'Add a route',
    createRouteLede: 'It is published at once and marked experimental. Anyone signed in can improve it.',
    createRouteSignIn: 'Sign in to add a route.',
    chooseCountry: 'Choose a country',
    optional: '(optional)',
    routeTitle: 'Name of the route',
    routeSummary: 'Who it is for',
    from: 'From',
    to: 'To',
    publish: 'Add route',

    /** The prompt after a follower marks a step done (FR-42). */
    stillAccurate: 'Was this step still accurate?',
    yesAccurate: 'Yes, still accurate',
    somethingChanged: 'Something was different',
    contributorSince: (date: string) => `First edit on ${date}`,

    // Counts, never a score: §25 leaves reputation undecided.
    contributionsLabel: (n: number) => `${n} ${n === 1 ? 'edit' : 'edits'}`,
    confirmedByOthersLabel: (n: number) => `${n} ${n === 1 ? 'edit' : 'edits'} since confirmed by somebody else`,
    confirmationsGivenLabel: (n: number) =>
      `${n} ${n === 1 ? 'confirmation' : 'confirmations'} of other people’s information`,
    newContributor: 'No edits yet.',
    chooseOne: 'Choose one',
    valueHint: 'Do not include personal details.',
    stillAccurateOn: (date: string) => `Was this step still accurate on ${date}?`,
  },

  /**
   * Safety — Phase 9. FR-35, FR-36, FR-37, §23.
   *
   * Wording rules that carry requirements:
   *   - REPORT and CHALLENGE are named as the different things they are. "Flag a problem"
   *     means the information may be wrong; "Report" means it may be dangerous (§23.1).
   *   - A quarantine notice says what happened and why. Withholding without explanation is
   *     indistinguishable from a platform quietly editing what it shows.
   *   - Nothing claims content has been checked and found safe. An absence of reports means
   *     nothing (invariant 12, BR-04, D-19).
   */
  safety: {
    report: 'Report as unsafe',
    reportVsChallenge: 'If this is only wrong or out of date, use “Flag a problem” instead.',
    reportDetail: 'What did you see? (optional)',
    reportDetailHint: 'Do not paste personal details.',
    submitReport: 'Send report',

    // One sentence per reason keeps a wrong deadline from being filed as a report (§23.1).
    reportWhatTitle: 'What are you reporting?',
    reportReasonDetail: {
      phishing_or_scam:
        'A fake page or offer, or a request for money or details no real office would make.',
      adult_content: 'Explicit or otherwise inappropriate material.',
      malware_or_download:
        'A link that installs something, or downloads a file you did not ask for.',
      impersonation:
        'Somebody posing as an embassy, a university, an office or another person.',
      harassment_or_personal_information:
        'Abuse, or a private person’s number, address or documents published without their consent.',
      malicious_contact:
        'A phone number, email address or account listed here that is being used against people.',
      // "Selling something" rather than the obvious word for it: the invariant-13 guard
      // forbids advertising vocabulary anywhere in src/ and cannot tell a description of
      // what somebody is reporting from a feature we are building. The guard is right to be
      // blunt about that word; this reads the same to a reporter.
      spam: 'Selling something, or the same thing posted over and over.',
      other_serious_concern:
        'Something else dangerous. Say what it is below.',
    } satisfies Record<ReportReason, string>,
    /**
     * VR-11's "What happens next?", written as what happens rather than as a promise.
     *
     * The mockup's version ends "Issue Resolved — the community stays safe" and its rail
     * opens with "We review all reports and take action". Both are commitments with a volume
     * in them. What replaces them is the sequence itself, including the part that matters
     * most and is easiest to leave out: a person decides, and no number of reports decides
     * anything on its own (FR-71, invariant 14).
     */
    whatHappensTitle: 'What happens next',
    whatHappens: [
      {
        title: 'You send it',
        body: 'Nothing on the route changes yet, and nothing appears publicly. Your handle is not shown against the report anywhere a reader can see.',
      },
      {
        title: 'An administrator reads it',
        body: 'A person, not a rule. How many reports something has had never decides anything by itself, and neither does how quickly they arrived.',
      },
      {
        title: 'They may withhold it while they look',
        body: 'The value is hidden from the route and replaced by a notice saying it was withheld and why. Nothing is deleted, and restoring it is one action.',
      },
      {
        title: 'They record what they decided',
        body: 'What appears on the route is the state of the content: withheld, restored, or archived and kept in history. The report itself stays private.',
      },
    ],
    quarantineHowTitle: 'How withholding works',
    quarantineHow: [
      'Withholding hides one value from the route. The field, every version of it and the whole history are untouched.',
      'A reader sees that something was withheld and the reason given, rather than a blank. Hiding something without saying so reads as censorship.',
      'Restoring it is a single action, as soon as the concern turns out to be unfounded.',
      'Withholding one item says nothing about the rest of the route. Nothing on this platform has been checked by Vindeshi Express.',
    ],
    reportPrivate:
      'Reports are not shown publicly. What appears on the route is only the outcome: whether the content is withheld.',
    quarantinedTitle: 'Withheld pending review',
    quarantinedBody: 'An administrator has hidden this while it is checked. It is still in the history and can be restored.',
    quarantinedNoReason: 'No reason was recorded.',
    quarantineNote: 'Reason given',
    /** §42.5: containment, not a guarantee. Never claim the rest of the page has been vetted. */
    quarantineNotAGuarantee: 'This is containment, not a safety check of the rest of the route.',
    reportNotPublic: 'Reports are not shown publicly.',
  },

  reportOutcome: {
    no_action_needed: 'Looked at, nothing needed changing',
    content_corrected: 'Corrected',
    content_archived: 'Archived: removed from view, kept in history',
    content_removed: 'Removed permanently',
    quarantine_upheld: 'Left withheld',
  } satisfies Record<ReportOutcome, string>,

  /**
   * The administrator's queue — §23.2, §23.3.
   *
   * Wording rules that carry requirements:
   *   - Nothing here recommends an action or ranks by severity. Raw counts must never decide
   *     (FR-71, invariant 14), and the thresholds that would be needed are open (§11).
   *   - "Archived" and "removed" are named as the different things they are: one is
   *     reversible and stays in history, the other is permanent and reserved for abuse,
   *     legal and safety cases (FR-45, BR-15, invariant 4).
   */
  admin: {
    // The two queues are siblings, so each names the other (Phase 12M).
    tabsLabel: 'Moderation queues',
    title: 'Reported content',
    lede: 'Newest first. The list suggests nothing: the decision is yours. Withholding hides a value and deletes nothing.',
    empty: 'No open reports.',
    /** An absence of reports must not read as an all-clear (invariant 12, BR-04). */
    emptyNote: 'This does not mean the content has been checked.',
    content: 'Content',
    reports: 'Reports',
    decision: 'Decision',
    openReports: (n: number) => (n === 1 ? '1 report' : `${n} reports`),
    distinctReporters: (n: number) => (n === 1 ? 'from 1 person' : `from ${n} people`),
    source: 'Source',
    editedSinceReported: 'Edited after the first report',
    withheldSince: (when: string) => `Withheld since ${when}`,
    quarantine: 'Withhold',
    quarantineReason: 'Reason shown to readers',
    changeReason: 'Change the reason',
    release: 'Restore',
    outcome: 'Outcome',
    outcomeNote: 'Reason, kept on record',
    recordDecision: 'Record decision',

    // ── Phase 11: route maintenance (FR-46, §19.2) ──────────────────────────────
    routesTitle: 'Route maintenance',
    routesLede:
      'Oldest first, never by followers or flags. Raising a route’s standing is a judgement, recorded with your name.',
    routesEmpty: 'No routes yet.',
    duplicatesTitle: 'Duplicate flags',
    allRoutes: 'All routes',
    route: 'Route',
    stages: 'Stages',
    standing: 'Standing',
    lastChange: 'Last change',
    manage: 'Manage',
    flaggedRoutes: 'Routes',
    flagNote: 'Note',
    flaggedBy: 'Flagged by',
    mergedInto: (title: string) => `Merged into ${title}`,
    mergeInto: 'Merge into',
    mergePick: 'Choose a route',
    mergeSubmit: 'Merge',
    mergeNote: 'Reason, kept on record',
    mergeExplainer:
      'Readers go to the chosen route. Nothing is deleted, and the merge can be undone.',
    /**
     * Named beside a candidate, never used to hide it: whether a different mechanism means a
     * different route is for the person deciding (§40.1, §40.4, src/domain/merge.ts).
     */
    mergeCaution: {
      differing_mechanism: 'different funding route',
      differing_intake: 'different intake',
    },
    unmergeSubmit: 'Undo this merge',
    notDuplicate: 'Close flag',
    setState: 'Set standing',
    stateNote: 'Reason, kept on record',
    runReview: 'Run the periodic review',
    runReviewHint:
      'Lowers standing where a route’s own record says so. It never promotes or archives.',
  },

  /**
   * Change propagation, shadow route and disruptions — Phase 10.
   *
   * Wording rules specific to this section:
   *   - A change **never** tells somebody their completed step is wrong. It says what changed
   *     and when it took effect, and lets them judge (FR-30, BR-17, §41.3).
   *   - Severity words read as meaning-to-the-reader, which is how §41.2 defines them, rather
   *     than as an alarm scale.
   *   - Nothing here promises an alert, a notification or a subscription. In-product
   *     visibility is the first-release mechanism (CLAUDE.md §8.6, §35).
   */
  changes: {
    tab: 'Changes',
    title: 'What has changed',
    nothingYet: 'Nothing has changed on this route yet.',
    /** The answer in one sentence: "1 stage moved, 2 retimed since 5 September 2026." */
    scale: (
      n: {
        readonly added: number
        readonly archived: number
        readonly reordered: number
        readonly relabelled: number
        readonly retimed: number
        readonly fields: number
        readonly rewired: boolean
      },
      since: string,
    ) => {
      const stages = (
        [
          [n.reordered, 'moved'],
          [n.added, 'added'],
          [n.archived, 'taken off'],
          [n.relabelled, 'renamed'],
          [n.retimed, 'retimed'],
        ] as const
      )
        .filter(([count]) => count > 0)
        .map(([count, what], i) => `${count}${i > 0 ? '' : count === 1 ? ' stage' : ' stages'} ${what}`)
      const parts = [
        ...stages,
        ...(stages.length === 0 && n.rewired ? ['The order of stages changed'] : []),
        ...(n.fields > 0 ? [`${n.fields} ${n.fields === 1 ? 'detail' : 'details'} edited`] : []),
      ]
      return parts.length === 0
        ? `The route on ${since} is the same as today.`
        : `${parts.join(', ')} since ${since}.`
    },
    seeHistory: 'See every edit',
    currentRoute: 'The route now',
    routeOn: (date: string) => `The route on ${date}`,
    bothVersions: 'Both versions of the route',
    // Phase 16, VR-07's "View other versions". A day, chosen by the reader.
    versionPickerLabel: 'Compare with',
    versionPickerSubmit: 'Show',
    versionPickerReset: 'Back to the usual comparison',
    versionRefused:
      'That day cannot be shown. Pick a day between when this route was created and today.',
    stepsUnchanged: (n: number) => `${n} ${n === 1 ? 'stage' : 'stages'} unchanged`,
    stageAt: (n: number) => `Stage ${n}`,
    startsOnDay: (n: number) => `starts around day ${n}`,
    startUnknown: 'no start day given',
    becomes: 'to',

    mark: {
      step_added: 'Added',
      step_archived: 'Taken off',
      step_reordered: 'Moved',
      step_relabelled: 'Renamed',
      step_retimed: 'Timing changed',
    } satisfies Record<StepChangeMark, string>,
    notPresentThen: 'Not on the route',
    notPresentNow: 'Off the route',

    announcedTitle: 'Announced changes',
    noAnnouncements: 'None announced.',
    announcedOn: 'Recorded',
    effectiveFrom: 'Takes effect',
    concerns: 'Stage',
    wholeRoute: 'The whole route',
    announcedBy: 'By',

    kind: {
      structural: 'Route structure',
      field_correction: 'Information corrected',
    } satisfies Record<RouteChangeKind, string>,

    severity: {
      informational: 'Information',
      relevant: 'May affect planning',
      important: 'May need action',
      critical: 'Could disrupt your path',
    } satisfies Record<ChangeSeverity, string>,
    severityExplainer:
      'Set by the contributor who recorded the change. It is a judgement, not a measurement.',
    /** One line per level, shown with the filter that uses it (§41.2). */
    severityMeaning: {
      critical: 'May stop the planned path.',
      important: 'You may have to act before that stage.',
      relevant: 'May change your dates or costs.',
      informational: 'Nothing to do.',
    } satisfies Record<ChangeSeverity, string>,

    bearing: {
      not_following: 'About this route',
      ahead: 'Ahead of you',
      underway: 'On the step you are working on',
      completed_before_effective: 'Came after you finished this step',
      already_done: 'On a step you have finished',
      set_aside: 'On a step you set aside',
      whole_route: 'Affects the whole route',
    } satisfies Record<ChangeBearing, string>,

    note: {
      not_yet_effective: 'Not in force yet. It starts on the date shown.',
      effective_after_your_date:
        'This took effect after the date you recorded, so what you did still stands.',
      completion_preserved: 'Your record of finishing this step is unchanged.',
      scope_narrower_than_route:
        'This concerns information that does not apply to everyone on this route, so it may not apply to you.',
      shape_changed: 'This changes the shape of the route, so later steps may have moved.',
      you_marked_this: 'You have already said what this means for you.',
    } satisfies Record<ChangeNote, string>,

    needsAttention: (n: number) =>
      n === 0
        ? 'Nothing here is waiting on you.'
        : `${n} ${n === 1 ? 'change needs' : 'changes need'} a look`,
    progressUntouched: 'Your completed steps, dates, tasks and notes are exactly as you left them.',

    stanceQuestion: 'Does this apply to your case?',
    stanceHint: 'Only you can see your answer.',
    stance: {
      applies: 'Yes, this applies to me',
      already_handled: 'I have already handled this',
      not_applicable: 'This does not apply to me',
    } satisfies Record<FollowerChangeStance, string>,
    stanceClear: 'Change my answer',

    exactlyWhatChanged: 'What this changed',
    valueAdded: 'Nothing here before',

    disruptionsTitle: 'Temporary disruptions',
    disruptionsLede: 'These expire on their own. The route itself does not change.',
    noDisruptions: 'None recorded.',
    activeNow: 'Happening now',
    disruptionEnded: 'Ended',
    disruptionUpcoming: 'Starts later',
    disruptionResolved: 'Resolved early',
    disruptionWindow: (from: string, to: string) => `${from} to ${to}`,
    disruptionOpenEnded: (from: string) => `From ${from}, no end date given`,
    daysLeft: (n: number) => (n === 1 ? '1 more day' : `${n} more days`),
    disruptionBearing: {
      inactive: 'Not in effect',
      active: 'In effect now',
      affects_your_next_steps: 'Touches a step you have not finished',
      affects_your_planned_date: 'Overlaps the date you planned for this step',
      already_past_it: 'On a step you have finished',
    } satisfies Record<DisruptionBearing, string>,

    announceHeading: 'Announce a permanent change',
    announceHint: 'A new requirement, a corrected fee, a stage that no longer applies.',
    disruptHeading: 'Record a temporary disruption',
    disruptHint: 'A closure, a flood, a suspended service. It expires on its own.',
    fieldTitle: 'What happened',
    fieldDetail: 'Details (optional)',
    fieldSeverity: 'What it means for a follower',
    fieldKind: 'Kind of change',
    fieldStep: 'Stage (optional)',
    fieldEffective: 'Takes effect (optional)',
    fieldDescribes: 'Edits this describes (optional)',
    fieldDescribesHint: 'Tick all of them, so readers can see the before and after.',
    describesNone: 'No recent edits.',
    describesKind: {
      step: 'Step',
      edge: 'Connection',
      field: 'Information',
      route: 'Route details',
    },
    fieldStarts: 'Starts',
    fieldEnds: 'Ends (optional)',
    fieldLocation: 'Place (optional)',
    locationPlaceholder: 'Dhaka, Bangladesh',
    submitAnnounce: 'Record this change',
    submitDisrupt: 'Record this disruption',
    resolveDisruption: 'Mark as ended',
    resolveNote: 'What happened (optional)',
    resolveSubmit: 'It has ended',
    signInToRecord: 'Sign in to record a change or a disruption',
  },

  /**
   * What needs help on one route — Phase 15, VR-14's "Fields Need Review" and "Open Challenges".
   *
   * Written so a contested field never reads as a defective one (invariant 15), and so the list
   * reads as a worklist for somebody who knows the answer, not as a verdict on the route.
   */
  needsHelp: {
    title: 'Needs review',
    reviewTitle: (n: number) => `Past their review date (${n})`,
    contestedTitle: (n: number) => `Contested (${n})`,
    contestedIsNotWrong:
      'Contested does not mean wrong. Two contributors disagree, or a question is open.',
    reason: {
      review_due: 'Its review date has passed',
      expired: 'Its stated end date has passed',
      disputed_source: 'Marked as disputed',
      forked: 'Two contributors corrected it differently',
      challenged: 'Someone challenged it',
    } satisfies Record<AttentionReason, string>,
    goToField: 'Go to this field',
    archivedStep: 'On an archived step. See it in the history',
    withheld: 'Withheld by a moderator',
  },

  /**
   * The Updates page: every change and disruption in one place. Phase 14, VR-10.
   *
   * No email, push or unread count anywhere in here (§35). This page is the mechanism.
   */
  updates: {
    title: 'Updates',
    lede: 'Changes and disruptions on every route, newest first.',
    tabsLabel: 'Which updates',
    tab: {
      all: 'All',
      journey: 'Affects me',
      following: 'Following',
      elsewhere: 'Others',
    },
    between: (from: string, to: string) => `${from} to ${to}`,
    changesTitle: 'Changes',
    disruptionsTitle: 'Disruptions now or coming up',
    noChanges: 'No changes.',
    noDisruptions: 'None now or coming up.',
    noneAtLevel: 'None at this level.',
    limitNote: (n: number) => `The ${n} most recent.`,

    filterTitle: 'Filter',
    filterType: 'Show',
    type: {
      both: 'Changes and disruptions',
      changes: 'Changes only',
      disruptions: 'Disruptions only',
    },
    filterSeverity: 'Level',
    apply: 'Apply',
    clear: 'Clear filters',

    signedOut: {
      journey: {
        title: 'Sign in to see what lands ahead of you',
        body: 'It lists changes on stages you have not reached.',
      },
      following: {
        title: 'Sign in to see the routes you follow',
        body: 'Their changes collect here.',
      },
    },
    notFollowingTitle: 'You are not following a route yet',
    notFollowingBody: 'Changes on routes you follow collect here.',
    nothingAheadTitle: 'Nothing needs you right now',
    nothingAheadBody: 'No change or disruption touches a stage you have not finished.',

    ahead: (changes: number, disruptions: number) => {
      const parts = [
        ...(changes > 0 ? [`${changes} ${changes === 1 ? 'change' : 'changes'}`] : []),
        ...(disruptions > 0
          ? [`${disruptions} ${disruptions === 1 ? 'disruption' : 'disruptions'}`]
          : []),
      ]
      return `${parts.join(' and ')} ahead of you on the routes you follow.`
    },
    answerOnRoute: 'Say whether this applies to you',
    noAlerts: 'We do not send emails or push notifications.',
  },

  /**
   * Lifecycle, duplicates and merge — Phase 11.
   *
   * The wording rule that governs this whole section: **silence is not a defect.** FR-39 and
   * BR-10 are explicit that an established route does not become false because nothing has
   * happened for a while, so nothing here says or implies that it has. A quiet route states
   * when it was last confirmed and stops.
   */
  lifecycle: {
    /** Quiet describes recorded activity only. It must never imply that a route is right or wrong. */
    quietExplainer: 'No recent changes have been recorded. That describes its activity, not its accuracy.',
    dormantExplainer: 'No followers, confirmations or edits have been recorded. It is set aside until someone uses it, and nothing has been deleted.',
    staleExplainer: 'Some information has passed its review or expiry date. That is a reason to check it, not proof that it is wrong.',
    archivedExplainer: 'An administrator archived this route. It is no longer in search and stays readable here.',

    mergedTitle: 'This route has been merged',
    mergedBody: (title: string) => `It continues as “${title}”.`,
    mergedGoTo: 'Open the current route',
    mergedNothingLost: 'Nothing was moved or deleted, and your progress here is untouched.',
    mergedFromTitle: 'Routes merged into this one',

    historyTitle: 'Standing over time',
    historyAutomatic: 'Automatic',
    reason: {
      unused_since_creation: 'Created, then unused for 30 days',
      activity_resumed: 'Activity resumed',
      no_recent_activity: 'No recent activity',
      review_overdue: 'Information is due for review',
      review_caught_up: 'No information is overdue any more',
      administrative: 'An administrator decided',
    },

    flagDuplicate: 'Flag as a duplicate',
    flagDuplicateHint: 'Two routes can look similar and still differ, for example in funding, entrance exam or embassy process.',
    flagDuplicateOf: 'Same journey as',
    flagDuplicateNote: 'Why? (optional)',
    flagDuplicateSubmit: 'Send for comparison',
    signInToFlag: 'Sign in to flag a duplicate',
  },

  routeLifecycle: {
    experimental: 'Experimental',
    developing: 'Developing',
    established: 'Established',
    quiet: 'Quiet',
    stale: 'Needs review',
    disputed: 'Disputed',
    dormant: 'Dormant',
    archived: 'Archived',
    removed: 'Removed',
  } satisfies Record<RouteLifecycleState, string>,

  journeyStepStatus: {
    not_started: 'Not started',
    in_progress: 'In progress',
    completed: 'Completed',
    skipped: 'Skipped',
    not_applicable: 'Not applicable to me',
  } satisfies Record<JourneyStepStatus, string>,

  auth: {
    signIn: 'Sign in',
    signOut: 'Sign out',
    signInTitle: 'Sign in',
    signInLede: 'Save your progress on a route, or correct a step. Reading needs no account.',
    withGoogle: 'Continue with Google',
    whatWeStore: 'What we keep',
    /**
     * The complete list, checked against the database — audit F13.
     *
     * This used to read "Your email address … Nothing else", which was not true: the account
     * row also held Google's access token and id token, and an id token is a signed JWT
     * carrying the name and photograph the sentence promised we did not keep. The tokens are
     * gone now — dropped from the schema and no longer written — but the lesson is that a
     * closed claim like "nothing else" has to be checkable, so this enumerates instead.
     *
     * Four things, and each is here because something breaks without it: the email
     * recognises a returning person, the Google account id is what the sign-in resolves
     * through, the handle is how contributions appear, and the date is when the row began.
     */
    whatWeStoreBody:
      'Your email address, the account identifier Google gives us, a handle we generate, and the date you joined. Not your name, not your photograph, and no sign-in tokens. Other people see only your handle.',
    handleExplainer: 'This is how contributions appear to others. It is not your name.',
    notConfigured:
      'Sign-in is not configured on this deployment yet. Reading works without an account.',

  },

  /**
   * Report reasons — §23.1, verbatim from the baseline's own list.
   *
   * "Reports should therefore support reasons such as phishing/scam, adult content,
   * malware/download, impersonation, harassment/personal information, malicious contact, spam
   * or other serious concern."
   *
   * Deliberately a different vocabulary from `challengeReason`. A reader choosing between them
   * is choosing between two different claims, and identical wording would make that choice
   * meaningless.
   */
  reportReason: {
    phishing_or_scam: 'Phishing or a scam',
    adult_content: 'Adult content',
    malware_or_download: 'Malware or an unexpected download',
    impersonation: 'Impersonating an official office or person',
    harassment_or_personal_information: 'Harassment, or someone’s private information',
    malicious_contact: 'A contact that is being misused',
    spam: 'Spam',
    other_serious_concern: 'Another serious concern',
  } satisfies Record<ReportReason, string>,

  /**
   * Challenge reasons — §17.4, verbatim from the baseline's own list.
   *
   * A challenge captures a reason rather than acting as a generic dislike button (§16.4).
   */
  challengeReason: {
    obsolete: 'No longer required or out of date',
    incorrect: 'Incorrect',
    broken_link: 'Broken link',
    wrong_contact_or_address: 'Wrong contact or address',
    duplicate_information: 'Duplicate information',
    unsafe_or_scam: 'Unsafe, scam or phishing concern',
    personal_information_or_harassment: 'Personal information or harassment concern',
    other: 'Something else, explained below',
  } satisfies Record<ChallengeReason, string>,

  /**
   * The contribution loop — Phase 8.
   *
   * Wording rules that carry requirements rather than tone:
   *   - Nothing says "submit for review", "pending" or "awaiting approval". Updates go live
   *     and the community corrects afterwards (FR-16, FR-69, §43.1, CLAUDE.md §8.6).
   *   - CONFIRM, UPDATE and CHALLENGE are named as the different things they are (§16).
   *   - No wording implies a community submission carries official standing (invariant 11).
   */
  /**
   * The account page — Phase 13 (FR-26, BR-16, §24.1).
   *
   * The copy here is the privacy promise in its most concrete form: not "we value your
   * privacy" but a list of exactly what is destroyed and exactly what survives. It is written
   * from `closeAccount` in `src/server/accounts/service.ts` and must be changed with it.
   *
   * **It says what stays, not only what goes.** A page that promised complete erasure and then
   * left a handle on eleven revisions would be lying, and somebody would find out at the worst
   * possible moment. Saying it up front is also the honest sales pitch for how the handle
   * works: it is generated, it is not a name, and it was never the identifying part.
   */
  /**
   * Privacy and terms — Phase 13 (B1, B2 in Phases.md § Things you need to do).
   *
   * ═══════════════════════════════════════════════════════════════════════════════════════
   * **A draft for the owner to approve, not a published promise.** The owner makes the
   * promise; an agent can only make sure the words match the code. Every factual claim below
   * was read out of the schema, the Auth.js adapter and `closeAccount`, and both pages carry
   * a banner saying so until the owner has approved them and set a contact address (B2 —
   * there is no address to publish yet, and inventing one would be worse than a visible gap).
   *
   * **It is short because the product is.** No analytics, no tracking, no advertising, no
   * third-party scripts, no cookies beyond the session, no OAuth tokens kept, no uploads
   * anywhere. Most privacy policies are long because they describe collection; this one is
   * mostly a list of things that do not happen — and that list is asserted by tests rather
   * than promised: `oauth-retention.test.ts`, `journey-privacy.test.ts`, and the guard that
   * refuses any upload path.
   *
   * If `closeAccount` changes, this changes with it. They are one statement in two places.
   */
  /**
   * The activity band — Phase 13C, from VR-12's "Built by Students. For Students." footer.
   *
   * ═══════════════════════════════════════════════════════════════════════════════════════
   * **The mockup's version says four things and this says none of them**, which is worth
   * spelling out because the wording is where the whole difference lives:
   *
   *   VR-12                                    here
   *   ─────────────────────────────────────    ──────────────────────────────────────────
   *   "the largest community platform"         nothing — an unfalsifiable superlative
   *   "50K+ Active Students"                   contributors, exact, and only people who
   *                                            actually wrote something
   *   "1.2M+ Steps Followed"                   corrections, exact
   *   "98% Community Verified"                 nothing — §8.6 lists it by name (BR-20)
   *   "All information is community verified"  the opposite: every route names its own
   *                                            sources and dates, and we check nothing
   *
   * **The zero state is the one that matters**, because it is what ships. Production holds no
   * routes, so this band reads four zeros on day one. §45 names the cold start as a real risk,
   * and the answer is the same one every empty state in this product already uses: say the
   * record is new and say why that is the honest thing to show. A visitor who reads a truthful
   * zero and one who reads an invented "50K+" learn opposite things about whether the rest of
   * the page can be believed.
   */

  legal: {
    draftBannerTitle: 'Draft, not yet adopted',
    draftBannerBody:
      'This page describes exactly what the software does today, but it has not been reviewed or adopted by whoever runs this service, and no contact address has been set. Read it as a description of the system, not as a legal document.',

    privacyTitle: 'Privacy',
    privacyLede:
      'What this platform stores about you, why, and how to make it stop. This describes the software as it is built, not an intention.',

    principleTitle: 'The short version',
    principleBody:
      'You can read every route, road, step, field, source and history on this site without an account and without being counted. Signing in exists for two things only: contributing, and privately tracking your own progress.',

    collectTitle: 'What is stored when you sign in',
    collectEmail:
      'Your email address, from Google, used only to recognise you when you return. It is never displayed, never appears in any web address, and is never put on your session, so no page on this site can render it even by mistake.',
    collectHandle:
      'A handle, generated at random. It is not your name and is not taken from your Google profile. It is what your contributions are signed with.',
    collectLink:
      'A link to your Google account: the provider name and Google’s account identifier. No access token, no ID token and no refresh token is stored. This software never calls Google on your behalf, so it holds no credential that would let it.',
    collectSession: 'A session, so your browser stays signed in. Signing out deletes it.',
    collectNotName:
      'Your name and profile photo are not stored. There are no columns for them.',

    privateTitle: 'What you write, and who can see it',
    privateBody:
      'When you follow a route you can record a status against each step, target and completion dates, private notes, and your own tasks. None of it is visible to any other user, ever. Every query for it requires your own user id, and there is no version of the function that could fetch somebody else’s.',
    privateNoProof:
      'You are never asked to prove any of it. There is no upload anywhere in this product: no passport, transcript, certificate, bank statement, admission letter or visa document, and nowhere to put one.',

    publicTitle: 'What is public',
    publicBody:
      'Your contributions are public and signed with your handle: the revisions you write, the routes you create, and your confirmations and challenges. That is the point of the platform, because the record has to say who wrote what or nobody can weigh it. Reports you file are not public.',

    trackingTitle: 'What is not done at all',
    trackingBody:
      'No analytics, no tracking pixels, no ads, no third-party scripts, and no cookies other than the sign-in session. Nothing you read is recorded against you. Reading this site anonymously is genuinely anonymous.',

    leavingTitle: 'Leaving',
    leavingBody:
      'You can close your account from your account page. It erases your email, the link to your Google account, every session, and every followed route with all of its progress, dates, notes and tasks. It cannot be undone, and signing in again creates a new account with a new handle and no history.',
    leavingKeeps:
      'Your contributions stay, signed with your handle. The handle was generated and is not your name, so what remains identifies nobody, and taking authorship out of a public record other people depend on would damage the record without protecting you.',

    processorsTitle: 'Who else is involved',
    processorsBody:
      'The site runs on Vercel and its database is on Prisma Postgres; both necessarily handle requests and store data on this service’s behalf. Signing in goes to Google. If you use the optional support link you leave this site for Gumroad, and no payment detail ever reaches us.',

    contactTitle: 'Contact',
    contactPending:
      'No contact address has been set yet. Until one is, the reporting form on the content itself is the only route for a takedown or a data request.',

    termsTitle: 'Terms',
    termsLede:
      'What this service is, what it is not, and what is expected of you. Short, because the service is simple and free.',

    notAdviceTitle: 'This is not advice, and not an authority',
    notAdviceBody:
      'Vindeshi Express is a community-maintained record of how people have reached study destinations. It is not an education agency, a consultancy, an application service or an immigration adviser, and it is not affiliated with any university or government. We do not verify any of it. Check a requirement against its official source before you act on it. Every field shows where it came from and when it was last confirmed, precisely so that you can.',

    noGuaranteeTitle: 'No guarantees',
    noGuaranteeBody:
      'Requirements, fees, timelines and procedures change, sometimes without notice. Durations and expected departure windows are planning estimates, never promises. A route being established means people have used and confirmed it, not that it will work for you.',

    contributingTitle: 'Contributing',
    contributingBody:
      'Anyone signed in may add, update, confirm or challenge. Nothing written here is deleted, because a correction is a new revision and the old value stays in the history. Contribute on the understanding that your edits are permanent and public. Creating a route does not make it yours: anybody may revise it, and that is deliberate.',
    contributingRules:
      'Do not post anything you have no right to post, anything designed to mislead, or anything unsafe: phishing links, scams, impersonation, harassment. Report those rather than editing around them.',

    moderationTitle: 'Moderation',
    moderationBody:
      'Content reported as unsafe may be withheld from public view while it is looked at. Permanent removal is reserved for abuse, legal and safety cases; ordinary disagreement is settled by challenging and revising, not by deleting.',

    freeTitle: 'It is free, and it stays free',
    freeBody:
      'There is no payment, no paid tier and no ads. The support link is optional, and supporting it affects no route’s ranking, standing or moderation. The software keeps no record of who has helped with its costs.',

    liabilityTitle: 'Liability',
    liabilityBody:
      'This service is provided as it is, with no warranty, and it may be unavailable or wrong. Decisions about your education, your money and your immigration are yours, and you make them against official sources.',
  },
} as const

export type Dictionary = typeof en
