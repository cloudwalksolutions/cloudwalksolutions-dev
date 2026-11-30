# cloudwalksolutions.dev

One-line installs for CloudWalk's command-line tools.

| Tool | macOS, Linux | Windows |
|------|--------------|---------|
| [shannon](https://github.com/cloudwalksolutions/shannon-cli) | `curl -fsSL https://cloudwalksolutions.dev/shannon \| sh` | `irm https://cloudwalksolutions.dev/shannon \| iex` |
| [ccloud](https://github.com/cloudwalksolutions/ccloud) | `curl -fsSL https://cloudwalksolutions.dev/ccloud \| sh` | |
| [tars](https://github.com/cloudwalksolutions/machine-setup) | `curl -fsSL https://cloudwalksolutions.dev/tars \| sh` | |

Open any of them in a browser for its install page.

## How it works

One Cloudflare Worker answers `cloudwalksolutions.dev/<tool>` according to who asks:

| Client | Gets |
|--------|------|
| PowerShell | The Windows installer, or a message when the tool has no Windows build |
| A browser | The tool's install page |
| Anything else (curl, wget) | The shell installer |

`/<tool>/install.sh` and `/<tool>/install.ps1` always return that installer.

The installers download the tool's latest GitHub release for the machine and check it against
the release's `checksums.txt`. They install to `~/.local/bin` (`%LOCALAPPDATA%\Programs\<tool>`
on Windows), or to `<TOOL>_INSTALL_DIR` when set, and add that directory to PATH only after
asking.

## Adding a tool

Add an entry to `tools.json`. The tool's releases must be named
`<project>_<version>_<os>_<arch>.tar.gz` (`.zip` on Windows), with a `checksums.txt`, as GoReleaser
names them by default.

| Field | Holds |
|-------|-------|
| `repository` | `owner/name` on GitHub |
| `project` | The archive name's first part |
| `binary` | The executable inside the archive |
| `windows` | Whether it ships a Windows build |
| `tagline` | The line under its name on the page |
| `steps` | What to run after installing; the first is printed when the install finishes |
| `about` | Optional HTML shown under the steps |

## Development

| Gate | Command |
|------|---------|
| Specs | `node --test worker/*.test.js` |
| What a client would get | `node scripts/render.js <tool> install.sh` |

Every PR runs the specs, lints the installers as they're served, and installs every tool's latest
release with them on macOS, Linux and Windows. Terraform in `terraform/` plans on PRs and applies
on merge, then checks the live site.

## License

[Apache-2.0](LICENSE). See [NOTICE](NOTICE).

## Contributors

- [Walker O'Brien](https://github.com/walkerobrien-cw)
