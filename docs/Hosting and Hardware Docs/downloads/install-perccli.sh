#!/bin/bash
# Install perccli on weapon-x — run from your SSH session (paste whole block)
set -euo pipefail
cd /tmp
WIN_IP="${1:-192.168.40.200}"
PKG=""
URLS=(
  "https://dl.dell.com/FOLDER13074142M/1/PERCCLI_7.3208.0_Linux_A01.tar.gz"
  "https://dl.dell.com/FOLDER10996884M/1/PERCCLI_7.2616.0_Linux.tar.gz"
  "https://dl.dell.com/FOLDER07576010M/1/PERCCLI_7.1623.00_A11_Linux.tar.gz"
  "http://${WIN_IP}:8888/PERCCLI_7.1623.00_A11_Linux.tar.gz"
)

echo "=== Trying Dell / local download URLs ==="
for url in "${URLS[@]}"; do
  echo "Trying: $url"
  if curl -fsSL -o perccli.tgz "$url"; then
    echo "Downloaded from: $url"
    break
  fi
  rm -f perccli.tgz
done

if [[ ! -f perccli.tgz ]]; then
  echo "Direct download failed. Trying .deb from Windows PC at ${WIN_IP}:8888 ..."
  curl -fsSL -o perccli.deb "http://${WIN_IP}:8888/perccli_007.1623.0000.0000_all.deb"
  PKG=perccli.deb
else
  tar -xzf perccli.tgz
  PKG=$(ls perccli_*.deb 2>/dev/null | head -1 || true)
  if [[ -z "${PKG}" ]]; then
    sudo apt-get update -qq
    sudo apt-get install -y alien
    RPM=$(ls perccli-*.rpm 2>/dev/null | head -1)
    sudo alien -k "$RPM"
    PKG=$(ls perccli_*.deb | head -1)
  fi
fi

echo "=== Installing ${PKG} ==="
sudo dpkg -i "$PKG"
sudo ln -sf /opt/MegaRAID/perccli/perccli64 /usr/local/sbin/perccli 2>/dev/null || true

echo "=== Verify ==="
sudo perccli /c0 show || sudo /opt/MegaRAID/perccli/perccli64 /c0 show
sudo perccli /c0/vall show || sudo /opt/MegaRAID/perccli/perccli64 /c0/vall show
dpkg -l | grep -i perccli
