# ahze-ports

Personal local FreeBSD ports overlay for tools maintained on `saturn` outside `daemonless/freebsd-ports`.

## Ports

- `sysutils/ovis`: Browser and phone client for `herdr` (native FreeBSD Bun compiled server + Rust PTY sidecar).
- `sysutils/herdr-reviewr`: Terminal diff review pane and inline comment tool for `herdr`.

## Building locally

```sh
cd sysutils/<port>
make PORTSDIR=/usr/ports clean stage check-plist stage-qa package
```
