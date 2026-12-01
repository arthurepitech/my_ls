##
## Web demo: compiles my_ls and bonus/my_ls to WebAssembly (Emscripten in
## Docker, no local install), gathers the reference outputs, builds the site.
##

# Pinned by digest in emsdk/Dockerfile, where Dependabot updates it.
EMSDK_IMAGE	=	$(shell sed -n 's/^FROM //p' emsdk/Dockerfile)
WASM_FLAGS	=	-O2 -std=c11 -D_DEFAULT_SOURCE -Iinclude -sMODULARIZE=1 \
				-sEXPORT_ES6=1 -sINVOKE_RUN=0 -sEXIT_RUNTIME=1 \
				-sFORCE_FILESYSTEM=1 -sALLOW_MEMORY_GROWTH=1 \
				-sDYNAMIC_EXECUTION=0 -sENVIRONMENT=web,node \
				-sEXPORTED_RUNTIME_METHODS=callMain,FS,ENV,TTY \
				-sINCOMING_MODULE_JS_API=wasmBinary,stdout,stderr,preRun,onExit
# The same sources as the Makefiles of the repository, and what the browser
# lacks: user names, strerror in the words of glibc, time zones, the clock.
PLATFORM	=	web/platform/users.c web/platform/strerror.c \
				--js-library web/platform/platform.js
CORE		=	$$(sed -n "s/^.*\\(src\/[a-z_]*\\.c\\).*$$/\\1/p" sources.mk)

all: build

wasm:
	mkdir -p src/wasm
	docker run --rm -v "$(CURDIR)/..":/src -w /src $(EMSDK_IMAGE) sh -c '\
		emcc $(WASM_FLAGS) -sEXPORT_NAME=create_my_ls $(CORE) src/variant.c \
			src/main.c $(PLATFORM) -o web/src/wasm/my_ls.mjs \
		&& emcc $(WASM_FLAGS) -sEXPORT_NAME=create_bonus -Ibonus $(CORE) \
			bonus/columns.c bonus/features.c bonus/human.c \
			bonus/output_formats.c bonus/read_count.c src/main.c $(PLATFORM) \
			-o web/src/wasm/bonus.mjs'

data:
	node scripts/build-reference.mjs

node_modules: package.json
	npm install
	touch node_modules

build: wasm data node_modules
	npm run build

test: wasm data node_modules
	npm run typecheck
	npm test
	npx playwright install --with-deps chromium
	npm run build
	npm run test:e2e

.PHONY: all wasm data build test
