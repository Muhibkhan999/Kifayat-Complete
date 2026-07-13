#!/bin/sh
export NODE_ENV=development
export PORT=8080
node ./build.mjs
node --enable-source-maps ./dist/index.mjs
