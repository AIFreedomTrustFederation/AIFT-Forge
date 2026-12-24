# Living Genome Package

This package is the AIFT-Forge portable packaging increment for the Aetherion
Living Genome. It bundles the canonical Flight Paper manifest/schema/projection,
the Genesis Living Genome/Tree/Living Atlas manifests, the Genesis license, the
ontology, dependency metadata, and P0 evidence. It does not bundle private
records, credentials, administrative permissions, or monetary balances.

## Build

From the AIFT-Forge repository root:

```bash
npm run living-genome:build
```

This writes `packages/living-genome/dist/aift-living-genome-0.1.1.tar.gz` and
`packages/living-genome/dist/aift-living-genome-0.1.1.package.json`. The build
is deterministic: fixed source commits, sorted paths, zero mtime/ownership, and
`gzip -n`.

## Verify

```bash
npm run living-genome:verify
```

Verification extracts the archive, checks the archive and manifest digests,
validates the dependency closure and hashes, rejects forbidden private-record
keys, and re-checks the pinned Flight Paper/Genesis source digests. It does not
use the network.

## Check committed package

```bash
npm run living-genome:check
```

Rebuilds in a temporary directory and compares the committed archive and
metadata byte-for-byte.

## Boundaries

- This is an alpha/draft package, not a stable release, signed release, or
  production deployment.
- The package is a deterministic evidence bundle, not a runtime executor.
- The Genesis license is included. AI-Freedom-Trust and AIFT-Forge did not
  expose an explicit license file in the inspected revisions; this package
  therefore does not assert a license grant for their material beyond their
  existing repository terms.
- No independent acceptance or production authorization is claimed.

## Provenance correction (0.1.1 candidate)

The 0.1.0 archive and sidecar remain intact as historical evidence. The 0.1.1
candidate binds each upstream source separately: the Flight Paper manuscript
revision and generated manifest/projection revision, the historical Forge
dependency baseline and generator base revision plus exact generator digest,
the Genesis source snapshot, and the CDR-001 ontology revision. Forge's
`commit` remains a dependency-baseline compatibility field, not a claim about
the generator revision. Offline verification checks internal pin and digest
consistency; upstream Git object resolution and byte comparisons are separate
acceptance evidence. None of these checks grants training rights or confers
execution, monetary, or production authority.
