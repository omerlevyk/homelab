#!/usr/bin/env bash
# Run on the Ubuntu 24.04 K3s host. Reboot separately during a maintenance window.
set -euo pipefail
source /etc/os-release
[[ $ID == ubuntu && $VERSION_ID == 24.04 ]]
lspci | grep 'GTX 1060'
sudo -v
tmp=$(mktemp -d)
trap 'rm -f "$tmp/key.gpg" "$tmp/toolkit.list"; rmdir "$tmp"' EXIT
base=https://nvidia.github.io/libnvidia-container
curl -fsSL "$base/gpgkey" | gpg --dearmor > "$tmp/key.gpg"
key=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
curl -fsSL "$base/stable/deb/nvidia-container-toolkit.list" |
  sed "s#deb https://#deb [signed-by=$key] https://#g" > "$tmp/toolkit.list"
sudo install -m 0644 "$tmp/key.gpg" "$key"
sudo install -m 0644 "$tmp/toolkit.list" /etc/apt/sources.list.d/nvidia-container-toolkit.list
sudo apt-get update
# Pascal requires the proprietary kernel module.
sudo apt-get install linux-headers-generic nvidia-headless-580-server nvidia-utils-580-server nvidia-container-toolkit
command -v nvidia-container-runtime
echo 'Reboot when ready, then verify nvidia-smi and the K3s NVIDIA runtime.'
