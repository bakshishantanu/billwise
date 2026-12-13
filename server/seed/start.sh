#!/bin/sh
# Starts Billwise with demo data: loads it into an empty database, then runs the server.
set -e
node server/seed/seed.js --if-empty
# `exec` lets the server get stop signals itself.
exec node server/src/server.js
