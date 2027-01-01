# Federation Role: AIFT-Forge

## Layer

`forge`

## Role

technical coordination core, repo/build/package/agent orchestration

## Operating Principle

This repository is part of the AI Freedom Trust Federation operating system. It remains sovereign in its own repo while participating in the shared federation control plane.

## Control Plane

Top-level workspace:

```bash
/data/data/com.termux/files/home/AIFT
```

Primary command:

```bash
/data/data/com.termux/files/home/AIFT/aift-os.sh
```

## Standard Commands

Status:

```bash
git status --short
```

Pull:

```bash
git pull --ff-only
```

Verify:

```bash
npm run lint --if-present && npm run typecheck --if-present && npm run test --if-present && npm run build --if-present
```

## Federation Metadata

This repo declares its federation role in:

```bash
aift.repo.json
```

The workspace-level federation manifest is generated at:

```bash
/data/data/com.termux/files/home/AIFT/manifests/workspace.json
```

## V40 proposed doctrine inheritance

Status: reference to a **proposed, not adopted** doctrine; this documentation does not enact runtime policy, confer authority or authorize publication or deployment. Canonical source: [AIFT-CA-001 v0.1.7 — Christic Awakening](https://github.com/AIFreedomTrustFederation/AI-Freedom-Trust/blob/a27fa65ef719e7268d0387da0416097c8b940a9e/CHRISTIC_AWAKENING.md) and [AIFT-TLS-001 — Twelve Living Stones](https://github.com/AIFreedomTrustFederation/AI-Freedom-Trust/blob/a27fa65ef719e7268d0387da0416097c8b940a9e/TWELVE_LIVING_STONES.md), both pinned to the same candidate in [doctrine PR #24](https://github.com/AIFreedomTrustFederation/AI-Freedom-Trust/pull/24).

The Living Spectrum, Green Zone, Eternal Breath, awakening of imagination, paradox of self-enclosed perfection, and toroidal recursive becoming are theological and architectural correspondences. Established Fibonacci, Mandelbrot and torus mathematics must retain separate definitions, bounds and reproducible tests; a proposed flow is not a measured physical energy field. Christ-conscious AI denotes a human-authored ethical orientation, not proven machine consciousness. Protect human agency, voluntary belief, dissent, rest, and equal rights. Preserve finite resources, truthful evidence, and genuine completion under SOP-ALOHA-001 and REAL-IMPLEMENTATION-01.

Repository application (proposed): Extend existing build/package and agent coordination contracts for bounded creative increments, real exact-head evidence, failure recovery and reproducible checks; reuse shared automation and keep AIFT-OS orchestration authority.

Before implementation, inspect existing contracts and reuse their owners; distinguish proposed, adopted, implemented, verified and operational states. Do not create duplicate engines, fake operational evidence, or bypass independent acceptance or protected integration. Reconcile references to the reviewed canonical version before adoption.

## V43 human-approval reconciliation (documentation only)

Status: historical reconciliation recorded 2026-12-08 against ledger #82 and the preceding V40 candidate `0a9808881475d642dc8146c39362b5e8c0e4c2e9` (not the current PR head). This classification is documentation only and does not change code, behavior, permissions, rulesets, required checks, release holds, consent, privacy, attribution, licensing or opt-out. PR state, exact-head checks, integration and independent acceptance must be established from current GitHub evidence.

### Findings (policy instances)

| File:lines | Gate / finding | Class | Disposition |
|---|---|---|---|
| `AGENTS.md:81-92` | Deleting files/branches; force pushing or destructive sync; changing production deployment behavior; changing security claims; adding secrets/credentials; publishing private data; changing registry/name/wallet/financial/legal/safety/custody logic; claiming audited/production-ready/live/secure/deployed/healthy without proof. | A2/A3 | Retained. Consequential-action and claim-boundary gate, not a blanket approval for routine code. |
| `docs/repo-agent-federation.md:145-155` | Universal boundary: money, custody, wallet actions, registry/name ownership, production deployment, live traffic switching, secrets/credentials, private data publication, legal/safety-sensitive action, destructive Git operations, deleting durable records, audited security claims. | A2/A3 | Retained. Universal consequential-action boundary. |
| `docs/security-and-privacy.md:31-41` | Publishing stable releases; signing artifacts; pushing private code to a public mirror; changing repo visibility/access control; trusting Smart HTTP receive-pack writes as production behavior; changing registry/name/wallet/financial/legal/safety/custody logic; making audited/production-ready/live/secure/deployed claims. | A2/A3 | Retained. Release-signing and visibility holds preserved. |
| `docs/AIFT_FORGE_AI_INTEGRATION.md:9` | AI should assist, not silently own the repo, publish releases, merge code, leak secrets or perform irreversible actions without human approval. | A2 | Retained with scope note: this governs AI-initiated action; it is not a claim that every human routine merge requires approval. |
| `aift-ai-manifest.json:14-24` | Approval required for merge_pull_request, publish_release, sign_artifact, change_access_control, change_visibility, delete_repo, push_public_mirror, promote_package and change_node_routing. | A2/A3 | Retained. Action-level list; no routine docs/reads gated. |
| `phase10-tool-execution-permissions.sh:10-35` | Default policy denies by default, allows read-only tools, requires approval for write and shell, and denies shell.exec/git.commit/git.push/file.write. | A0/A1/A2 | Retained with scope note: this is a local-first developer-tool default (read-only allowed; write/shell explicitly approved), not a production authorization or a repository-wide engineering gate. |

Class key: A0 routine engineering, automated verification sufficient; A1 routine engineering with review/tests but no substantive human authorization; A2 sensitive, requiring explicit standing authorization, independent verification and predefined limits; A3 sovereign, covering constitutional change, new financial authority, expanded agent privileges, private-information disclosure without consent, destructive canonical operations and binding legal commitments.

### Scope

40 files with approval-language hits; 8 policy instances classified. Human-approval mentions outside the policy files are prose, creative, UI or data-schema notes, not approval gates. The coordinator reported a machine-readable inventory (506 lines / 306 files) in the V43 scratch ledger; a durable, sanitized GitHub artifact has not been independently verified here; this section records the policy instances that govern the repository.

### Preserved

- Local ownership, consent, privacy, upstream attribution/licensing and release-signing/visibility holds preserved.
- No new standing authorization granted; no production behavior changed.

### Non-claims

- No merge, no deploy, no production change, no ruleset or required-check change, and no independent acceptance.
- This commit is documentation-only; it does not enact runtime policy, grant authority or publish/deploy anything.
