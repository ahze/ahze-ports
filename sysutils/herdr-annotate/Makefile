PORTNAME=	herdr-annotate
DISTVERSION=	0.13.1
CATEGORIES=	sysutils

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Terminal selection, document, and diff annotation plugin for herdr
WWW=		https://github.com/plannotator/herdr-annotate

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

RUN_DEPENDS=	bash:shells/bash \
		git:devel/git \
		herdr:sysutils/herdr \
		plannotator-tui:${.CURDIR:H}/plannotator-tui

USES=		cargo shebangfix
USE_GITHUB=	yes
GH_ACCOUNT=	plannotator
GH_TAGNAME=	12bbd87fabfcf8bd68f2db93ba332117782812f6
SHEBANG_FILES=	scripts/plannotator-tui.sh

CARGO_SRC_SUBDIR=	rust
CARGO_BUILD=	yes
CARGO_INSTALL=	yes
CARGO_TEST=	yes

PLIST_FILES=	bin/${PORTNAME} \
		libexec/${PORTNAME}/bin/${PORTNAME}.exe \
		libexec/${PORTNAME}/bin/plannotator-tui.exe \
		libexec/${PORTNAME}/herdr-plugin.toml \
		libexec/${PORTNAME}/scripts/plannotator-tui.sh

post-install:
	@${MKDIR} ${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/bin \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/scripts
	${INSTALL_DATA} ${WRKSRC}/herdr-plugin.toml \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr-plugin.toml
	${INSTALL_SCRIPT} ${WRKSRC}/scripts/plannotator-tui.sh \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/scripts/plannotator-tui.sh
	${RLN} ${STAGEDIR}${PREFIX}/bin/${PORTNAME} \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/bin/${PORTNAME}.exe
	${LN} -sf ../../../bin/plannotator-tui \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/bin/plannotator-tui.exe

.include <bsd.port.mk>
