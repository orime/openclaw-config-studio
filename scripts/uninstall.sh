#!/usr/bin/env bash
set -euo pipefail

INSTALL_DIR="${OPENCLAW_CONFIG_STUDIO_INSTALL_DIR:-$HOME/.openclaw/tools/openclaw-config-studio}"
BIN_PATH="${OPENCLAW_VISUAL_BIN_DIR:-$HOME/.local/bin}/openclaw-visual"
SHELL_NAME="$(basename "${SHELL:-}")"
RC_FILE="${OPENCLAW_VISUAL_RC_FILE:-}"

if [[ -z "$RC_FILE" ]]; then
  if [[ "$SHELL_NAME" == "zsh" ]]; then
    RC_FILE="$HOME/.zshrc"
  else
    RC_FILE="$HOME/.bashrc"
  fi
fi

marker_begin="# >>> openclaw-config-studio >>>"
marker_end="# <<< openclaw-config-studio <<<"

rm -rf "$INSTALL_DIR"
rm -f "$BIN_PATH"

if [[ -f "$RC_FILE" ]]; then
  python3 - "$RC_FILE" "$marker_begin" "$marker_end" <<'PY'
import pathlib
import sys

rc_path = pathlib.Path(sys.argv[1])
begin = sys.argv[2]
end = sys.argv[3]
text = rc_path.read_text()
start = text.find(begin)
finish = text.find(end)
if start != -1 and finish != -1 and finish > start:
    finish += len(end)
    before = text[:start].rstrip()
    after = text[finish:].lstrip("\n")
    merged = before
    if before and after:
        merged += "\n\n"
    merged += after
    if merged and not merged.endswith("\n"):
        merged += "\n"
    rc_path.write_text(merged)
PY
fi

cat <<EOF
Uninstalled OpenClaw Config Studio.

Removed:
  $INSTALL_DIR
  $BIN_PATH

Reload your shell:
  source "$RC_FILE"
EOF
