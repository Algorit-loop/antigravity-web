#!/bin/bash
# Usage: ./start.sh [workspace]   -- starts agy + proxy and prints the URL to open. ./stop.sh stops both.
cd "$(dirname "$0")"; umask 077
[ -n "$VSCODE_PROXY_URI" ] || { echo "VSCODE_PROXY_URI is not set, run this in a code-server terminal."; exit 1; }
WS=$(realpath "${1:-$HOME}")
./stop.sh
rm -f login-url.txt
export PATH="$PWD/bin:$PATH" BROWSER="$PWD/bin/xdg-open"
nohup ~/.gemini/bin/agy --hub --hub-port=18701 --app_data_dir=antigravity --add-dir="$WS" > agy.log 2>&1 &
echo $! > agy.pid
nohup node proxy.js > proxy.log 2>&1 &
echo $! > proxy.pid
for _ in $(seq 30); do grep -q '#t=' agy.log && grep -q '^proxy on' proxy.log && break; sleep 1; done
grep -q '^proxy on' proxy.log || { ./stop.sh; echo "proxy did not start, see $PWD/proxy.log"; exit 1; }
TOKEN=$(grep -o '#t=[0-9a-f]*' agy.log | head -1)
[ -n "$TOKEN" ] || { ./stop.sh; echo "agy did not start, see $PWD/agy.log"; exit 1; }
echo "Open: ${VSCODE_PROXY_URI/\{\{port\}\}/18700}$TOKEN"
