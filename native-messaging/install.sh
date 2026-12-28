#!/bin/sh
set -eu

if [ "$(uname -s)" != Darwin ] || [ "$(id -u)" = 0 ]; then
  echo "Run this script on macOS as the Firefox user, without sudo." >&2
  exit 1
fi

dir=$(CDPATH= cd "$(dirname "$0")" && pwd)
manifest="$dir/com.vishesh.strongbox_autofill.json"
helper=$(plutil -extract path raw -o - "$manifest")
if [ ! -x "$helper" ]; then
  echo "Strongbox helper missing or not executable at $helper" >&2
  echo "Install Strongbox in /Applications and enable browser integration." >&2
  exit 1
fi

hosts="${HOME:?}/Library/Application Support/Mozilla/NativeMessagingHosts"
mkdir -p "$hosts"
install -m 600 "$manifest" "$hosts/"
echo "Installed $hosts/${manifest##*/}"
echo "Open Strongbox and reopen the Firefox extension popup."
