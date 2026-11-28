#!/bin/sh
set -eu

SCRIPT_DIR="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
REPO_ROOT="$(CDPATH='' cd -- "$SCRIPT_DIR/.." && pwd)"
. "$SCRIPT_DIR/lib.sh"

usage() {
	cat <<'EOF'
Usage: bump-port.sh [--build] [--no-crates] [-h|--help] <category/port> [version]

Bump a port in ahze-ports to [version] (or the latest upstream GitHub release),
regenerate distinfo and Cargo crates, and verify clean extract + patch.

Options:
  --build      Run scripts/build-port.sh after a clean patch
  --no-crates  Skip refreshing Makefile.crates / CARGO_CRATES
  -h, --help   Show this help text
EOF
}

do_build=0
no_crates=0
while [ "$#" -gt 0 ]; do
	case "$1" in
	--build)
		do_build=1
		shift
		;;
	--no-crates)
		no_crates=1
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

[ "$#" -ge 1 ] && [ "$#" -le 2 ] || {
	usage >&2
	exit 2
}

origin="$(resolve_port_origin "$1")" || die "Port not found: $1"
portdir="$REPO_ROOT/$origin"
target_ver="${2:-}"

step "1/6 Resolve port and target version ($origin)"
cur_ver="$(port_var "$portdir" DISTVERSION)"
prefix="$(port_var "$portdir" DISTVERSIONPREFIX)"
use_github="$(port_var "$portdir" USE_GITHUB)"
gh_account="$(port_var "$portdir" GH_ACCOUNT)"
gh_project="$(port_var "$portdir" GH_PROJECT)"
uses="$(port_var "$portdir" USES)"

[ -n "$cur_ver" ] || die "$origin/Makefile does not define DISTVERSION"

if [ -z "$target_ver" ]; then
	[ "$use_github" = "yes" ] || die "$origin does not use USE_GITHUB=yes; pass an explicit version"
	target_ver="$(github_latest_version "$gh_account" "$gh_project" "$prefix")" || \
		die "Failed to determine latest GitHub version for $gh_account/$gh_project"
elif [ -n "$prefix" ]; then
	case "$target_ver" in
	"$prefix"*)
		target_ver="${target_ver#"$prefix"}"
		;;
	esac
fi

[ -n "$target_ver" ] || die "Resolved empty target version"

if [ "$target_ver" = "$cur_ver" ]; then
	printf 'Already at %s\n' "$cur_ver"
	exit 0
fi

printf 'Bumping %s: %s -> %s\n' "$origin" "$cur_ver" "$target_ver"

step "2/6 Update Makefile"
python3 - "$portdir/Makefile" "$target_ver" <<'PY'
import re
import sys

makefile_path, new_ver = sys.argv[1:3]
with open(makefile_path, "r", encoding="utf-8") as fh:
    lines = fh.readlines()

updated = []
replaced = 0
for line in lines:
    if re.match(r'^PORTREVISION\s*=', line):
        continue
    m = re.match(r'^(DISTVERSION\s*=\s*)([^\s#]+)(.*)$', line)
    if m:
        newline = "\n" if line.endswith("\n") else ""
        updated.append(f"{m.group(1)}{new_ver}{m.group(3)}{newline}")
        replaced += 1
    else:
        updated.append(line)

if replaced != 1:
    sys.stderr.write(f"ERROR: expected 1 DISTVERSION line in {makefile_path}, found {replaced}\n")
    sys.exit(1)

with open(makefile_path, "w", encoding="utf-8") as fh:
    fh.writelines(updated)
PY

step "3/6 Fetch distinfo (clean makesum)"
"$MAKE" -C "$portdir" PORTSDIR="$PORTSDIR" clean makesum

step "4/6 Refresh language dependencies"
has_cargo=0
has_zig=0
for u in $uses; do
	case "$u" in
	cargo|cargo:*) has_cargo=1 ;;
	zig|zig:*) has_zig=1 ;;
	esac
done

