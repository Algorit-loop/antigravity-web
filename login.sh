#!/bin/bash
# Run after clicking "Continue with Google" in the web UI.
cd "$(dirname "$0")"
[ -s login-url.txt ] || { echo 'Click "Continue with Google" first, then run this again.'; exit 1; }
printf '1) Open this link and sign in:\n\n%s\n\n' "$(tail -1 login-url.txt)"
echo '2) The browser will fail to load a localhost page. Copy its FULL address and paste it here:'
read -r URL
[[ $URL =~ ^http://(localhost|127\.0\.0\.1|\[::1\]):[0-9]+/ ]] || { echo 'That is not a localhost address.'; exit 1; }
curl -sS -g --noproxy '*' -o /dev/null -w 'agy replied HTTP %{http_code}\n' -- "$URL"
