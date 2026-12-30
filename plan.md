# DevLingo development plan

**30 December 2026 · Personal programming revision and interview preparation**

[Open DevLingo](https://daily-stack-701an.knowingbrass16.chatgpt.site)

## Product goal

Keep backend programming skills fresh in five minutes a day. Use the daily session to find gaps, then spend a longer session solving a problem or defending a design decision. The streak is the only game mechanic. Keep the main screen free of points, leagues, lives and competitive rankings.

**What counts as learning?** Track whether a learner can answer correctly on the first attempt after a delay. A corrected mistake completes the session but does not improve that session’s first-attempt score.

## Release scope

| Available in the seven-topic version | Planned work |
| --- | --- |
| 84 multiple-choice questions, 12 per topic | More scenarios, typed recall and worked problems |
| Five questions per daily session, configurable topics | Difficulty selection and a queue of concepts due for review |
| Immediate explanations, shuffled choices and retries | Alternate questions testing the same concept |
| Weekly streak, session history and first-attempt scores | Delayed recall by concept and a list of recurring mistakes |
| Same-browser progress and same-day resume | Portable backup, then optional account sync |

The current app uses the device’s local calendar. Keep the existing address and browser storage key through the rename. Clearing site data removes progress. The web app currently has no server-side learning record.

## Daily experience

1. Select **Daily topics**. The default includes all seven. With seven selected, the app rotates five slots per completed day so every topic appears within two completed sessions. With fewer than five selected, the app draws additional distinct questions from those topics.
2. Start the daily review. Read the code or scenario and predict the answer before looking at the choices.
3. Answer and read the explanation. A missed question returns at the end of the queue with shuffled choices. Leave and resume on the same day if necessary.
4. Finish all five correctly. The day earns one streak credit. History records the original first-attempt score out of five.
5. Choose a topic for extra practice. This updates question familiarity and leaves daily credit unchanged.

**Review scheduling today.** Within each topic, due questions take priority, followed by unseen questions. If needed, the app fills remaining slots with previously seen questions. A miss sets the next review target to one day. Successive clean answers target 3, 7, 14, 30 and 60 days. These are priorities, not guaranteed delivery dates.

## Syllabus

Each row starts with concepts covered by the initial questions. The last two columns define the development backlog. A topic counts as covered in depth only when the learner can apply it to an unfamiliar example.

| Track | Current examples | Expand next | Practical checkpoint |
| --- | --- | --- | --- |
| Java | Equality, collections, generics, streams, exceptions, atomicity | JVM memory, garbage collection, concurrency, CompletableFuture, records | Diagnose a race in a counter and explain two fixes |
| Node.js | Event loop, promises, streams, workers, modules | Async error handling, cancellation, memory leaks, HTTP lifecycle | Stream a large file while respecting backpressure |
| Python | Mutability, closures, generators, dictionaries, slicing | Iterators, decorators, typing, testing, asyncio | Build a lazy log parser and test edge cases |
| Spring Boot | Dependency injection, proxies, transactions, MVC, test slices | JPA fetching, isolation, validation, Actuator, integration tests | Explain a failed rollback and verify the fix |
| SQL | Joins, NULL, aggregation, window functions, constraints | Indexes, execution plans, locks, pagination | Find each customer’s latest order including customers without orders |
| DSA | Big O, arrays, hashing, stacks, queues, trees, heaps, sliding windows, DP | Follow the Python sequence below | Solve an unseen variant and justify time and space |
| System Design | Capacity, caching, replication, sharding, retries, queues, latency | Follow the architecture sequence below | Sketch a service and defend one trade-off under failure |

### DSA · Data Structures and Algorithms

Use Python for worked solutions. On a phone or iPad, trace a small example on paper first. For each task, write a baseline approach, identify the invariant, implement an improvement, and test empty, duplicate and boundary inputs where applicable.

| Order | Study | Exercise and evidence |
| --- | --- | --- |
| 1 | Complexity, arrays and strings | Find the second distinct maximum in one pass. Explain the result for an all-equal list. |
| 2 | Hash maps, sets and prefix sums | Solve Two Sum and count subarrays with a target sum. Explain the extra memory. |
| 3 | Two pointers and sliding windows | Find the longest substring without repeats. Explain when the left edge moves. |
| 4 | Linked lists, stacks and queues | Detect a cycle, reverse a list and validate nested brackets. Trace pointer changes. |
| 5 | Sorting and binary search | Find the first occurrence in a sorted array with duplicates. State the search boundary invariant. |
| 6 | Recursion and backtracking | Generate subsets and explain the base case and undo step. |
| 7 | Trees, BSTs, tries and heaps | Traverse a tree by level and maintain the largest k values in a stream. |
| 8 | Graphs | Count islands, order dependent jobs and compare BFS with Dijkstra for nonnegative weighted paths. |
| 9 | Greedy algorithms and intervals | Schedule non-overlapping meetings and defend the earliest-finish choice. |
| 10 | Dynamic programming | Move from climbing stairs to coin change and longest common subsequence. Define state, transition, base case and evaluation order. |

### System Design · Backend architecture

Use a consistent interview format. Clarify requirements, estimate scale, define APIs and data, draw the request path, then examine bottlenecks and failures. Include low-level design alongside distributed systems.

| Order | Study | Exercise and evidence |
| --- | --- | --- |
| 1 | Requirements, throughput, storage, tail latency | Estimate average and peak load for a URL shortener. State assumptions. |
| 2 | API contracts, domain objects and state transitions | Model an order from creation through cancellation. Identify illegal transitions. |
| 3 | Load balancing, stateless services, caches and CDNs | Draw the read path for a popular link and explain invalidation. |
| 4 | Relational versus key-value storage, indexes, replicas and partitions | Choose keys for a chat service and explain how to handle a hot conversation. |
| 5 | Consistency, transactions and concurrency | Prevent two buyers from reserving the last seat. Explain the database guarantee. |
| 6 | Queues, event streams, idempotency and outbox delivery | Design retryable notifications. Walk through a crash after sending but before acknowledgement. |
| 7 | Rate limits, timeouts, backoff, circuit breakers and observability | Handle a slow downstream service. Pick metrics that reveal the failure. |
| 8 | End-to-end design | Design DevLingo sync. Reconcile two offline reviews without crediting the same day twice. |

## Implementation roadmap

The milestones are ordered by dependency. Estimates are suggested focused development days for one developer, excluding ongoing question writing.

| Milestone | Estimate | Deliverable | Exit check |
| --- | --- | --- | --- |
| M0 · Seven tracks | Current release | DevLingo branding, DSA and System Design, rotating daily topics | Old progress survives and all seven topics are reachable |
| M1 · Protect progress | 2–3 days | Stable question IDs, versioned storage, validated JSON export and restore | Export, clear a test profile, restore and compare history and unfinished work |
| M2 · Improve recall | 3–5 days | Concept tags, alternate prompts, typed answers and a mistake list | A missed concept returns in a different example with an explanation |
| M3 · Grow the syllabus | Ongoing batches | First target of 30 reviewed questions per track, 210 total, including 126 additions | Every new question passes content checks and has a verified answer |
| M4 · Applied practice | 5–8 days | Python trace tasks and design scenarios with revealable rubrics | Complete a DSA task and a design walkthrough on mobile without a keyboard |
| M5 · Optional sync | 4–7 days | Authenticated storage, offline queue and conflict handling | Two devices converge after reconnecting and preserve one credit per day |

Prioritize M1 before reorganizing the bank. M2 and M3 can proceed together once IDs are stable. M5 is only needed for cross-device use. Keep daily review usable without an AI API or external code runner.

## Engineering design

### Current structure

- `dist/index.html` contains the responsive shell and styles.
- `dist/app.js` handles topic selection, question scheduling, retries, history and local persistence.
- `dist/bank.js` stores questions, answer choices and explanations. The correct choice is stored first and shuffled for display.
- `dist/art.js` draws the dashboard artwork.

### Data and migration

The current `daily-stack-v1` record stores progress by numeric question index. Until stable IDs ship, append new questions without moving existing entries. Preserve the original five topic IDs. Expand the previous all-five default to seven and leave narrower selections unchanged.

1. Assign immutable IDs such as `dsa.arrays.second-max.01`. Maintain a tested mapping for all 84 legacy indexes, including unfinished session queues and missed items.
2. Create a backup before migration. Validate the converted copy before switching versions. On failure, keep the original usable and offer recovery.
3. Store question ID, topic, concept, difficulty, prompt, optional snippet, choices, correct choice ID, explanation and content version. Separate the display order from the correct answer.
4. Save review events with unique event ID, session ID, question ID, timestamp, local day, time zone, mode and first-attempt outcome. Derive daily credit from completed daily sessions.
5. For future sync, authenticate each account and scope reads and writes to its owner. Deduplicate events by event ID and daily credits by user and local day. Keep offline changes until acknowledged.

### Question authoring and scoring

- Include a specific learning objective, one unambiguous best answer, plausible distractors and an explanation of the tempting mistake. State runtime or SQL dialect when it changes the result.
- Run deterministic snippets in the intended runtime during authoring. Check complexity claims and edge cases independently. Keep user-submitted code out of the application process.
- For DSA, score correctness, edge cases, time and auxiliary space separately. For architecture, accept multiple defensible designs and reveal a rubric covering assumptions, data flow, failure handling and trade-offs.
- Measure retention using the first answer on a later day. Exclude same-session retries from that metric. Keep metrics personal and avoid leaderboards.

## Release checklist

- [ ] Verify fresh install, existing all-five settings, a custom subset and an unfinished legacy review.
- [ ] Check 1–7 selected topics, five distinct questions per session and full seven-track rotation across two completed sessions.
- [ ] Miss a question twice, resume, correct it and verify a single first-attempt miss.
- [ ] Check consecutive days, a skipped day, midnight, month boundaries and year rollover. Extra practice must never extend a streak.
- [ ] Check small phones, tablet and desktop layouts, keyboard navigation, readable code wrapping and feedback that works without color.
- [ ] Validate unique IDs after M1, question counts, answer mappings, examples and backup recovery.
- [ ] Release privately at the existing URL. Retain the previous build and a compatible storage backup for rollback.

## Suggested first week

Complete the five-question review daily. On two longer study days, use 30–45 minutes for a worked problem. First, solve second distinct maximum in Python and trace duplicates. Next, sketch how DevLingo could sync a streak across two devices. At the end of the week, explain one missed concept from memory before looking at its answer.
