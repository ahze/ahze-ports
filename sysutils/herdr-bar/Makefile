PORTNAME=	herdr-bar
DISTVERSIONPREFIX=	v
DISTVERSION=	0.15.0
CATEGORIES=	sysutils

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Fuzzy command bar navigator for herdr tabs, panes, and agents
WWW=		https://github.com/jeffarese/herdr-bar

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

RUN_DEPENDS=	git:devel/git \
		herdr:sysutils/herdr

USES=		cargo
USE_GITHUB=	yes
GH_ACCOUNT=	jeffarese

PLIST_FILES=	bin/${PORTNAME} \
		libexec/${PORTNAME}/bin/${PORTNAME} \
		libexec/${PORTNAME}/herdr-plugin.toml

post-install:
	@${MKDIR} ${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/bin
	${INSTALL_DATA} ${WRKSRC}/herdr-plugin.toml \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr-plugin.toml
	${RLN} ${STAGEDIR}${PREFIX}/bin/${PORTNAME} \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/bin/${PORTNAME}

.include <bsd.port.mk>
