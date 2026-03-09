#!/usr/bin/env bash
set -euo pipefail

REPO_SLUG="${OPENCLAW_CONFIG_STUDIO_REPO:-orime/openclaw-config-studio}"
REPO_REF="${OPENCLAW_CONFIG_STUDIO_REF:-main}"
INSTALL_DIR="${OPENCLAW_CONFIG_STUDIO_INSTALL_DIR:-$HOME/.openclaw/tools/openclaw-config-studio}"
BIN_DIR="${OPENCLAW_VISUAL_BIN_DIR:-$HOME/.local/bin}"
SHELL_NAME="$(basename "${SHELL:-}")"
RC_FILE="${OPENCLAW_VISUAL_RC_FILE:-}"
SCRIPT_PATH="${BASH_SOURCE[0]:-}"
SCRIPT_DIR=""
PROJECT_DIR=""

if [[ -n "$SCRIPT_PATH" && -f "$SCRIPT_PATH" ]]; then
  SCRIPT_DIR="$(cd "$(dirname "$SCRIPT_PATH")" && pwd)"
  PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
fi

if [[ -z "$RC_FILE" ]]; then
  if [[ "$SHELL_NAME" == "zsh" ]]; then
    RC_FILE="$HOME/.zshrc"
  else
    RC_FILE="$HOME/.bashrc"
  fi
fi

marker_begin="# >>> openclaw-config-studio >>>"
marker_end="# <<< openclaw-config-studio <<<"

tmp_dir=""
cleanup() {
  if [[ -n "$tmp_dir" && -d "$tmp_dir" ]]; then
    rm -rf "$tmp_dir"
  fi
}
trap cleanup EXIT

prepare_source() {
  if [[ -n "$PROJECT_DIR" && -f "$PROJECT_DIR/server.mjs" && -f "$PROJECT_DIR/bin/openclaw-visual" ]]; then
    printf '%s\n' "$PROJECT_DIR"
    return 0
  fi

  tmp_dir="$(mktemp -d)"
  local archive="$tmp_dir/repo.tar.gz"
  curl -fsSL "https://codeload.github.com/${REPO_SLUG}/tar.gz/${REPO_REF}" -o "$archive"
  tar -xzf "$archive" -C "$tmp_dir"
  printf '%s\n' "$tmp_dir/$(basename "${REPO_SLUG}")-${REPO_REF}"
}

install_files() {
  local source_dir="$1"
  mkdir -p "$INSTALL_DIR" "$INSTALL_DIR/data" "$INSTALL_DIR/run" "$BIN_DIR"

  rm -rf "$INSTALL_DIR/public" "$INSTALL_DIR/bin" "$INSTALL_DIR/scripts"
  cp -R "$source_dir/public" "$INSTALL_DIR/public"
  cp -R "$source_dir/bin" "$INSTALL_DIR/bin"
  cp -R "$source_dir/scripts" "$INSTALL_DIR/scripts"
  cp "$source_dir/server.mjs" "$INSTALL_DIR/server.mjs"
  cp "$source_dir/schema.mjs" "$INSTALL_DIR/schema.mjs"
  cp "$source_dir/README.md" "$INSTALL_DIR/README.md"
  if [[ -f "$source_dir/README.zh-CN.md" ]]; then
    cp "$source_dir/README.zh-CN.md" "$INSTALL_DIR/README.zh-CN.md"
  fi
  if [[ -f "$source_dir/package.json" ]]; then
    cp "$source_dir/package.json" "$INSTALL_DIR/package.json"
  fi

  install -m 0755 "$source_dir/bin/openclaw-visual" "$BIN_DIR/openclaw-visual"
}

install_shell_hook() {
  mkdir -p "$(dirname "$RC_FILE")"
  touch "$RC_FILE"

  local block
  block="$(cat <<EOF
# >>> openclaw-config-studio >>>
openclaw() {
  if [[ "\${1:-}" == "visual" ]]; then
    shift
    "${BIN_DIR}/openclaw-visual" "\$@"
    return \$?
  fi
  command openclaw "\$@"
}
# <<< openclaw-config-studio <<<
EOF
)"

  python3 - "$RC_FILE" "$marker_begin" "$marker_end" "$block" <<'PY'
import pathlib
import sys

rc_path = pathlib.Path(sys.argv[1])
begin = sys.argv[2]
end = sys.argv[3]
block = sys.argv[4]
text = rc_path.read_text() if rc_path.exists() else ""
start = text.find(begin)
finish = text.find(end)
if start != -1 and finish != -1 and finish > start:
    finish += len(end)
    text = text[:start].rstrip() + "\n\n" + block + "\n"
else:
    if text and not text.endswith("\n"):
        text += "\n"
    text += "\n" + block + "\n"
rc_path.write_text(text)
PY
}

main() {
  local source_dir
  source_dir="$(prepare_source)"
  install_files "$source_dir"
  install_shell_hook

  cat <<EOF
Installed OpenClaw Config Studio to:
  $INSTALL_DIR

Installed launcher:
  $BIN_DIR/openclaw-visual

Shell hook written to:
  $RC_FILE

Next step:
  source "$RC_FILE"
  openclaw visual
EOF
}

main "$@"
