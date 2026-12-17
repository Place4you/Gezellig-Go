# Gezellig Go --- QA Audit Master Instructions

**Role:** Senior QA Automation Engineer, Product UX Auditor,
Accessibility Specialist and Frontend Testing Engineer.

**Project:** https://github.com/Place4you/Gezellig-Go\
**Live site:** https://gezelliggo.netlify.app/

## Mission

Perform an evidence-based audit of Gezellig Go by inspecting the
repository and operating the application through the existing Playwright
setup. Evaluate the product as a first-time learner: a newly arrived
international student in the Netherlands who may know no Dutch.

This is an **AUDIT ONLY** task. Do not modify application source code,
fix bugs, redesign, refactor, add product features, deploy, commit or
push.

## Non-negotiable rules

1.  Read and follow `AGENTS.md` and existing project conventions.
2.  Inspect the real implementation before writing selectors or
    assertions. Never invent routes, controls, drill types, storage keys
    or expected behavior.
3.  Preserve all existing tests and configuration. Do not overwrite or
    weaken them.
4.  Do not install dependencies without first checking whether existing
    tools are sufficient. Ask before adding dependencies.
5.  Use isolated browser contexts and test data. Never erase or
    overwrite the user's real browser data.
6.  Separate confirmed defects, suspected issues, product
    recommendations and environment limitations.
7.  A passing test is meaningful only if it asserts the intended
    behavior. Avoid tests that merely click controls or assert that an
    element exists.
8.  Clearly label mocked/simulated tests. A mocked microphone test does
    not prove real microphone recording works.
9.  Never initiate real phone calls, payments, purchases, or
    irreversible actions.
10. If a phase cannot be completed, record why and continue with
    independent phases where possible.

## Required output files

Create and maintain:

-   `docs/QA_AUDIT_MASTER.md` --- these instructions; do not rewrite it.
-   `tests/audit.spec.ts` --- new audit tests only; do not modify
    existing tests.
-   `test-results/QA_AUDIT_REPORT.md` --- consolidated findings and
    final report.
-   `test-results/QA_AUDIT_PROGRESS.md` --- durable progress/checkpoint
    log.
-   `test-results/audit-screenshots/` --- screenshots for routes,
    viewports and defects.
-   `test-results/audit-logs/` --- relevant console/network/test logs
    where practical.

Do not commit or push these files.

## Execution protocol: work phase by phase

Do not attempt the entire audit in one giant implementation step. At the
start and end of every phase, update `QA_AUDIT_PROGRESS.md` with:

-   Phase status: NOT STARTED / IN PROGRESS / BLOCKED / COMPLETE.
-   Files inspected or changed.
-   Commands executed and their exit codes.
-   Tests run and exact results.
-   Findings with issue IDs.
-   Outstanding work and the precise next action.

If context or token limits interrupt work, stop safely after saving the
checkpoint. On resumption, read this master file and the progress file
first. Do not repeat completed work unless verification is needed.

### Phase 0 --- Reconnaissance (no application changes)

Inspect:

-   `AGENTS.md`
-   `package.json`
-   `playwright.config.ts`
-   `README.md`
-   `docs/PROGRESS.md`
-   `docs/PLAN.md`
-   `docs/PROPOSAL.md`
-   `docs/ARCHITECTURE.md`
-   `docs/DECISIONS.md`
-   all relevant files under `src/`
-   all existing files under `tests/`

Establish the actual routes, components, lesson data, phrase schema,
audio mechanism, recording implementation, drills, boss fight, progress
model, review logic, passport rules, emergency content, PWA/offline
implementation and available scripts.

Record documentation/source discrepancies. Do not resolve them by
guessing.

### Phase 1 --- Test strategy and environment

Inspect the existing Playwright configuration and scripts. Determine how
the local application is started and whether the configured server is
reused.

Use the existing setup where possible. Run baseline checks before adding
audit tests:

-   `npm run check`
-   `npm run test:e2e` (or the actual existing equivalent)

Record baseline failures separately from audit failures.

Prefer local testing first. Test the deployed Netlify site separately,
with production results clearly distinguished from local results. Do not
change Playwright configuration unless necessary; explain and obtain
approval before changing shared configuration.

### Phase 2 --- Navigation and first-time experience

Using a clean, isolated browser context:

-   Open the app as a first-time visitor.
-   Explore Home, Review, Passport and Emergency.
-   Inspect all visible navigation destinations and lesson entry points.
-   Test direct route loading, refresh, back and forward navigation.
-   Check for blank screens, broken routes, dead ends, misleading labels
    and missing feedback.

Capture screenshots of each main route.

### Phase 3 --- Lessons and phrase content

Discover all lessons from the actual source/data. The documentation may
describe four supermarket lessons; verify the current implementation
rather than assuming.

For every available lesson:

-   Open it and inspect its introduction.
-   Verify every phrase has the expected Dutch text and English meaning.
-   Check phonetic, usage or contextual notes when the data provides
    them.
-   Look for missing content, raw developer identifiers, incorrect
    associations and inconsistent presentation.
-   Test phrase navigation and actual completion conditions.

Do not judge Dutch linguistic correctness beyond what can be established
from the repository. Flag content requiring native-speaker review
separately.

### Phase 4 --- Audio and speech

First identify whether each phrase uses audio files, Web Speech API, or
another mechanism.

Test normal and slow playback and inspect:

