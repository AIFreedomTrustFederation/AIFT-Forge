# AIFT UXI integration foundation

Read the [architecture, dependency admission and rollout contract](../../docs/UXI-INTEGRATION.md) and [engineering ledger](https://github.com/AIFreedomTrustFederation/www.aifreedomtrust.com/issues/122).

This portable, dependency-free ESM inventory and planner **does not install or execute any design tool**. It catalogs existing Federation source owners, optional upstream candidates and planned consumers. The canonical OS UXI implementation remains in AIFT-OS; capabilities listed here are not granted or commissioned.

Run from repository root:

    node packages/uxi-integration/cli.mjs verify
    node packages/uxi-integration/cli.mjs plan cortex-studio

All required plan nodes are source observations, not operational readiness. Optional candidates remain excluded from the required plan order. Unknown or unsafe policy/inventory data fails closed. The regular Forge Vitest suite covers the package without introducing new npm dependencies, package manager workspaces, or deployment changes.
