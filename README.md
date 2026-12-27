# Bug reproduction: two steps that suspend with the same resume label silently collapse into one

`.parallel([a, b])`, both arms suspend with the **same** resume label `approve`.
Both arms are pending, but the stored run keeps a single entry
`{"approve": {"stepId": "b"}}`. Arm `a` is still `suspended`, yet no label points at
it, so it can never be resumed by label.

Nothing reports the collision: no error, no warning, and the public state reader
returns the collapsed map as if it were complete.

## Expected vs actual

| | suspended steps | `resumeLabels` |
| --- | --- | --- |
| Expected | `a`, `b` | one entry per pending approval |
| **Actual** | `a`, `b` | `{"approve": {"stepId": "b"}}` |

| Call | Expected | **Actual** |
| --- | --- | --- |
| `resume({ label: 'approve' })` | ambiguous, should be reported | resumes `b` |
| resuming `a` by label | possible | **impossible** |

## Steps to reproduce

```bash
npm install
npm run repro
```

Output:

```
suspended steps        = ["a","b"]
resume labels reported = {"approve":{"stepId":"b"}}
arm statuses           = {"a":"suspended","b":"suspended"}
step invocations       = ["a<-fresh","b<-fresh"]

resume {label: approve} -> suspended (no error)
step invocations        = ["a<-fresh","b<-fresh","b<-alice"]
still suspended         = ["a"]

arm a is unreachable by label: true
```

Both arms suspended, both registered `approve`, and the second registration replaced
the first. `alice`'s approval reached `b`; `a` stays suspended with no label.

No API keys, no LLM provider, no database and no Docker services are needed.
`InMemoryStore` is used and the workflow contains no agent or tool.

## Why this matters

A resume label exists to name one pending approval. Reusing one label across steps is
a natural mistake — for example an approval gate shared by two arms, or a step whose
label does not include the item it is waiting on. The collision is silent, and the
approval that was waiting for `a` can no longer be delivered by the label it was
given.

The same collapse happens in `.foreach(step, { concurrency: 3 })` when every
iteration suspends with the same label: three iterations register, one entry is
kept, and the other two are unreachable by label.

## Files

| File | Purpose |
| --- | --- |
| `repro.ts` | Starts a run, prints the stored labels, then resumes by the shared label |
| `src/mastra/workflows/approvals.ts` | The `.parallel()` block and its two identically labelled steps |
| `src/mastra/index.ts` | Mastra instance (`InMemoryStore`, no logger) |

## Environment

- `@mastra/core` 1.91.0 (also reproduced on 1.92.0-alpha.19)
- `zod` 4.6.7
- Node v24.24.0, npm 11.21.3
- OS: Linux (Ubuntu 22.04)
- Package manager: npm
