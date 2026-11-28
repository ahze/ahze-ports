PORTNAME=	herdr-workflows
DISTVERSIONPREFIX=	v
DISTVERSION=	0.15.1
CATEGORIES=	sysutils

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Linear YAML workflow runner for herdr panes
WWW=		https://github.com/aorumbayev/herdr-workflows

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

RUN_DEPENDS=	git:devel/git \
		herdr:sysutils/herdr

USES=		go:modules
USE_GITHUB=	yes
GH_ACCOUNT=	aorumbayev

GO_MOD_DIST=	github
GO_MODULE=	github.com/${GH_ACCOUNT}/${GH_PROJECT}
GO_TARGET=	./cmd/${PORTNAME}
GO_BUILDFLAGS=	-ldflags="-s -w"
CGO_ENABLED=	0

PLIST_FILES=	bin/${PORTNAME} \
		bin/hwf \
		libexec/${PORTNAME}/bin/${PORTNAME} \
		libexec/${PORTNAME}/herdr-plugin.toml

post-install:
	@${MKDIR} ${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/bin
	${INSTALL_DATA} ${WRKSRC}/herdr-plugin.toml \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr-plugin.toml
	${RLN} ${STAGEDIR}${PREFIX}/bin/${PORTNAME} \
		${STAGEDIR}${PREFIX}/bin/hwf
	${RLN} ${STAGEDIR}${PREFIX}/bin/${PORTNAME} \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/bin/${PORTNAME}

.include <bsd.port.mk>
