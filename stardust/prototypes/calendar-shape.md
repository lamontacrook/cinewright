<!-- stardust:provenance
  writtenBy:        stardust:prototype/shape (delegated task 3, group C)
  page:             calendar
  pageUrl:          https://cinewright.com/calendar/
  againstDirection: stardust/direction.md (Active 2026-12-04T14:45:00Z)
  readArtifacts:    stardust/current/pages/calendar.json, stardust/current/pages/calendar.html, stardust/prototypes/index-cinematic.html, design/
  stardustVersion:  0.55.0
-->
---
slug: calendar
archetype: calendar
register: brand
surprise: low
---

# Page shape: calendar

1. **header** shared, Calendar marked `aria-current`.
2. **calendar-header**: `h1` "Workshops 2026" (captured `h2`; the capture's `h1`s are date strings, demoted into cards).
3. **upcoming-workshops** (`data-state="empty"` today): `h2` Upcoming. With no upcoming workshops it shows "No workshops are listed yet." plus Text Me (`sms:++12022463321`) and Contact. When workshops exist, the template renders a `ul.workshop-list` (`upcoming-list`, optional, `hidden` here) of the same `workshop-card` and omits the empty state.
4. **past-workshops**: `h2` Past; `ul.workshop-list` of 14 `li.workshop-card[data-status=past]`, newest first. Each card: "Past workshop" label, `dl.facts` (dates in `<time>`, place), optional org eyebrow, `h3` name, captured summary, optional note, optional "Learn more…" link (captured targets; link-less cards stay link-less).
5. **footer** shared.

Every captured date before 2026-12-10 is under Past (all 14). Dates are verbatim; three have no year in the capture (Nov 7 - Dec 9; Nov 7 - Sep 9, an apparent typo kept as captured; Sep 14 - 21) and carry no `datetime`. Place comes from a separate captured heading or the summary text; where the capture names none, a dashed place placeholder (8 cards). No price, no thumbnails (captured backgrounds cannot be matched to cards). Countdown dropped (target unknown); counters dropped (calendar figures 20/136/4 contradict home 30/200/6).
