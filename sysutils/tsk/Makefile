PORTNAME=	tsk
DISTVERSIONPREFIX=	v
DISTVERSION=	0.14.1
CATEGORIES=	sysutils

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Shared terminal task board and CLI for humans and coding agents
WWW=		https://github.com/smarzban/tsk

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

RUN_DEPENDS=	bash:shells/bash \
		git:devel/git \
		herdr:sysutils/herdr

USES=		cargo shebangfix
USE_GITHUB=	yes
GH_ACCOUNT=	smarzban
SHEBANG_FILES=	scripts/open-board.sh \
		scripts/open-capture.sh

PLIST_FILES=	bin/${PORTNAME} \
		libexec/${PORTNAME}/herdr-plugin.toml \
		libexec/${PORTNAME}/scripts/open-board.sh \
		libexec/${PORTNAME}/scripts/open-capture.sh \
		libexec/${PORTNAME}/target/release/${PORTNAME}

post-install:
	@${MKDIR} ${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/scripts \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/target/release
	${INSTALL_DATA} ${WRKSRC}/herdr-plugin.toml \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr-plugin.toml
	${INSTALL_SCRIPT} ${WRKSRC}/scripts/open-board.sh \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/scripts/open-board.sh
	${INSTALL_SCRIPT} ${WRKSRC}/scripts/open-capture.sh \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/scripts/open-capture.sh
	${RLN} ${STAGEDIR}${PREFIX}/bin/${PORTNAME} \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/target/release/${PORTNAME}

.include <bsd.port.mk>
