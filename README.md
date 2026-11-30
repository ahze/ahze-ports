# ahze-ports

Personal local FreeBSD ports overlay for `herdr`, `herdr-core`, `ovis`, and Herdr plugins maintained on `saturn` outside `daemonless/freebsd-ports`. Builds run directly via `make PORTSDIR=/usr/ports` without `poudriere` or scheduled automation.

## Ports

- `sysutils/herdr`: Terminal workspace manager for AI coding agents (tracked until `/usr/ports` catches up).
- `sysutils/herdr-core`: Standalone terminal runtime (`hc`) for AI coding agents (tracked until `/usr/ports` catches up).
- `sysutils/ovis`: Browser and phone client for `herdr` (native FreeBSD Bun compiled server + Rust PTY sidecar).
- `sysutils/herdr-reviewr`: Terminal diff review pane and inline comment tool for `herdr`.
- `sysutils/herdr-auto-title`: Automatic tab and pane naming plugin for `herdr`.
- `sysutils/herdr-automations`: Cron-scheduled YAML agent prompts and worktree runner for `herdr`.
- `sysutils/herdr-workflows`: Linear YAML workflow runner for `herdr` panes.
- `sysutils/herdr-bar`: Fuzzy command bar navigator for `herdr` tabs, panes, and agents.
- `sysutils/tsk`: Shared terminal task board and CLI for humans and coding agents.
- `sysutils/herdr-agent-usage`: Credential-scoped AI usage and context monitor for `herdr`.
- `sysutils/plannotator-tui`: Terminal TUI for annotating Markdown documents and git diffs.
- `sysutils/herdr-annotate`: Terminal selection, document, and diff annotation plugin for `herdr`.
- `sysutils/memex`: Transcript search and session desk plugin for `herdr`.

## Maintenance Workflow

Check installed, portfile, upstream GitHub, and `/usr/ports` versions:

```sh
./scripts/check-updates.sh
./scripts/check-updates.sh --outdated
```

Bump a port to a specific version or the latest upstream GitHub release, regenerate `distinfo` and Cargo crates, and verify clean extract + patch:

```sh
./scripts/bump-port.sh sysutils/ovis
./scripts/bump-port.sh --build sysutils/herdr-reviewr 0.52.2
```

Build, check plist/QA, lint, and optionally install a port:

```sh
./scripts/build-port.sh sysutils/herdr-reviewr
./scripts/build-port.sh --install sysutils/herdr-reviewr
```

Audit or link installed plugin manifests under `/usr/local/libexec/*/herdr-plugin.toml` with `herdr`:

```sh
./scripts/sync-plugins.sh
./scripts/sync-plugins.sh --link
```
