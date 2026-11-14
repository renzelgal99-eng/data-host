#!/usr/bin/env bash
# DAAM demo — Linux bootstrap (portable Node 19+, then connect runner). Placeholder replaced at serve time.
set -euo pipefail

DAAM_CONNECT_RUNNER_URL='__CONNECT_RUNNER_URL__'

NODE_MIN_MAJOR=19
NODE_TARGET_VERSION="v22.14.0"
NODE_INSTALL_BASE="${HOME}/.local/share/daam-demo/node"

get_node_major_version() {
  node --version 2>/dev/null | sed -n 's/^v\([0-9]*\).*/\1/p' || true
}

detect_linux_node_arch() {
  case "$(uname -m)" in
    x86_64) echo "x64" ;;
    aarch64 | arm64) echo "arm64" ;;
    *) echo "" ;;
  esac
}

use_portable_node_if_present() {
  local arch node_dir
  arch=$(detect_linux_node_arch)
  [[ -z "$arch" ]] && return 1
  node_dir="${NODE_INSTALL_BASE}/${NODE_TARGET_VERSION}-linux-${arch}"
  if [[ -x "${node_dir}/bin/node" ]]; then
    export PATH="${node_dir}/bin:${PATH}"
    return 0
  fi
  return 1
}

install_portable_node() {
  local arch node_dir archive_name download_url temp_dir archive_path extracted_dir
  if ! command -v curl >/dev/null 2>&1; then
    echo "curl is required to download Node.js. Install curl and retry." >&2
    return 1
  fi
  arch=$(detect_linux_node_arch)
  if [[ -z "$arch" ]]; then
    echo "Unsupported Linux CPU architecture: $(uname -m)" >&2
    return 1
  fi
  node_dir="${NODE_INSTALL_BASE}/${NODE_TARGET_VERSION}-linux-${arch}"
  archive_name="node-${NODE_TARGET_VERSION}-linux-${arch}.tar.gz"
  download_url="https://nodejs.org/dist/${NODE_TARGET_VERSION}/${archive_name}"

  mkdir -p "$NODE_INSTALL_BASE" || return 1
  temp_dir=$(mktemp -d) || return 1
  archive_path="${temp_dir}/${archive_name}"

  if ! curl -fsSL -o "$archive_path" "$download_url" >/dev/null 2>&1; then
    rm -rf "$temp_dir"
    return 1
  fi
  if ! tar -xzf "$archive_path" -C "$temp_dir" >/dev/null 2>&1; then
    rm -rf "$temp_dir"
    return 1
  fi
  extracted_dir="${temp_dir}/node-${NODE_TARGET_VERSION}-linux-${arch}"
  if [[ ! -d "$extracted_dir" ]]; then
    rm -rf "$temp_dir"
    return 1
  fi
  rm -rf "$node_dir"
  if ! mv "$extracted_dir" "$node_dir"; then
    rm -rf "$temp_dir"
    return 1
  fi
  rm -rf "$temp_dir"
  export PATH="${node_dir}/bin:${PATH}"
  return 0
}

if [[ -s "${HOME}/.nvm/nvm.sh" ]]; then
  # shellcheck source=/dev/null
  . "${HOME}/.nvm/nvm.sh" || true
fi

use_portable_node_if_present || true

NEED_INSTALL=false
NODE_MAJOR=$(get_node_major_version)
if [[ -z "$NODE_MAJOR" ]]; then
  NEED_INSTALL=true
elif [[ "$NODE_MAJOR" -lt "$NODE_MIN_MAJOR" ]] 2>/dev/null; then
  NEED_INSTALL=true
fi

if [[ "$NEED_INSTALL" == true ]]; then
  if ! install_portable_node; then
    echo "Failed to install Node.js ${NODE_MIN_MAJOR}+. Install from https://nodejs.org/ and retry." >&2
    exit 1
  fi
fi

NODE_MAJOR=$(get_node_major_version)
if [[ -z "$NODE_MAJOR" ]] || [[ "$NODE_MAJOR" -lt "$NODE_MIN_MAJOR" ]] 2>/dev/null; then
  echo "Node.js ${NODE_MIN_MAJOR}+ is required (found: $(node --version 2>/dev/null || echo none))." >&2
  exit 1
fi

set -o pipefail
runner_tmp="$(mktemp -t daam-connect-runner.XXXXXX.js)"
cleanup() {
  rm -f "$runner_tmp" >/dev/null 2>&1 || true
}
trap cleanup EXIT

if ! command -v curl >/dev/null 2>&1; then
  echo "curl is required to download the connect runner. Install curl and retry." >&2
  exit 1
fi

if ! curl -fsSL -o "$runner_tmp" "$DAAM_CONNECT_RUNNER_URL"; then
  echo "Failed to download connect runner." >&2
  exit 1
fi

node "$runner_tmp"
