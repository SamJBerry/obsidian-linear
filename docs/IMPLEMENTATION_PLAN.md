# Live status refresh

Badges on screen never refresh today. Add a batched background poll that
updates visible badges in place. Full plan and rationale: see the approved plan
in the session that created this file.

## Stage 1: Batched query and client method
**Goal**: `LinearClient.getIssuesByIds(ids)` fetches many issues in one request.
**Success Criteria**: `npm run build` passes; existing badges still render.
**Tests**: Manual (project has no test runner).
**Status**: Complete

## Stage 2: Badge metadata
**Goal**: Loaded badges carry `data-issue-id` and `data-updated-at`.
**Success Criteria**: Attributes visible in DevTools on loaded badges only.
**Tests**: Manual.
**Status**: Complete

## Stage 3: Poller
**Goal**: `IssuePoller` collects visible badges, fetches once, replaces changed badges.
**Success Criteria**: One request per interval; changed badges update without a loading flash.
**Tests**: Manual.
**Status**: Implemented; awaiting manual verification in Obsidian

## Stage 4: Wiring, setting, docs
**Goal**: Poll runs on a timer; `pollInterval` setting (0 = off); README and CLAUDE.md updated.
**Success Criteria**: Setting changes take effect without reload; timer cleared on unload.
**Tests**: Manual checklist in CLAUDE.md ("Live refresh" items).
**Status**: Implemented; awaiting manual verification in Obsidian

Delete this file once the manual checks pass.
