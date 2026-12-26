---
id: csv-export-of-observed-outcomes
title: CSV export of observed outcomes for Launch Risk Radar
status: locked
version: 2
locked_at: 2026-12-26
locked_at_time: 2026-12-26T22:55:02+01:00
branch: docs/one-story-readme
locked_hash: 612e46b7b7500ecb
---

# CSV export of observed outcomes for Launch Risk Radar

> Version 2 is an English translation of version 1, which was locked in Serbian on 15 December 2026. The requirements did not change.

## Goal
Users of the existing Launch Risk Radar dashboard should be able to download the observed outcomes as CSV. A new endpoint, `GET /api/export.csv`, returns one row per observed token from the existing `observedOutcomeReport` (`src/outcomes.js`), behind the same HTTP Basic Auth as the dashboard.

## Non-goals
- Does not change existing behaviour or existing tests, except for adding the `firstSeen` field (REQ-009) and the `firstSeen` and `firstAlert` fields in the report (REQ-003).
- Does not add new dependencies.
- Does not change how outcomes are computed, the first-MC filter (5,000–30,000) or the order in `observedOutcomeReport`.
- Does not reconstruct the first-seen time of records saved earlier.
- Does not add dashboard elements (such as a download button), filtering or other export formats.

## Requirements
- REQ-001: The system must expose a `GET /api/export.csv` endpoint that returns the observed outcomes in CSV format.
  - An authorized `GET /api/export.csv` returns status 200 and a `Content-Type` of `text/csv`.
  - The response body can be parsed by a standard CSV parser.
  - The response contains `Content-Disposition: attachment; filename="launch-risk-radar-outcomes.csv"` and `Cache-Control: no-store`.
  - When there are no observed tokens, the response is 200 and contains only the header row.
- REQ-002: The endpoint must be protected by the same HTTP Basic Auth as the dashboard.
  - A request with missing or wrong credentials gets the same rejection as the dashboard and contains no export data.
  - Credentials that are valid for the dashboard are valid for this endpoint too, with no new configuration.
- REQ-003: The export must contain exactly one data row per item (token/pool pair) in `observedOutcomeReport`, in the same order.
  - For a report with N observed tokens, the CSV contains N data rows, not counting the header.
  - The values in each row match the values in `observedOutcomeReport` for the same item.
  - `observedOutcomeReport` additionally returns `firstSeen` and `firstAlert`; its existing fields stay unchanged.
- REQ-004: Every row must contain these fields, in this order: chain, mint, pool, first-seen time, first MC, MC at first alert, peak observed MC, multiple and outcome class.
  - For a token with known test data, all nine fields have the expected values in the expected positions.
  - The first row is the header `chain,mint,pool,first_seen,first_mc,first_alert_mc,peak_mc,multiple,outcome`.
  - Every row has exactly nine fields; a missing value is an empty field.
  - `first_seen` is in ISO 8601 format in UTC; MC values and the multiple (peak MC / first MC) are in full precision.
- REQ-005: Values must be escaped correctly for CSV.
  - A field that contains a comma, a quotation mark or a new line is wrapped in double quotes.
  - Every quotation mark inside a field is doubled.
  - Parsing returns the original value, with no extra columns or rows, except for the prefix in the next item.
  - A text value that starts with `=`, `+`, `-` or `@` gets the prefix `'`, so that spreadsheet programs do not interpret it as a formula.
- REQ-006: The feature must be covered by tests in the existing style (`node --test`).
  - The tests cover authorized and unauthorized access, row content, and escaping of commas, quotation marks and new lines.
  - The new tests and all existing, unchanged tests pass.
- REQ-007: The implementation must not introduce new dependencies.
  - The dependency lists in `package.json` stay unchanged.
- REQ-008: The README must contain a short section about the CSV export.
  - The section states the endpoint path, the need for Basic Auth credentials and the exported fields.
- REQ-009: The scanner must save the first-seen time of every new token/pool pair in the `firstSeen` field.
  - On the first observation `firstSeen` gets the time of that observation; later scans do not change it.
  - A record saved earlier without `firstSeen` stays without it after new scans, and `first_seen` in the export is empty.
