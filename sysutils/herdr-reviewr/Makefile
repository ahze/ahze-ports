PORTNAME=	herdr-reviewr
DISTVERSIONPREFIX=	v
DISTVERSION=	0.52.2
CATEGORIES=	sysutils

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Terminal diff review pane and inline comment tool for herdr
WWW=		https://github.com/persiyanov/herdr-reviewr

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

LIB_DEPENDS=	libonig.so:devel/oniguruma
RUN_DEPENDS=	git:devel/git \
		herdr:sysutils/herdr

USES=		cargo pkgconfig
USE_GITHUB=	yes
GH_ACCOUNT=	persiyanov

PLIST_FILES=	bin/herdr-reviewr \
		libexec/herdr-reviewr/bin/herdr-reviewr \
		libexec/herdr-reviewr/herdr-plugin.toml

post-install:
	@${MKDIR} ${STAGEDIR}${PREFIX}/libexec/herdr-reviewr/bin
	${INSTALL_DATA} ${WRKSRC}/herdr-plugin.toml \
		${STAGEDIR}${PREFIX}/libexec/herdr-reviewr/herdr-plugin.toml
	${RLN} ${STAGEDIR}${PREFIX}/bin/herdr-reviewr \
		${STAGEDIR}${PREFIX}/libexec/herdr-reviewr/bin/herdr-reviewr

.include <bsd.port.mk>
