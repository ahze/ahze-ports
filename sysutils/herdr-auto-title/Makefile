PORTNAME=	herdr-auto-title
DISTVERSIONPREFIX=	v
DISTVERSION=	0.26.0
CATEGORIES=	sysutils

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Automatically name herdr tabs and panes from current work
WWW=		https://github.com/kryptamine/herdr-auto-title

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

RUN_DEPENDS=	herdr:sysutils/herdr

USES=		go:modules
USE_GITHUB=	yes
GH_ACCOUNT=	kryptamine

GO_MOD_DIST=	github
GO_MODULE=	github.com/${GH_ACCOUNT}/${GH_PROJECT}
GO_TARGET=	./cmd/${PORTNAME}

PLIST_FILES=	bin/${PORTNAME} \
		libexec/${PORTNAME}/${PORTNAME} \
		libexec/${PORTNAME}/herdr-plugin.toml

post-install:
	@${MKDIR} ${STAGEDIR}${PREFIX}/libexec/${PORTNAME}
	${INSTALL_DATA} ${WRKSRC}/herdr-plugin.toml \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr-plugin.toml
	${RLN} ${STAGEDIR}${PREFIX}/bin/${PORTNAME} \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/${PORTNAME}

.include <bsd.port.mk>
