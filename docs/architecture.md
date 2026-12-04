# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep React routes and page components focused on rendering API results and user interactions. Add one shared API client for relative `/api` requests, and let Vite keep the Express API private from the browser. Pages must provide pending `role="status"` content, meaningful empty states, and `role="alert"` content for non-success responses.
- Logic tier decision: Implement Express routes and small service functions in `octofit-tracker/backend/src` only where they separate validation or aggregation from HTTP handling. Routes must preserve the existing `/api/*` contract and return deliberate 4xx responses for invalid IDs or missing resources instead of allowing Mongoose cast errors to become 500 responses.
- Data tier decision: Complete the Mongoose `User`, `Team`, `Activity`, and `Workout` schemas and seed logic in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts`. Required fields, defaults, references, and seed behavior must satisfy the data contract before API work proceeds.
- Activity tracking approach: Validate `type`, `minutes`, and both object IDs before creating an activity. Confirm that `userId` and `teamId` are well-formed and exist, then store a reference activity with computed positive `points` and an `occurredAt` date. Expose list and create responses in `{ activities: [...] }` and `{ activity: {...} }` shapes.
- Team management approach: Require `name` and `mascot`; default `members` to an empty array and preserve submitted `name`, `mascot`, and member IDs. Return team collections in `{ teams: [...] }` and reject missing names with `400`.
- Leaderboard approach: Aggregate activity `points` by team, sort descending, and add a 1-based `rank`. Return only `teamName`, `totalPoints`, and `rank` entries through `{ leaderboard: [...] }`.
- Workout suggestions approach: Look up a user by the URL email, derive or match the first suggestion to the user's fitness goal or recent activity type, and include a reason that explains the match. Seed at least the `Intervals`/`endurance` and `Strength Circuit`/`strength` fixtures needed by the contract. Return a 4xx response for unknown emails.

The implementation should remain vertical only within each tier boundary: make the data contract pass first, then the API contract, then the presentation contract. This is the smallest safe order because each tier uses the previous tier's stable shapes and behavior.

## Test plan

Run the smallest relevant suite after each implementation step, and move to the next tier only after it passes.

1. **Data tier**
   - Command: `npm run test:data --prefix octofit-tracker/backend`
   - Acceptance: 5 data-contract tests pass. This verifies required `User`, `Team`, `Activity`, and `Workout` fields, team members, and idempotent representative seed data that preserves unrelated fixtures.
   - Current baseline: 1 passed, 4 failed. Failures cover missing user identity/goal validation, team name/mascot validation and members, activity references/type/minutes/points/dates, and workout focus/duration/difficulty.

2. **API tier**
   - Command: `npm run test:api --prefix octofit-tracker/backend`
   - Acceptance: 4 API-contract tests pass. This verifies activity validation and creation/listing, team validation and member exposure, descending leaderboard totals with ranks, and goal/activity-matched workout suggestions plus unknown-email handling.
   - Current baseline: 0 passed, 4 failed. Failures include placeholder `501` responses for activity/team writes, an empty leaderboard, and incorrect workout recommendations.

3. **Presentation tier**
   - Command: `npm test --prefix octofit-tracker/frontend -- --run`
   - Acceptance: 15 presentation-contract tests pass. This verifies API data for activities, teams, leaderboard, and workouts; a Mona workout-suggestion request; loading announcements; meaningful empty states; and accessible API error alerts.
   - Current baseline: 0 passed, 15 failed. The placeholder UI does not render API data or the required loading, empty, and error states.

4. **Backend build**
   - Command: `npm run build --prefix octofit-tracker/backend`
   - Acceptance: TypeScript compilation succeeds after the data and API contracts pass.

5. **Frontend build**
   - Command: `npm run build --prefix octofit-tracker/frontend`
   - Acceptance: The React/Vite application compiles after the presentation contract passes.
