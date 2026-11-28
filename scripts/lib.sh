# Shared POSIX shell helpers for ahze-ports scripts.

PORTSDIR="${PORTSDIR:-/usr/ports}"
MAKE="${MAKE:-/usr/bin/make}"
PKG="${PKG:-/usr/sbin/pkg}"

die() {
	printf 'ERROR: %s\n' "$*" >&2
	exit 1
}

warn() {
	printf 'WARNING: %s\n' "$*" >&2
}

step() {
	printf '\n==> %s\n' "$*"
}

resolve_port_origin() {
	_arg="${1%/}"
	[ -n "$_arg" ] || return 1
	if [ -f "$REPO_ROOT/$_arg/Makefile" ]; then
		printf '%s\n' "$_arg"
		return 0
	fi
	case "$_arg" in
	*/*)
		return 1
		;;
	*)
		if [ -f "$REPO_ROOT/sysutils/$_arg/Makefile" ]; then
			printf 'sysutils/%s\n' "$_arg"
			return 0
		fi
		;;
	esac
	return 1
}

list_port_origins() {
	(
		cd "$REPO_ROOT" || exit 1
		for _mf in */*/Makefile; do
			[ -f "$_mf" ] || continue
			case "$_mf" in
			.git/*|*/work/*|scripts/*) continue ;;
			esac
			printf '%s\n' "${_mf%/Makefile}"
		done | sort
	)
}

port_var() {
	_portdir="$1"
	_var="$2"
	"$MAKE" -C "$_portdir" PORTSDIR="$PORTSDIR" -V "$_var"
}

github_latest_version() {
	_account="$1"
	_project="$2"
	_prefix="$3"
	python3 - "$_account" "$_project" "$_prefix" "$PKG" <<'PY'
import base64
import json
import re
import subprocess
import sys

account, project, prefix, pkg_bin = sys.argv[1:5]

def gh_json(endpoint):
    res = subprocess.run(
        ["gh", "api", endpoint],
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        return res.returncode, res.stderr.strip(), None
    try:
        return 0, "", json.loads(res.stdout)
    except json.JSONDecodeError as exc:
        return 1, str(exc), None

def strip_if_matches(tag):
    if not tag or not tag.startswith(prefix):
        return None
    rest = tag[len(prefix):]
    if not rest or not rest[0].isdigit():
        return None
    return rest

def is_prerelease_tag(ver):
    return bool(re.search(r'(?i)(?:^|[._-])(alpha|beta|rc|pre|preview|dev)(?:[._0-9-]|$)', ver))

def pkg_gt(a, b):
    res = subprocess.run([pkg_bin, "version", "-t", a, b], capture_output=True, text=True)
    return res.stdout.strip() == ">"

def pick_max(versions):
    best = None
    for v in versions:
        if best is None or pkg_gt(v, best):
            best = v
    return best

# 1. Collect best non-prerelease release (preferring releases/latest)
release_best = None
rc, err, latest = gh_json(f"repos/{account}/{project}/releases/latest")
if rc == 0 and isinstance(latest, dict):
    if not latest.get("draft") and not latest.get("prerelease"):
        release_best = strip_if_matches(latest.get("tag_name", ""))
elif rc != 0 and "404" not in err and "Not Found" not in err:
    sys.exit(1)

if release_best is None:
    rc, err, releases = gh_json(f"repos/{account}/{project}/releases?per_page=20")
    if rc == 0 and isinstance(releases, list):
        candidates = []
        for rel in releases:
            if rel.get("draft") or rel.get("prerelease"):
                continue
            ver = strip_if_matches(rel.get("tag_name", ""))
            if ver is not None:
                candidates.append(ver)
        release_best = pick_max(candidates)

# 2. Check recent git tags too (covers repos with newer release tags than releases/latest
#    and tag-only repos like herdrdev/herdr-core)
rc, err, tags = gh_json(f"repos/{account}/{project}/tags?per_page=30")
if rc != 0 or not isinstance(tags, list):
    if release_best is not None:
        print(release_best)
        sys.exit(0)
    sys.exit(1)

stable = []
all_matching = []
for item in tags:
    ver = strip_if_matches(item.get("name", ""))
    if ver is None:
        continue
    all_matching.append(ver)
    if not is_prerelease_tag(ver):
        stable.append(ver)

tag_best = pick_max(stable)
candidates = [v for v in (release_best, tag_best) if v is not None]
best = pick_max(candidates) if candidates else pick_max(all_matching)
if best is None:
    rc, err, manifest = gh_json(f"repos/{account}/{project}/contents/herdr-plugin.toml")
    if rc == 0 and isinstance(manifest, dict) and manifest.get("content"):
        text = base64.b64decode(manifest["content"]).decode("utf-8", errors="replace")
        m = re.search(r'(?m)^version\s*=\s*"([^"]+)"', text)
        if m:
            best = m.group(1).strip()
if best is None:
    sys.exit(1)
print(best)
PY
}
