# mc-remote Common Tooling

**🌐 Languages:** [日本語 (SSOT)](../README.md) | **English**

> [!NOTE]
> **🌐 Language Policy**
> This repository maintains its canonical root [README.md](../README.md) in Japanese as the Single Source of Truth (SSOT) for system design, while localized README editions (`README_L10N/README.<locale>.md`) are rolling out anchored on reviewed English. Multi-language contributions in Issues and Pull Requests are welcome — see our [Language Policy](https://github.com/Naohiro2g/mc-remote-knowledge/blob/main/LANGUAGE_POLICY.md) for details.

This repository develops the shared wire types, verification fixtures, observation screen (WireScope), and browser relay (Bridge) used by mc-remote (Minecraft Remote) Clients.
For usage instructions for Scratch, Python, and Java Clients, see each Client's own guide. Published wire API references are available in the [Official API Reference](https://mc-remote.com/api/).

## Local Development

Install the Node.js version specified in `.nvmrc` and run the following commands at the repository root:

```sh
npm ci
npm run build
npm test
```

## Code Layout

| Path | Role |
| --- | --- |
| [Protocol](../packages/protocol/README.md) | Wire types, constants, shared fixtures, and owner tests |
| [WireScope](../packages/live/README.md) | Shared read-only observer UI, library, adapters, fixtures, and ZIP artifact builder |
| [Bridge](../packages/bridge/README.md) | Transparent WebSocket-to-TCP relay, configuration, tests, and fixtures |
| [Release manifest](../schemas/README.md) | Public release artifact schemas, shared fixtures, and consistency check reference |

Scratch-specific observation generation, handoff, launcher UI, and VM/GUI code live in the [Scratch repository](https://github.com/Naohiro2g/scratch-editor).
The packages in this repository are not published to npm. Fixtures are pinned by exact Git commit, and WireScope is consumed via the SHA-256 digests of its ZIP archive and detached manifest.
Package versions here are managed separately from each Client's release version.

## Consuming Artifacts

The `main` branch CI builds and tests all three packages, then packages the WireScope ZIP, detached manifest, and Bridge OCI archive into a per-commit workflow artifact.
`candidate-manifest.json` records the source commit, each file's byte size and SHA-256, and the Bridge OCI digest.
Workflow artifacts are retained for 90 days. For public releases, the Scratch collection workflow verifies pinned outputs before placing them in GitHub Releases and the OCI registry.

Ownership history and migration mapping are recorded in [MIGRATION_ja.md](../MIGRATION_ja.md) (Japanese), and the canonical design SSOT lives in [mc-remote-knowledge](https://github.com/Naohiro2g/mc-remote-knowledge).

## License

This repository is licensed under [AGPL-3.0-only](../LICENSE), except for the [Protocol shared fixtures directory](../packages/protocol/test/fixtures/), which is licensed under the [MIT License](../packages/protocol/test/fixtures/LICENSE). Everything outside that directory remains AGPL-3.0-only.

## Generating Release Candidates

Passing `release_version` (for example `v2321.2.0`) to the CI `workflow_dispatch` trigger builds the Bridge OCI archive and the WireScope ZIP/manifest from that ref and uploads them as Actions artifacts.
The Bridge OCI version label uses the requested version, and the revision label records the actual source commit.
Normal push and pull request CI runs use `sha-<commit>` as the version label.
Candidate generation does not publish any Git tag, GitHub Release, or registry image.

```sh
gh workflow run ci.yml --ref <candidate-branch> -f release_version=v2321.2.0
```
