PORTNAME=	memex
DISTVERSIONPREFIX=	v
DISTVERSION=	0.41.1
CATEGORIES=	sysutils

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Transcript search and session desk for coding agent history
WWW=		https://github.com/nicosuave/memex

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

LIB_DEPENDS=	libonig.so:devel/oniguruma \
		libzstd.so:archivers/zstd
RUN_DEPENDS=	bash:shells/bash \
		curl:ftp/curl \
		git:devel/git \
		herdr:sysutils/herdr \
		jq:textproc/jq

USES=		cargo pkgconfig shebangfix ssl
USE_GITHUB=	yes
GH_ACCOUNT=	nicosuave
SHEBANG_FILES=	herdr/lib.sh \
		herdr/memex-pane.sh \
		herdr/plugin.sh

CARGO_FEATURES=	--no-default-features ort-load-dynamic
CARGO_ENV+=	MEMEX_ORT_DYLIB_PATH=${LOCALBASE}/lib/libonnxruntime.so

PLIST_FILES=	bin/${PORTNAME} \
		libexec/${PORTNAME}/bin/${PORTNAME} \
		libexec/${PORTNAME}/herdr-plugin.toml \
		libexec/${PORTNAME}/herdr/lib.sh \
		libexec/${PORTNAME}/herdr/memex-pane.sh \
		libexec/${PORTNAME}/herdr/plugin.sh

post-install:
	@${MKDIR} ${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/bin \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr
	${INSTALL_DATA} ${WRKSRC}/herdr-plugin.toml \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr-plugin.toml
	${INSTALL_DATA} ${WRKSRC}/herdr/lib.sh \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr/lib.sh
	${INSTALL_SCRIPT} ${WRKSRC}/herdr/memex-pane.sh \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr/memex-pane.sh
	${INSTALL_SCRIPT} ${WRKSRC}/herdr/plugin.sh \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr/plugin.sh
	${RLN} ${STAGEDIR}${PREFIX}/bin/${PORTNAME} \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/bin/${PORTNAME}

.include <bsd.port.mk>
