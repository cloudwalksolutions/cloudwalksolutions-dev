#!/bin/sh
set -eu

name="@@NAME@@"
repository="@@REPOSITORY@@"
project="@@PROJECT@@"
binary="@@BINARY@@"
next="@@NEXT@@"
bin_dir="${@@INSTALL_DIR_VARIABLE@@:-$HOME/.local/bin}"

say() {
  printf '%s\n' "$*" >&2
}

fail() {
  say "$name: $*"
  exit 1
}

case "$(uname -s)" in
  Darwin) os=darwin ;;
  Linux) os=linux ;;
  *) fail "no $name for $(uname -s); see https://github.com/$repository" ;;
esac

case "$(uname -m)" in
  x86_64 | amd64) arch=amd64 ;;
  arm64 | aarch64) arch=arm64 ;;
  *) fail "no $name for $(uname -m); see https://github.com/$repository" ;;
esac

latest=$(curl -fsSLI -o /dev/null -w '%{url_effective}' "https://github.com/$repository/releases/latest")
tag=${latest##*/}
version=${tag#v}
archive="${project}_${version}_${os}_${arch}.tar.gz"
download="https://github.com/$repository/releases/download/$tag"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

say "Downloading $name $version for $os/$arch"
curl -fsSL -o "$work/$archive" "$download/$archive"
curl -fsSL -o "$work/checksums.txt" "$download/checksums.txt"

expected=$(awk -v archive="$archive" '$2 == archive { print $1 }' "$work/checksums.txt")
if command -v sha256sum >/dev/null 2>&1; then
  actual=$(sha256sum "$work/$archive" | awk '{ print $1 }')
else
  actual=$(shasum -a 256 "$work/$archive" | awk '{ print $1 }')
fi
[ -n "$expected" ] && [ "$expected" = "$actual" ] || fail "the download does not match its checksum"

tar -xzf "$work/$archive" -C "$work" "$binary"
mkdir -p "$bin_dir"
mv "$work/$binary" "$bin_dir/$binary"
chmod 755 "$bin_dir/$binary"
say "Installed $name $version to $bin_dir/$binary"

case "$(basename "${SHELL:-sh}")" in
  zsh) rc="$HOME/.zshrc" line="export PATH=\"$bin_dir:\$PATH\"" ;;
  bash) rc="$HOME/.bashrc" line="export PATH=\"$bin_dir:\$PATH\"" ;;
  fish) rc="$HOME/.config/fish/config.fish" line="fish_add_path $bin_dir" ;;
  *) rc="$HOME/.profile" line="export PATH=\"$bin_dir:\$PATH\"" ;;
esac

case ":$PATH:" in
  *":$bin_dir:"*)
    found=$(command -v "$binary" || true)
    [ "$found" = "$bin_dir/$binary" ] || say "Another $binary at $found comes first on your PATH; remove it, or put $bin_dir before it."
    say "Next: $next"
    ;;
  *)
    answer=n
    if { true </dev/tty; } 2>/dev/null; then
      printf 'Add %s to your PATH in %s? [Y/n] ' "$bin_dir" "$rc" >&2
      read -r answer </dev/tty || answer=n
      [ -n "$answer" ] || answer=y
    fi
    case "$answer" in
      [Yy]*)
        mkdir -p "$(dirname "$rc")"
        printf '\n%s\n' "$line" >>"$rc"
        say "Added. Open a new terminal, then: $next"
        ;;
      *)
        say "$bin_dir is not on your PATH. Add this to $rc, open a new terminal, then run $next:"
        say "  $line"
        ;;
    esac
    ;;
esac
