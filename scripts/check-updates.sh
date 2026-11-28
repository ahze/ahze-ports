#!/bin/sh
set -eu

SCRIPT_DIR="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
REPO_ROOT="$(CDPATH='' cd -- "$SCRIPT_DIR/.." && pwd)"
. "$SCRIPT_DIR/lib.sh"

usage() {
	cat <<'EOF'
Usage: check-updates.sh [--outdated] [-h|--help] [category/port ...]

Check installed pkg versions, ahze-ports Makefiles, upstream GitHub tags,
and /usr/ports versions side by side.

Options:
  --outdated   Only show ports whose status is not UP_TO_DATE
  -h, --help   Show this help text
EOF
}

outdated_only=0
while [ "$#" -gt 0 ]; do
	case "$1" in
	--outdated)
		outdated_only=1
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

origins=""
if [ "$#" -gt 0 ]; then
	for arg in "$@"; do
		origin="$(resolve_port_origin "$arg")" || die "Port not found: $arg"
		origins="${origins}${origin}
"
	done
else
	origins="$(list_port_origins)"
fi

[ -n "$origins" ] || die "No ports found in $REPO_ROOT"

header_printed=0
shown=0

print_header() {
	if [ "$header_printed" -eq 0 ]; then
		printf '%-26s %-12s %-12s %-12s %-12s %s\n' \
			"PORT" "INSTALLED" "PORTFILE" "UPSTREAM" "/USR/PORTS" "STATUS"
		header_printed=1
	fi
}

OLD_IFS="$IFS"
IFS='
'
for origin in $origins; do
	[ -n "$origin" ] || continue
	IFS="$OLD_IFS"
	portdir="$REPO_ROOT/$origin"

	portname="$(port_var "$portdir" PORTNAME)"
	pkgversion="$(port_var "$portdir" PKGVERSION)"
	distversion="$(port_var "$portdir" DISTVERSION)"
	prefix="$(port_var "$portdir" DISTVERSIONPREFIX)"
	use_github="$(port_var "$portdir" USE_GITHUB)"
	gh_account="$(port_var "$portdir" GH_ACCOUNT)"
	gh_project="$(port_var "$portdir" GH_PROJECT)"

	installed="$("$PKG" query '%v' "$portname" 2>/dev/null || printf '-')"
	[ -n "$installed" ] || installed="-"

	if [ -f "$PORTSDIR/$origin/Makefile" ]; then
		usr_ports="$(port_var "$PORTSDIR/$origin" DISTVERSION)"
		[ -n "$usr_ports" ] || usr_ports="-"
	else
		usr_ports="-"
	fi

	if [ "$use_github" = "yes" ] && [ -n "$gh_account" ] && [ -n "$gh_project" ]; then
		if ! upstream="$(github_latest_version "$gh_account" "$gh_project" "$prefix")"; then
			upstream="ERR"
		fi
	else
		upstream="-"
	fi

	if [ "$use_github" != "yes" ]; then
		status="NON_GH"
	elif [ "$upstream" = "ERR" ] || [ "$upstream" = "-" ] || [ -z "$upstream" ]; then
		status="CHECK_FAILED"
	else
		cmp_up="$("$PKG" version -t "$distversion" "$upstream")"
		case "$cmp_up" in
		'<')
			status="UPDATE"
			;;
		'>')
			status="AHEAD"
			;;
		'=')
			if [ "$installed" = "-" ]; then
				status="NOT_INSTALLED"
			else
				cmp_inst="$("$PKG" version -t "$installed" "$pkgversion")"
				if [ "$cmp_inst" = "<" ]; then
					status="REBUILD"
				else
					status="UP_TO_DATE"
				fi
			fi
			;;
		*)
			status="CHECK_FAILED"
			;;
		esac
	fi

	if [ "$usr_ports" != "-" ]; then
		cmp_ports="$("$PKG" version -t "$usr_ports" "$distversion")"
		if [ "$cmp_ports" = "=" ] || [ "$cmp_ports" = ">" ]; then
			status="${status},PORTS_CAUGHT_UP"
		fi
	fi

	if [ "$outdated_only" -eq 0 ] || [ "$status" != "UP_TO_DATE" ]; then
		print_header
		printf '%-26s %-12s %-12s %-12s %-12s %s\n' \
			"$origin" "$installed" "$pkgversion" "$upstream" "$usr_ports" "$status"
		shown=$((shown + 1))
	fi
	IFS='
'
done
IFS="$OLD_IFS"

if [ "$outdated_only" -eq 1 ] && [ "$shown" -eq 0 ]; then
	printf 'All checked ports are up to date.\n'
fi
