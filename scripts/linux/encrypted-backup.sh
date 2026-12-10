#!/usr/bin/env bash
# Run manually after quiescing Bridge AND every writer of included workspaces.
set -euo pipefail
umask 077
if [[ ${1:-} != --quiesced || $# -lt 4 ]]; then
  echo 'Usage: encrypted-backup.sh --quiesced RECIPIENT OUTPUT.tar.gz.age ABSOLUTE_PATH...'
  echo 'Include CODEX_HOME, ~/.ccpocket, workspaces and private configuration paths.'
  exit 2
fi
shift
recipient=$1
output=$2
shift 2
command -v age >/dev/null
command -v tar >/dev/null
[[ ! -e "$output" ]] || { echo 'Output already exists' >&2; exit 2; }
output_dir=$(dirname -- "$output")
[[ -d "$output_dir" ]] || { echo 'Output directory does not exist' >&2; exit 2; }
# Use a private directory on the destination filesystem for atomic publication.
staging=$(mktemp -d "$output_dir/.ccpocket-backup.XXXXXXXX")
trap 'rm -rf -- "$staging"' EXIT
paths=()
for source in "$@"; do
  [[ "$source" = /* && "$source" != / && -e "$source" ]] || { echo 'Each source must be an existing absolute path other than /' >&2; exit 2; }
  # Excluding an output inside an input tree is error-prone; require separate disk/path.
  source=$(realpath -e -- "$source")
  target=$(realpath -m -- "$output")
  [[ "$target" != "$source" && "$target" != "$source/"* ]] || { echo 'Output must be outside all source trees' >&2; exit 2; }
  paths+=("${source#/}")
done
# No plaintext archive is written. pipefail prevents uploading partial backups.
# Include sessions, archived_sessions, plugin installation files and SQLite stores together.
tar --create --gzip --hard-dereference --file=- --directory / \
  -- "${paths[@]}" | age --recipient "$recipient" --output "$staging/archive.age"
ln -- "$staging/archive.age" "$output"
(
  cd -- "$output_dir"
  sha256sum -- "$(basename -- "$output")"
) > "$output.sha256"
echo 'Encrypted archive created. Keep the age identity separately; verify restore before deleting any source.'
