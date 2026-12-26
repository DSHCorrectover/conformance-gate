# conformance-gate

Pinned-vector CI gate for agent settlement verifiers. Vectors are sha256-anchored
and offline-replayable; the gate fails when a code change silently flips a
disposition (including to/from `undecidable`).

**Reference runs of the method (not this tool yet):**
- x402 PR #4921 independent replay - per-case isolation under negative controls (x402-foundation/x402)
- ATDRP second-author corpus - 2 official runs posted with sha256, 2 checker defects surfaced (DSHCorrectover/atdrp-second-author-cases)

**Status**: skeleton. Vector loaders and flip-detector land in v0.1; engagement
wiring (SKU 2) adapts fixtures to your receipt shape. Correctover = independent
verdict data; we test controls, we don't sell them.
