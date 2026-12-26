# conformance-gate

CI gate that **fails your build on silent verifier drift** — pinned, sha256-anchored vectors, run on every push. Errors are not passes.

```yaml
- uses: DSHCorrectover/conformance-gate@v0.1.0
  with:
    vectors: vectors.json          # sha256-anchored fixture suite
    endpoint: ./your-verifier.sh   # JSON request on stdin, {"disposition"} on stdout
```

Three dispositions: `allowed` / `blocked` / `undecidable`. A silent flip — including across the undecidable boundary — turns the build red with the exact vector id and before/after values.

## Self-verifying

The gate's own CI catches a deliberately injected silent flip (and refuses to pass on verifier errors). Red/green are both real evidence.

## Beyond the open fixtures

The public suite here is a minimal sample. Production verifiers drift faster than public suites update. For **pinned-vector suites scoped to your deployment** — settlement/replay/evidence-layer verifiers, per-vector SHAs, divergence findings with root cause — see the paid engagement: **[Sprint audit](https://correctover.pages.dev/checkout)** (fixed-scope, prepay).

Private replay of every published vector is free, forever: clone, `sha256sum -c MANIFEST.sha256`, run. The gate only sells the part that costs real work — your deployment, your vectors, your verdicts.

MIT (code). Fixture data CC0.
