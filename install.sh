#!/usr/bin/env bash

set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
plugin_source="${script_dir}/beyond-meat.ts"
plugin_destination="${HOME}/.config/amp/plugins/beyond-meat.ts"

if [[ ! -f "${plugin_source}" ]]; then
  echo "Plugin source not found: ${plugin_source}" >&2
  exit 1
fi

mkdir -p -- "$(dirname -- "${plugin_destination}")"
install -m 0644 "${plugin_source}" "${plugin_destination}"

echo "Installed Beyond Meat plugin to ${plugin_destination}"
echo "Reload plugins in Amp to activate it."
