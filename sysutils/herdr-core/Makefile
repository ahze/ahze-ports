PORTNAME=	herdr-core
DISTVERSIONPREFIX=	v
DISTVERSION=	0.1.23
CATEGORIES=	sysutils
DIST_SUBDIR=	${PORTNAME}

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Terminal runtime for AI coding agents
WWW=		https://github.com/herdrdev/herdr-core

LICENSE=	APACHE20
LICENSE_FILE=	${WRKSRC}/LICENSE

USES=		cargo zig:016
USE_GITHUB=	yes
GH_ACCOUNT=	herdrdev
GH_TUPLE=	ghostty-org:ghostty:1e5cdb865807abc990181efb8ebfa9122955cce2:ghostty/vendor/ghostty

# crates/ghostty-vt/build.rs drives "zig build" for the vendored libghostty-vt.
CARGO_ENV+=	LIBGHOSTTY_VT_ZIG_SYSTEM_DIR=${ZIG_DEPSDIR} \
		ZIG=${LOCALBASE}/bin/zig \
		ZIG_GLOBAL_CACHE_DIR=${WRKDIR}/zig-cache \
		ZIG_LOCAL_CACHE_DIR=${WRKDIR}/zig-local-cache

PLIST_FILES=	bin/hc \
		bin/${PORTNAME}

# USES=zig replaces the _USES_extract list, dropping the USES=cargo crate
# vendoring step, so run it explicitly.
post-extract: cargo-extract

# USES=zig provides no-op do-build/do-install for zig-only ports, which would
# shadow the USES=cargo targets, so spell out the cargo steps here.
do-build:
	@${CARGO_CARGO_RUN} build \
		--manifest-path ${CARGO_CARGOTOML} \
		--verbose \
		${CARGO_BUILD_ARGS}

do-install:
	${INSTALL_PROGRAM} ${CARGO_TARGET_DIR}/release/${PORTNAME} \
		${STAGEDIR}${PREFIX}/bin
	${RLN} ${STAGEDIR}${PREFIX}/bin/${PORTNAME} \
		${STAGEDIR}${PREFIX}/bin/hc

# FreeBSD sun_path is 104 bytes; keep test Unix sockets under /var/tmp instead
# of cargo.mk's long ${WRKDIR} TMPDIR.
do-test:
	@cd ${CARGO_WRKSRC} && ${SETENVI} ${WRK_ENV} ${MAKE_ENV} ${CARGO_ENV} \
		TMPDIR=/var/tmp XDG_RUNTIME_DIR=/var/tmp \
		CARGO_FREEBSD_PORTS_SKIP_GIT_UPDATE=1 \
		${CARGO} test \
		--manifest-path ${CARGO_CARGOTOML} \
		--verbose \
		${CARGO_TEST_ARGS}

.include <bsd.port.mk>