if [ "$has_cargo" -eq 1 ] && [ "$no_crates" -eq 0 ]; then
	if [ -f "$portdir/Makefile.crates" ]; then
		crates_raw="$portdir/.cargo-crates-raw.tmp"
		crates_tmp="$portdir/Makefile.crates.tmp"
		"$MAKE" -C "$portdir" PORTSDIR="$PORTSDIR" cargo-crates > "$crates_raw"
		sed -n '/^CARGO_CRATES=/,$p' "$crates_raw" > "$crates_tmp"
		rm -f "$crates_raw"
		head -n 1 "$crates_tmp" | grep -q '^CARGO_CRATES=' || {
			rm -f "$crates_tmp"
			die "Unexpected output from make cargo-crates for $origin"
		}
		mv "$crates_tmp" "$portdir/Makefile.crates"
		"$MAKE" -C "$portdir" PORTSDIR="$PORTSDIR" makesum
	elif grep -q '^CARGO_CRATES=' "$portdir/Makefile"; then
		crates_raw="$portdir/.cargo-crates-raw.tmp"
		crates_tmp="$portdir/.cargo-crates.tmp"
		"$MAKE" -C "$portdir" PORTSDIR="$PORTSDIR" cargo-crates > "$crates_raw"
		sed -n '/^CARGO_CRATES=/,$p' "$crates_raw" > "$crates_tmp"
		rm -f "$crates_raw"
		head -n 1 "$crates_tmp" | grep -q '^CARGO_CRATES=' || {
			rm -f "$crates_tmp"
			die "Unexpected output from make cargo-crates for $origin"
		}
		python3 - "$portdir/Makefile" "$crates_tmp" <<'PY'
import sys

makefile_path, crates_path = sys.argv[1:3]
with open(makefile_path, "r", encoding="utf-8") as fh:
    lines = fh.readlines()
with open(crates_path, "r", encoding="utf-8") as fh:
    crates_lines = fh.readlines()

out = []
i = 0
replaced = 0
while i < len(lines):
    if lines[i].startswith("CARGO_CRATES="):
        out.extend(crates_lines)
        replaced += 1
        while i < len(lines) and lines[i].rstrip("\r\n").endswith("\\"):
            i += 1
        i += 1
    else:
        out.append(lines[i])
        i += 1

if replaced != 1:
    sys.stderr.write(f"ERROR: expected 1 CARGO_CRATES block in {makefile_path}, found {replaced}\n")
    sys.exit(1)

with open(makefile_path, "w", encoding="utf-8") as fh:
    fh.writelines(out)
PY
		rm -f "$crates_tmp"
		"$MAKE" -C "$portdir" PORTSDIR="$PORTSDIR" makesum
	else
		printf 'No Makefile.crates or inline CARGO_CRATES block found; skipping crate refresh.\n'
	fi
elif [ "$has_cargo" -eq 1 ]; then
	printf 'Skipping Cargo crate refresh (--no-crates).\n'
else
	printf 'No Cargo crates to refresh.\n'
fi

if [ "$has_zig" -eq 1 ]; then
	printf 'Note: USES includes zig. Check GH_TUPLE and run: %s -C %s PORTSDIR=%s make-zig-tuple\n' \
		"$MAKE" "$portdir" "$PORTSDIR"
fi

step "5/6 Test extract and patch"
if ! "$MAKE" -C "$portdir" PORTSDIR="$PORTSDIR" clean extract patch; then
	printf '\nERROR: Patch failed for %s.\n' "$origin" >&2
	printf 'Inspect *.rej files under %s/work and rebase files/patch-* before building.\n' "$portdir" >&2
	exit 1
fi

step "6/6 Summary"
if git -C "$REPO_ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
	git -C "$REPO_ROOT" diff --stat -- "$origin"
fi

if [ "$do_build" -eq 1 ]; then
	exec "$SCRIPT_DIR/build-port.sh" "$origin"
fi

printf 'Next step: ./scripts/build-port.sh %s\n' "$origin"
