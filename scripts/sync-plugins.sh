#!/bin/sh
set -eu

SCRIPT_DIR="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
REPO_ROOT="$(CDPATH='' cd -- "$SCRIPT_DIR/.." && pwd)"
. "$SCRIPT_DIR/lib.sh"

usage() {
	cat <<'EOF'
Usage: sync-plugins.sh [--link] [-h|--help] [portname ...]

Audit installed /usr/local/libexec/*/herdr-plugin.toml manifests against
`herdr plugin list`. Read-only unless --link is specified.

Options:
  --link       Link installed but unlinked plugins via `herdr plugin link`
  -h, --help   Show this help text
EOF
}

do_link=0
while [ "$#" -gt 0 ]; do
	case "$1" in
	--link)
		do_link=1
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

explicit_targets=""
if [ "$#" -gt 0 ]; then
	for arg in "$@"; do
		if origin="$(resolve_port_origin "$arg" 2>/dev/null)"; then
			pname="$(port_var "$REPO_ROOT/$origin" PORTNAME)"
		else
			pname="$arg"
		fi
		explicit_targets="${explicit_targets} ${pname}"
	done
fi

plugin_ports=""
for origin in $(list_port_origins); do
	portdir="$REPO_ROOT/$origin"
	portname="$(port_var "$portdir" PORTNAME)"
	is_plugin=0
	if grep -q 'herdr-plugin\.toml' "$portdir/Makefile" 2>/dev/null || \
		grep -q 'herdr-plugin\.toml' "$portdir/pkg-plist" 2>/dev/null || \
		grep -qr 'herdr-plugin\.toml' "$portdir/files" 2>/dev/null || \
		[ -f "/usr/local/libexec/$portname/herdr-plugin.toml" ]; then
		is_plugin=1
	fi
	if [ "$is_plugin" -eq 1 ]; then
		if [ -n "$explicit_targets" ]; then
			case " $explicit_targets " in
			*" $portname "*) ;;
			*) continue ;;
			esac
		fi
		plugin_ports="${plugin_ports}${origin}:${portname}
"
	fi
done

[ -n "$plugin_ports" ] || die "No matching plugin ports found"

herdr_available=1
herdr_list=""
if command -v herdr >/dev/null 2>&1; then
	if ! herdr_list="$(herdr plugin list 2>/dev/null)"; then
		herdr_available=0
		warn "herdr plugin list failed; is the herdr server running?"
	fi
else
	herdr_available=0
	warn "herdr binary not found in PATH"
fi

herdr_link_state() {
	_root="$1"
	if [ "$herdr_available" -eq 0 ]; then
		printf 'HERDR_UNAVAILABLE'
		return
	fi
	_line="$(printf '%s\n' "$herdr_list" | grep -F "[local:${_root}]" | head -n 1 || true)"
	if [ -z "$_line" ]; then
		printf 'NOT_LINKED'
		return
	fi
	case "$_line" in
	*" disabled [local:"*) printf 'LINKED (disabled)' ;;
	*) printf 'LINKED (enabled)' ;;
	esac
}

printf '%-26s %-55s %s\n' "PORT" "MANIFEST" "HERDR_STATUS"

OLD_IFS="$IFS"
IFS='
'
for entry in $plugin_ports; do
	[ -n "$entry" ] || continue
	IFS="$OLD_IFS"
	origin="${entry%%:*}"
	portname="${entry#*:}"
	root="/usr/local/libexec/$portname"
	manifest="$root/herdr-plugin.toml"

	if [ ! -f "$manifest" ]; then
		printf '%-26s %-55s %s\n' "$origin" "-" "NOT_INSTALLED"
		IFS='
'
		continue
	fi

	state="$(herdr_link_state "$root")"
	display_state="$state"
	if [ "$state" = "NOT_LINKED" ] && [ "$portname" = "ovis" ]; then
		display_state="NOT_LINKED (standalone server)"
	fi

	printf '%-26s %-55s %s\n' "$origin" "$manifest" "$display_state"

	if [ "$do_link" -eq 1 ] && [ "$state" = "NOT_LINKED" ]; then
		if [ "$herdr_available" -eq 0 ]; then
			die "Cannot link $portname because herdr plugin list is unavailable"
		fi
		if [ "$portname" = "ovis" ] && [ -z "$explicit_targets" ]; then
			printf 'Skipping %s (standalone server; pass "%s" explicitly to link)\n' "$portname" "$portname"
		else
			printf 'Linking %s -> %s\n' "$portname" "$root"
			herdr plugin link "$root"
		fi
	fi
	IFS='
'
done
IFS="$OLD_IFS"
