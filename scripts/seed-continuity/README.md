# Termux seed tool preservation baseline

These two generic source tools are exact copies of the founder's checksum-verified Termux files. This directory is a preservation checkpoint, not an installed or scheduled service. Use this baseline when reconciling V60 implementations rather than creating parallel tools.

| File | SHA-256 |
|---|---|
| baseline/aift-federation-sync.py | 9d50cfe417908cb7b2f5297f8554f46e77244f91a784222b12170f1a228f8c5d |
| baseline/aift-termux-seed-scan.sh | 52a5afd265b82d5824547f7572055e8ea490fcf0b2d85c03c9da4aa8a06f4bf8 |

The scanner completed a founder-operated device inventory. Its output is private and is not committed. Repository divergence uses cached upstream refs, and excluded directories, historical checkouts and status failures require separate handling. The synchronizer is an authenticated, read-only source snapshot tool, not a Git push or full recovery mechanism. Successful live organization-wide snapshot synchronization has not been established here. Do not run bulk archive or bundle mode on low-storage devices without reviewing capacity. Neither tool should be exposed through a public web endpoint.

Syntax checks passed locally; fetched GitHub blob identities matched the original local source bytes. Full Forge QA and independent review remain required. No service changes, credentials, user device report, operational databases or local filesystem archive are included. Future V60 work should harden path/symlink handling, bounded archive validation, report classification, and integration with existing Forge/OS/VPS contracts before scheduling or enabling recovery operations.

Coordination: https://github.com/AIFreedomTrustFederation/www.aifreedomtrust.com/issues/82#issuecomment-7579196184
