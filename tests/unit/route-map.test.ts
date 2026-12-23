import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { RouteField } from '../../src/components/route-map'
import { RouteRibbon } from '../../src/components/route-ribbon'
import { JourneyStepStatus, RouteLifecycleState, RouteMechanism, StepCategory, StudyLevel } from '../../src/domain/enums'
import { en } from '../../src/i18n/dictionaries/en'
import type { RouteSummary } from '../../src/server/routes/read'

/** Presentation fixtures only. No country requirements or live route records are invented. */
const route: RouteSummary = {
  id: 'presentation-route',
  slug: 'presentation-route',
  title: 'A route with a meaningful process',
  summary: null,
  originCountry: 'BD',
  destinationCountry: 'DE',
  studyLevel: StudyLevel.masters,
  studyLevelName: null,
  intake: null,
  mechanism: null,
  mechanismName: null,
  lifecycleState: RouteLifecycleState.experimental,
  createdAt: new Date('2026-09-05T00:00:00Z'),
  graph: {
    steps: [{
      id: 'documents',
      label: 'Prepare your documents',
      category: StepCategory.documents_preparation,
      archived: false,
      earliestStartOffsetDays: null,
      typicalDurationDays: null,
    }],
    edges: [],
  },
  stepCount: 1,
  flyWindow: null,
  trust: {
    lifecycleState: RouteLifecycleState.experimental,
    informationCount: 0,
    confirmedCount: 0,
    needsReviewCount: 0,
    disputedCount: 0,
    quarantinedCount: 0,
  },
  signals: { followerCount: 0, recentAnnouncedChanges: 0 },
}

describe('the route wayfinding surface', () => {
  it('draws the overview and the road from the one graph it is given', () => {
    const html = renderToStaticMarkup(createElement(RouteField, { graph: route.graph, dictionary: en }))
    expect(html).toContain('Prepare your documents')
    expect(html).toContain('data-route-visual="ribbon"')
    expect(html).toContain('data-route-visual="road"')
    expect(html).toContain(en.field.zoomIn)
    expect(html).not.toContain(en.flyWindow.label)
  })

  it('keeps selected stations as real deep links without introducing a form or script', () => {
    const href = '/en/routes/presentation-route?step=documents'
    const html = renderToStaticMarkup(createElement(RouteField, {
      graph: route.graph,
      dictionary: en,
      selectedStepId: 'documents',
      stepHrefs: { documents: href },
    }))
    expect(html).toContain(`href="${href}"`)
    expect(html).toContain(en.route.selectedStep)
    expect(html).not.toContain('<form')
    expect(html).not.toContain('<script')
  })

  it('adds private progress only when explicitly supplied by the journey surface', () => {
    const publicHtml = renderToStaticMarkup(createElement(RouteField, { graph: route.graph, dictionary: en }))
    const privateHtml = renderToStaticMarkup(createElement(RouteField, {
      graph: route.graph,
      dictionary: en,
      stepHrefs: { documents: '#journey-step-documents' },
      annotations: { progressByStep: { documents: JourneyStepStatus.completed } },
    }))
    expect(publicHtml).not.toContain(en.journeyStepStatus.completed)
    expect(privateHtml).toContain(en.journeyStepStatus.completed)
    expect(privateHtml).toContain('href="#journey-step-documents"')
  })

  it('shows stored process differences without manufacturing them for unknown routes', () => {
    const mechanism = RouteMechanism.direct_admission
    const html = renderToStaticMarkup(createElement(RouteRibbon, {
      route: { ...route, mechanism, intake: 'Example intake' },
      dictionary: en,
      locale: 'en',
      titled: true,
    }))
    expect(html).toContain(en.routeMechanism[mechanism])
    expect(html).toContain('Example intake')
    // No timing recorded is said once, with no invented window or duration beside it.
    expect(html.split(en.route.timingUnknown)).toHaveLength(2)
    expect(html).not.toContain('Est. fly window')
    expect(html).toContain('href="/en/routes/presentation-route"')

    const unknown = renderToStaticMarkup(createElement(RouteRibbon, { route, dictionary: en, locale: 'en', titled: true }))
    expect(unknown).not.toContain(en.routeMechanism[mechanism])
    expect(unknown).not.toContain('Example intake')
  })
})
