#!/bin/sh
set -eu

SCRIPT_DIR="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
REPO_ROOT="$(CDPATH='' cd -- "$SCRIPT_DIR/.." && pwd)"
. "$SCRIPT_DIR/lib.sh"

usage() {
	cat <<'EOF'
Usage: build-port.sh [--install] [--keep-work] [--no-link] [-h|--help] <category/port>

Build and package a port locally with FreeBSD ports QA checks.

Options:
  --install    Install the built package with pkg add -f
  --keep-work  Preserve WRKDIR after building or installing
  --no-link    Skip automatic herdr plugin link after --install
  -h, --help   Show this help text
EOF
}

do_install=0
keep_work=0
no_link=0
while [ "$#" -gt 0 ]; do
	case "$1" in
	--install)
		do_install=1
		shift
		;;
	--keep-work)
		keep_work=1
		shift
		;;
	--no-link)
		no_link=1
		shift
		;;
	-h|--help)
		usage
		exit 0
		;;
	--)
		shift
		break
		;;
	-*)
		die "Unknown option: $1"
		;;
	*)
		break
		;;
	esac
done

[ "$#" -eq 1 ] || {
	usage >&2
	exit 2
}

origin="$(resolve_port_origin "$1")" || die "Port not found: $1"
portdir="$REPO_ROOT/$origin"

portname="$(port_var "$portdir" PORTNAME)"
pkgfile="$(port_var "$portdir" PKGFILE)"
wrkdir_pkgfile="$(port_var "$portdir" WRKDIR_PKGFILE)"
wrkdir="$(port_var "$portdir" WRKDIR)"

step "1/4 Build and package $origin"
if [ -f "$pkgfile" ] && [ "$pkgfile" != "$wrkdir_pkgfile" ]; then
	rm -f "$pkgfile"
fi
"$MAKE" -C "$portdir" PORTSDIR="$PORTSDIR" clean stage check-plist stage-qa package
if [ ! -f "$pkgfile" ] && [ -n "$wrkdir_pkgfile" ] && [ -f "$wrkdir_pkgfile" ]; then
	mkdir -p "$(dirname "$pkgfile")"
	ln -f "$wrkdir_pkgfile" "$pkgfile" 2>/dev/null || cp -f "$wrkdir_pkgfile" "$pkgfile"
fi
[ -f "$pkgfile" ] || die "Expected package not produced at $pkgfile"

step "2/4 Run portlint"
if command -v portlint >/dev/null 2>&1; then
	pl_out="$(mktemp)"
	pl_rc=0
	(cd "$portdir" && portlint -C > "$pl_out" 2>&1) || pl_rc=$?
	cat "$pl_out"
	if [ "$pl_rc" -ne 0 ] || grep -q '^FATAL:' "$pl_out"; then
		warn "portlint reported FATAL errors above for $origin"
	fi
	rm -f "$pl_out"
else
	printf 'portlint not installed; skipping.\n'
fi

if [ "$do_install" -eq 1 ]; then
	step "3/4 Install $pkgfile"
	if [ "$(id -u)" -eq 0 ]; then
		"$PKG" add -f "$pkgfile"
	elif command -v doas >/dev/null 2>&1; then
		doas "$PKG" add -f "$pkgfile"
	elif command -v sudo >/dev/null 2>&1; then
		sudo "$PKG" add -f "$pkgfile"
	else
		die "Root privileges (doas or sudo) required for --install"
	fi

	manifest="/usr/local/libexec/$portname/herdr-plugin.toml"
	if [ "$no_link" -eq 0 ] && [ -f "$manifest" ]; then
		if [ "$portname" = "ovis" ]; then
			printf 'Note: ovis runs as its own service. Restart it with: ovis stop && ovis start\n'
		else
			"$SCRIPT_DIR/sync-plugins.sh" --link "$portname"
		fi
	fi

	if [ "$keep_work" -eq 0 ]; then
		step "4/4 Clean work directory"
		"$MAKE" -C "$portdir" PORTSDIR="$PORTSDIR" clean
	fi
else
	step "3/4 Package ready"
	printf 'Package: %s\n' "$pkgfile"
	printf 'Install: doas pkg add -f %s\n' "$pkgfile"

	if [ "$keep_work" -eq 0 ]; then
		case "$pkgfile" in
		"$wrkdir"/*)
			printf 'Skipping make clean because %s resides inside %s\n' "$pkgfile" "$wrkdir"
			;;
		*)
			step "4/4 Clean work directory"
			"$MAKE" -C "$portdir" PORTSDIR="$PORTSDIR" clean
			;;
		esac
	fi
fi
