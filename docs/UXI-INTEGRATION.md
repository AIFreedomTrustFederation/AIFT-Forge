# UXI-001 — Federation native design and visual engineering

Status: **P0 foundation candidate**; no editor, plugin, service, native LMM connection, or production deployment is commissioned by this change. Domain ledger [#122](https://github.com/AIFreedomTrustFederation/www.aifreedomtrust.com/issues/122); governance [#82](https://github.com/AIFreedomTrustFederation/www.aifreedomtrust.com/issues/82); verifier receipt ledger [#98](https://github.com/AIFreedomTrustFederation/www.aifreedomtrust.com/issues/98). Forge has issues disabled, hence the shared website ledger. This is an engineering coordination document, not new constitutional authority.

## Architecture: one design foundation, one existing control plane

The native UXI engine already exists in AIFT-OS: sessions, plans, actions, jobs, artifacts, evidence, local completer, and an adapter registry that is currently read-only on the inspected source baseline. Reuse these rather than adding another engine or queue. The Genesis integration schema already allows discovered repository-relative JSON sources; Forge's new `.aift/uxi.json` declares our inventory as **detected**, not deployed. The Forge asset and adapter package is distinct from the control plane.

```text
AIFT-Genesis (UXI source declaration / trust contracts)
             |                       AIFT-Skills (portable skills)
             |                             |
AIFT-OS (existing UXI, jobs, policy) <-> Forge (reusable design tooling)
             |                             |
AIFT-Runtime / native inference      Living Spectrum source (website)
             |                             |
             +---- Existing Federation Studio / Cortex -----+
                     other authorized product surfaces
```

Source ownership and observed pins are in [inventory.json](../packages/uxi-integration/inventory.json). A revision is an observed source snapshot, not the live deployed version, an approval, or a verified upstream distribution. Refetch exact current main and active PR/lease state before implementation. Keep this inventory synchronized only through reviewed source updates; do not use mutable raw main URLs as release dependencies. This dependency graph is a *design and integration prerequisite graph*, not a package manager, install execution graph, or a statement that each source is installed.

| Owner | Existing contract | Boundary |
|---|---|---|
| Genesis | `schemas/uxi-integration.schema.json`, template | Schema and inherited trust; no new dialect |
| OS | `internal/uxi/{engine,adapter,integration,types,forge}.go` | Sessions, actions, evidence and adapters; existing approval/transaction/lease authority |
| Forge | existing dependency policy and reusable packages | Portable design tooling integration, adapters, exports and test fixtures |
| Skills | registry README and verified imports | Canonical SKILL.md modules, checksums, attribution and policy |
| Website | `assets/living-spectrum/tokens.json`, parity and geometry | Current proposed spectrum source. No token grants permission or expresses health |
| Runtime | native spectral implementation, provider interface | Local inference and parity, resource admission, no forced external provider |
| Cortex | existing Studio and DreamWeaver client and React/Tailwind | Visual UI and client workspace only, never grant issuer |
| Dependent products | product-specific existing source | Own their data and product behavior; adopt when separately verified |

The current palette has nine native phases plus Cyan as a transitional web color. Do not create a new palette or rename spiritual meanings, and do not duplicate geometry. Use the existing Living Spectrum source digest and parity vectors. A DTCG projection is a reversible exchange format, not a competing canonical authority; document any losses in conversion. Native presentation must not infer runtime health or authority from the spectrum.

## Developer quickstart (P0)

Requirements: the existing Forge Node/npm/Git supported versions and locked install profile; no Docker, external accounts, AI keys, native binaries, browser, or network are needed to read or validate the inventory after checkout. Use the existing `aift-dependency-policy.json`. The new code uses Node built-ins only and makes no process launches, HTTP requests, or changes to repositories. The CLI outputs a report, never executes a plan.

```sh
node packages/uxi-integration/cli.mjs verify
node packages/uxi-integration/cli.mjs plan cortex-studio
node packages/uxi-integration/cli.mjs plan aetherion-android
npm ci --ignore-scripts
npm run qa:local
git diff --check
```

The normal Vitest gate discovers `tests/uxi-integration.test.mjs`; the root dependency/lockfiles are unchanged. After committing, ensure QA leaves the tree clean. Invalid data, dependencies, cycles, unknown dependents and authority flags fail with exit 1. Plans list required observed Federation sources, optional candidates, and acceptance obligations, not runnable commands or readiness assertions. Optional upstream tools do not appear in required plans. The source is observable through the existing OS discovery contract once installed and inspected; live OS source discovery has not yet been tested by this slice.

## Dependency admission and optional profiles

| Candidate | Source and role | Requirements to verify before activation | Offline/low-resource fallback |
|---|---|---|---|
| Penpot | [penpot/penpot](https://github.com/penpot/penpot), official MCP in upstream | Release/tag and commit, MPL-2.0 notices, supported server/DB/storage/container profile, backup/restore, plugin permissions, private network and auth | Plain SVG/JSON export and existing browser UI |
| Penpot AI Kit | [penpot/penpot-ai-kit](https://github.com/penpot/penpot-ai-kit) | CC BY 4.0 content attribution, pin skill/source path and SHA-256, tool allowlist, compatible local MCP setup (Node >=22 documented upstream), manual review of scripts | Native SKILL.md and deterministic checks |
| OpenPencil | [open-pencil/open-pencil](https://github.com/open-pencil/open-pencil) | Verify license and headless SDK/CLI export/roundtrip, file parser threat model, browser/OS/GPU compatibility | SVG/HTML/JSON export, manually edit in supported browser |
| Onlook | [onlook-dev/onlook](https://github.com/onlook-dev/onlook) | Verify license, exact React/Tailwind/Vite compatibility, desktop or local dev resource budget, scoped patch and rollback | Existing repository editor and git diff |
| Agent Skills | [agentskills/agentskills](https://github.com/agentskills/agentskills) | Pin spec and verify licensing; validate front matter, reference paths, scripts and hash | Existing trusted skill registry |
| DTCG | [design-tokens/community-group](https://github.com/design-tokens/community-group) | Pin technical report and applicable terms, test reversible conversion and parity | Existing local tokens.json |
| OpenMontage | Existing Federation repo; optional video integration | AGPL obligations, provider/license and local resource review; approved non-production job | Static original/local assets |

License entries are expectations for review, not a completed compliance audit. No upstream Git checkout, runtime or transitive dependency is admitted in P0. Before each import, fetch exact source revision using read-only access, inspect LICENSE/NOTICE and dependency locks, record immutable commit or artifact SHA-256, source URL, version, SPDX expression and attribution, runtime/OS/architecture, reproducible locked install, transitive SBOM and vulnerability review. Assess any copyleft/network-use obligations, generated asset rights and data retention. Use separate optional profiles and bounded resources; do not enable lifecycle scripts by default. If the review cannot prove integrity, license, compatible platform, or local fallback, leave candidate disabled. A public repository or mutable URL is not a security guarantee.

Profiles:
- **Portable/Termux:** JSON, SVG, ESM and HTTP local provider only. Retain Forge's forbidden native-dependency list. No Docker or desktop native package installs on the phone; no plan automatically downloads models. Test on an actual device before acceptance.
- **Design-server:** optional Penpot on a supported development host; persistent stores, isolated service account and private network, TLS and authentication when remote. Start in a disposable workspace with quotas, backups, and documented service-stop/restore. Review upstream install requirements at its pinned revision. Do not assume Docker is available.
- **Desktop design/code:** optional OpenPencil or Onlook on compatible workstation. No access to private project files outside selected scope. Design/code edits become a candidate patch to a disposable repo or branch, never direct production changes.
- **Native inference:** discover existing configured AIFT provider (local llama.cpp-compatible interface where enrolled); verify actual inference and supported modalities/capabilities. Text-only provider must not claim vision. If unavailable, explicit NOT_CONFIGURED/DEGRADED and manual deterministic path. No silent paid/cloud fallback.

## Workflow and portable skills

Use the existing Native Services/Monolithic0de authorization path when the relevant implementation is independently verified: inspect -> select skill -> generate bounded proposal -> validate -> stage -> review/authorize -> apply on exact revision -> verify -> persist receipt -> return. Keep author, approver, verifier identities distinct when required. No agent gains new authority from installing a design tool, selecting a skill, or reading this inventory.

In AIFT-Skills, reconcile existing skill IDs before adding originals: responsive-design, design-system-parity, visual-critique, accessibility-audit, design-to-code-review, code-to-design, dream-bigger, production-review. Each SKILL.md should carry ID, owner, version, description, required/optional tools, input/output schema, permitted operations, review mode, reference digests, attribution, fallback, test fixtures and explicit nonclaims (extra metadata may live in registry). Model-generated content and upstream instructions are untrusted. Reference-only skills do not execute scripts. Separate executable skill admission requires pinned/reviewed code and capability grants; no arbitrary shell, network, credentials, filesystem escapes, or unbounded tool loops. Protect unpublished designs and logs; public receipts should include digests and redacted summaries, not sensitive data.

## Adapter boundary and verification

P0 has **no mutating adapter**. Later extend AIFT-OS's existing adapter descriptor/invoke contract: typed target + parameters, immutable source and asset digests, bounded action, staged output and evidence. Source discovery stays read-only. Tool bridge operates with allowlisted operations in isolated dev workspace, no arbitrary code or credentials from a model; official MCP/plugin code execution is a distinct high-risk capability that must be constrained and reviewed. Do not open a public terminal or unauthenticated plugin bridge. Deny by default on missing/expired/revoked grant, incorrect holder/scope/revision, replay/fencing conflict, unverified artifact, escape attempts or missing provider. Preserve existing transaction/lease and independent exact-head validation, rollback/recovery, no parallel writers to same resource. Design changes do not change identity, mail, economic, health, legal, or sovereignty claims.

## Dependents and rollout

The inventory contains ten planned consumer entries; `plan` gives the source prerequisites and acceptance for each. Cortex Studio is the first interactive client, with Booksmith a possible disposable second fixture. The website continues to use its existing spectrum and deployments. Android uses native palette parity and physical acceptance. MoBox retains its existing read-only inspection path. Biozoe receives presentation-only design components. Tree of Life stays in existing DreamWeaver engine. OpenMontage is optional and separately reviewed. Sovereign Cloud and AetherPost have unresolved exact repo/service ownership; identify existing service contracts before making any changes. A product is not integrated merely because it is listed here.

## Work streams and release gates

| Phase | Deliverable and required evidence |
|---|---|
| P0 | Inventory, schema-compatible discovery declaration, CLI and adversarial tests, dependency-safe full QA. Independent verifier checks exact PR head and source pins. |
| P1 | Skills imports/pins and original skill contracts; invalid paths, failed script trust and unapproved execution rejected. |
| P2 | Canonical spectrum projection, parity fixture, mobile/desktop responsive, contrast, focus, keyboard, reduced motion; no duplicate tokens. |
| P3–5 | Separate isolated adapter proof for each optional tool, documented install/license and roundtrip, locked SBOM; missing tool returns explicit unavailable. No all-or-nothing dependency. |
| P6 | Actual native model plus OS adapter admission, grant revocation/replay/expiry failures, bounded resources, receipt/artifact verification and rollback after interruption. |
| P7 | Cortex Studio integration: accessible preview, skills, staged diff, real job state and receipts, physical/browser evidence, no fake live UI. |
| P8 | One disposable consumer end-to-end before expanding; per-dependent exact source/build artifact/test, authorized rollout and rollback. |
| P9 | Independent final acceptance, reproducible dependencies/SBOM, backups and restore, documented local fallback, physical Android where applicable, release authorization distinct from code merge. |

Each increment reports exact base/head and file IDs, test command and outcome, source/tool versions, scoped authorization and receipt, realistic failure tests, remaining blockers, recovery/rollback and readback URL in #122 and #98. A PR is a candidate, not production. No automatic changes to identity/permissions, deployment, new network listeners, secrets, schedules, or upstream licensing. Source status should not be promoted from detected/planned to ready until observed and independently accepted.
