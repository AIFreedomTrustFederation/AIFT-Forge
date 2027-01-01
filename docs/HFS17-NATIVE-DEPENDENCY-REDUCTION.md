# HFS17 — Native dependency reduction in AIFT-Forge

Status: proposed integration plan; no new runtime or scanner.

Reuse the existing [AIFT-OS HFS17 census](https://github.com/AIFreedomTrustFederation/AIFT-OS/blob/main/tools/hfs17_dependency_census.py), SBOM and acceptance workflow. Its AIFT-OS-specific archival rules must not be assumed valid for Forge without inspecting actual workspace and historical manifest boundaries.

## Verified starting checkpoint
PRs #47 and #54 are merged and their Local QA workflows passed. Default-branch pnpm-lock.yaml contains cross-spawn 7.1.2 and tar 7.5.24; package-lock.json contains cross-spawn 7.1.2. Exact Dependabot closure and current advisory ranges remain to be independently read back.

## Priority sequence
1. Obtain authenticated advisory records and exact default-branch revision; distinguish active runtime, build/test, optional and historical surfaces.
2. Inventory direct and transitive dependency paths for npm and pnpm independently. Preserve the Termux install profile.
3. Identify unused dependencies through source imports, dynamic loading, scripts, workspace manifests and build/runtime evidence. Do not infer removability from absence of static imports alone.
4. Prefer removing unused packages and reusing existing Federation capabilities. Retain mature security/protocol libraries where replacement would increase risk.
5. Regenerate affected lockfiles with the corresponding package manager; never hand-edit integrity values. Run npm ci --ignore-scripts, npm run qa:local, git diff --check, and applicable workspace gates.
6. Record before/after unique package and advisory counts, dependency paths, exact revisions, SBOM, tests, and remaining risks. Require independent acceptance and post-merge alert readback.

No new dependencies, purchases, competing scanners, blanket advisory dismissals, or production changes are authorized by this plan. Coordinate via website issue #82. Dependency budgets must be baseline-driven and allow reviewed security exceptions.
