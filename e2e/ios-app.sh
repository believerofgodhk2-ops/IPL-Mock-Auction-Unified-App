#!/bin/bash
# Opens the built iOS app on a virtual iPhone and iPad and photographs it. Usage: bash e2e/ios-app.sh path/to/App.app
set -euo pipefail
mkdir -p shots
for kind in iPhone iPad; do
  id=$(xcrun simctl list devices available -j | python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; print([x['udid'] for r in sorted(d) if 'iOS' in r for x in d[r] if x['name'].startswith('$kind')][-1])")
  xcrun simctl boot "$id"; xcrun simctl bootstatus "$id" -b >/dev/null
  xcrun simctl install "$id" "$1"
  xcrun simctl io "$id" recordVideo --codec h264 --force "shots/$kind-opening.mp4" & video=$!
  sleep 3; xcrun simctl launch "$id" com.mockauction.app
  sleep 25; kill -INT $video; wait $video || true
  xcrun simctl io "$id" screenshot "shots/$kind-2-home.png"
  xcrun simctl spawn "$id" launchctl list | grep com.mockauction.app || { echo "the app is no longer running on $kind"; exit 1; }
  xcrun simctl shutdown "$id"
done
