PORTNAME=	herdr-agent-usage
DISTVERSIONPREFIX=	v
DISTVERSION=	1.7.0
CATEGORIES=	sysutils

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Credential-scoped AI usage and context monitor for herdr
WWW=		https://github.com/levi-qiao/herdr-agent-usage

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

LIB_DEPENDS=	libzstd.so:archivers/zstd
RUN_DEPENDS=	herdr:sysutils/herdr

USES=		cargo pkgconfig
USE_GITHUB=	yes
GH_ACCOUNT=	levi-qiao

PLIST_FILES=	bin/${PORTNAME} \
		libexec/${PORTNAME}/herdr-plugin.toml \
		libexec/${PORTNAME}/target/release/${PORTNAME}

post-install:
	@${MKDIR} ${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/target/release
	${INSTALL_DATA} ${WRKSRC}/herdr-plugin.toml \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/herdr-plugin.toml
	${RLN} ${STAGEDIR}${PREFIX}/bin/${PORTNAME} \
		${STAGEDIR}${PREFIX}/libexec/${PORTNAME}/target/release/${PORTNAME}

.include <bsd.port.mk>
