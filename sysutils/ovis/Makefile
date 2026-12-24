PORTNAME=	ovis
DISTVERSIONPREFIX=	v
DISTVERSION=	0.5.19
PORTREVISION=	1
CATEGORIES=	sysutils

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Browser and phone client for herdr coding agent workspaces
WWW=		https://github.com/devswha/ovis

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

BUILD_DEPENDS=	bun:lang/bun
RUN_DEPENDS=	herdr:sysutils/herdr

USES=		cargo
USE_GITHUB=	yes
GH_ACCOUNT=	devswha

CARGO_CARGOTOML=	${WRKSRC}/crates/pty-sidecar/Cargo.toml
CARGO_CARGOLOCK=	${WRKSRC}/crates/pty-sidecar/Cargo.lock
CARGO_INSTALL=		no
CARGO_CRATES=	bitflags-2.13.2 \
		errno-0.3.15 \
		itoa-1.0.18 \
		libc-0.2.191 \
		linux-raw-sys-0.12.1 \
		memchr-2.8.3 \
		proc-macro2-1.0.107 \
		quote-1.0.47 \
		rustix-1.1.6 \
		serde-1.0.230 \
		serde_core-1.0.230 \
		serde_derive-1.0.230 \
		serde_json-1.0.157 \
		syn-3.0.9 \
		unicode-ident-1.0.27 \
		windows-link-0.2.1 \
		windows-sys-0.61.2 \
		zmij-1.0.23

SUB_FILES=	ovis

BUN_ENV=	HOME=${WRKDIR}/bun-home \
		BUN_INSTALL_CACHE_DIR=${WRKDIR}/bun-cache \
		TMPDIR=${WRKDIR}/tmp

# Do not strip ovis-server: bun build --compile appends its JS/bytecode payload
# after the ELF image, and strip(1) would discard it.
PLIST_FILES=	bin/ovis \
		libexec/ovis/bin/ovis-pty-sidecar \
		libexec/ovis/bin/ovis-pty-sidecar.json \
		libexec/ovis/herdr-plugin.toml \
		libexec/ovis/ovis-server

post-build:
	@${MKDIR} ${WRKDIR}/bun-home ${WRKDIR}/bun-cache ${WRKDIR}/tmp ${WRKDIR}/ovis-out
	cd ${WRKSRC} && ${SETENV} ${BUN_ENV} ${LOCALBASE}/bin/bun install --frozen-lockfile
	cd ${WRKSRC} && ${SETENV} ${BUN_ENV} ${LOCALBASE}/bin/bun run build
	cd ${WRKSRC} && ${SETENV} ${BUN_ENV} ${LOCALBASE}/bin/bun -e ' \
		import { readFileSync, mkdirSync, writeFileSync } from "node:fs"; \
		import { basename, join } from "node:path"; \
		import { buildIntegration } from "./scripts/install-gjc-integration.ts"; \
		const out = process.argv[1]; \
		const statusline = Object.fromEntries( \
			["apps/host/agents/claude/statusline-context.ts", "apps/host/agents/claude/statusline-capture.ts"] \
				.map((f) => [basename(f), readFileSync(f, "utf8")]) \
		); \
		const r = Bun.spawnSync([ \
			process.execPath, "build", "--compile", "--minify", "--bytecode", \
			"--format=esm", "--entry-naming", "[name].[ext]", \
			"--no-compile-autoload-bunfig", "--no-compile-autoload-dotenv", \
			"--define", "OVIS_STATUSLINE_SOURCES=" + JSON.stringify(statusline), \
			"apps/cli/main.ts", "apps/host/file-worker.ts", "--outfile", join(out, "ovis-server"), \
		], { stdin: "ignore", stdout: "inherit", stderr: "inherit" }); \
		if (r.exitCode !== 0) process.exit(r.exitCode); \
		mkdirSync(join(out, "integrations"), { recursive: true }); \
		writeFileSync(join(out, "integrations", "gjc.js"), await buildIntegration("gjc", "bun")); \
		writeFileSync(join(out, "integrations", "pi-ask.js"), await buildIntegration("pi-ask", "node")); \
		for (const name of ["install-gjc-integration", "install-pi-integration"]) { \
			const b = await Bun.build({ \
				entrypoints: [join("scripts", name + ".ts")], \
				target: "bun", format: "esm", \
				outdir: join(out, "scripts"), naming: name + ".js", \
				external: ["@earendil-works/pi-ai"], \
			}); \
			if (!b.success) { console.error(b.logs); process.exit(1); } \
		} \
	' ${WRKDIR}/ovis-out

do-install:
	${INSTALL_SCRIPT} ${WRKDIR}/ovis ${STAGEDIR}${PREFIX}/bin/ovis
	@${MKDIR} ${STAGEDIR}${PREFIX}/libexec/ovis/bin \
		${STAGEDIR}${PREFIX}/libexec/ovis/dist \
		${STAGEDIR}${PREFIX}/libexec/ovis/integrations \
		${STAGEDIR}${PREFIX}/libexec/ovis/scripts
	${INSTALL_SCRIPT} ${WRKDIR}/ovis-out/ovis-server \
		${STAGEDIR}${PREFIX}/libexec/ovis/ovis-server
	${INSTALL_PROGRAM} ${CARGO_TARGET_DIR}/release/ovis-pty-sidecar \
		${STAGEDIR}${PREFIX}/libexec/ovis/bin/ovis-pty-sidecar
	SHA=$$(${SHA256} -q ${STAGEDIR}${PREFIX}/libexec/ovis/bin/ovis-pty-sidecar) && \
		${PRINTF} '{"crate":null,"sha256":"%s","version":"%s"}\n' "$$SHA" "${DISTVERSION}" \
		> ${STAGEDIR}${PREFIX}/libexec/ovis/bin/ovis-pty-sidecar.json
	${INSTALL_DATA} ${WRKSRC}/herdr-plugin.toml \
		${STAGEDIR}${PREFIX}/libexec/ovis/herdr-plugin.toml
	cd ${WRKSRC}/dist && ${COPYTREE_SHARE} . ${STAGEDIR}${PREFIX}/libexec/ovis/dist
	cd ${WRKDIR}/ovis-out/integrations && ${COPYTREE_SHARE} . ${STAGEDIR}${PREFIX}/libexec/ovis/integrations
	cd ${WRKDIR}/ovis-out/scripts && ${COPYTREE_SHARE} . ${STAGEDIR}${PREFIX}/libexec/ovis/scripts

post-install:
	@cd ${STAGEDIR}${PREFIX} && \
		${FIND} libexec/ovis/dist libexec/ovis/integrations libexec/ovis/scripts \
		-type f | ${SORT} >> ${TMPPLIST}

.include <bsd.port.mk>
