PORTNAME=	plannotator-tui
DISTVERSIONPREFIX=	v
DISTVERSION=	0.24.1
CATEGORIES=	sysutils

MAINTAINER=	ahze@FreeBSD.org
COMMENT=	Terminal TUI for annotating Markdown documents and git diffs
WWW=		https://github.com/plannotator/plannotator-tui

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

RUN_DEPENDS=	git:devel/git

USES=		cargo
USE_GITHUB=	yes
GH_ACCOUNT=	plannotator

CARGO_INSTALL_PATH=	crates/plannotator-tui

PLIST_FILES=	bin/${PORTNAME}

.include <bsd.port.mk>