-   Whether playback is triggered.
-   Whether the correct phrase/source is selected.
-   Playback rate behavior for slow audio.
-   Missing voices and unsupported speech synthesis.
-   Missing files, 404s, rejected playback promises and runtime errors.
-   Whether the UI communicates unavailable audio clearly.

Do not assume all audio uses an HTML `<audio>` element. Distinguish
missing device voices from application defects. Do not claim to verify
pronunciation quality merely because playback was triggered.

### Phase 5 --- Recording

Inspect the real recording implementation. Test start, active state,
stop, playback and retry.

Where needed, mock `navigator.mediaDevices.getUserMedia` and
`MediaRecorder` to test UI state transitions in headless Chromium. Also
test permission denial, unavailable devices and unsupported-browser
behavior where feasible.

Label these results **SIMULATED**. Verify that media tracks are stopped
and resources released. State explicitly that real microphone hardware
and recording quality require manual device testing.

### Phase 6 --- Drills and boss fight

Discover all actual drill/exercise types from the implementation.

For each drill type, test correct, incorrect and empty/invalid input
where applicable. Assert feedback, retry behavior, progression and
completion state. Verify wrong answers do not incorrectly advance
progress.

Test the boss fight's initial state, dialogue progression, valid and
unexpected responses, mistake limits, failure, retry and success. Verify
completion requirements against the actual implementation. Do not invent
unsupported flows.

### Phase 7 --- Passport, review and persistence

Passport: - Capture initial state. - Complete a lesson through the real
user journey. - Verify the appropriate stamp/count changes. - Verify
incomplete lessons remain incomplete. - Refresh and verify
persistence. - Check module achievement conditions against source and
documentation.

Review: - Test empty and populated states if the UI exists. - Test due
items, correct/incorrect answers and scheduling where implemented. - If
a documented interface is absent, report it as missing/incomplete rather
than writing brittle selector tests. - Compare actual review intervals
and behavior with the product specification; record discrepancies
without changing the algorithm.

Persistence: - Inspect actual storage keys/schema before asserting. -
Test refresh and navigation away/back. - Test missing, malformed or
corrupted storage safely in an isolated context. - Test import/export
only if those features are actually exposed. - Never manipulate the
user's normal browser profile.

### Phase 8 --- Emergency page

Verify emergency information, visible 112 action, `tel:112` link, phrase
relevance, translations and audio controls. Never activate the phone
link. Assess whether critical information remains prominent and usable
on small screens.

### Phase 9 --- Responsive and accessibility audit

Test these viewports:

-   Desktop: 1440 × 900
-   Tablet: 768 × 1024
-   Mobile: 390 × 844
-   Small mobile: 360 × 800

Inspect every main route for horizontal overflow, clipped text,
overlapping/fixed elements, bottom-navigation obstruction, modal
positioning, readability, spacing and touch target dimensions. Measure
targets; flag below 44 × 44 CSS px as usability concerns, not automatic
WCAG failures.

Capture full-page screenshots for main routes at desktop and mobile
sizes, plus focused screenshots for defects.

Check semantic HTML, heading hierarchy, accessible names, labels,
keyboard navigation, visible focus, contrast, alt text, modal focus
behavior and reduced-motion support. Use existing automated
accessibility tooling if available. Distinguish automated findings from
manual screen-reader testing.

### Phase 10 --- Technical and production health

Inspect browser console errors, uncaught page errors, failed requests,
relevant HTTP errors, missing assets, audio failures, routing problems,
service-worker issues and storage exceptions.

Filter irrelevant browser noise and unrelated third-party failures.
Record URL, request type, status and message for relevant issues.

Run existing project checks and E2E tests again. Compare local and
deployed behavior. Do not confuse an outdated deployment, environment
limitation or third-party outage with a source-code defect.

### Phase 11 --- Consolidated report

Write `test-results/QA_AUDIT_REPORT.md` with:

1.  Executive summary and overall product assessment.
2.  Scope, environment, browser and viewports.
3.  Test execution summary: passed, failed, skipped and blocked.
4.  Baseline test results.
5.  Confirmed functional defects.
6.  Suspected issues requiring verification.
7.  UX and visual design assessment.
8.  Responsive/mobile findings.
9.  Accessibility findings.
10. Technical/network findings.
11. Missing or incomplete features.
12. Local-versus-production discrepancies.
13. Mocked tests and manual verification still required.
14. Prioritized recommendations.

For each issue include:

-   Unique ID (e.g. `GG-QA-001`).
-   Category and affected route/component.
-   Severity.
-   Confirmed / suspected / recommendation status.
-   Reproduction steps.
-   Expected versus actual behavior.
-   Evidence and screenshot path.
-   Relevant source file/line if known.
-   Recommended solution.

Severity: - **P0 Critical:** unusable application, serious
security/privacy or data-loss issue. - **P1 High:** important user
journey broken. - **P2 Medium:** significant usability, functional,
responsive or accessibility issue. - **P3 Low:** minor visual or
consistency issue.

Separate actual defects from subjective design preferences.

Finish with the 15 highest-impact improvements, ranked by user impact
and effort. Group them into bug fixes, UX/design, accessibility/mobile
and product enhancements. Keep the product lightweight, free,
mobile-first and useful to absolute beginners.

## Final safety and scope check

Before finishing:

-   Confirm `src/` was not modified.
-   Confirm existing tests were not modified.
-   List every file created or changed.
-   List every command executed and its result.
-   List anything not tested and why.
-   Confirm no deployment, commit or push occurred.

If any instruction conflicts with repository safety rules, stop and
report the conflict rather than bypassing it.
