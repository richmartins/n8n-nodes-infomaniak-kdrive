# n8n-nodes-infomaniak-kdrive

n8n community node for **[Infomaniak kDrive](https://www.infomaniak.com/en/ksuite/kdrive)** — a sovereign Swiss cloud storage. Mirrors the ergonomics of n8n's Google Drive node so you can use kDrive as a drop-in source/sink in workflows.

> ⚠️ **Status: v0.1 starter.** Endpoints are wired against the documented Infomaniak REST API but **exact paths and request shapes need verification against the live API**. The Infomaniak API is REST/OAuth2, base URL `https://api.infomaniak.com`, with a hard limit of 60 requests/min. See [Verifying the endpoints](#verifying-the-endpoints) below.

## Features

| Resource | Operations |
|----------|------------|
| File     | Download · Upload · Get · Delete · Move · Copy · Rename · Search · Share (create link) |
| Folder   | List · Create · Delete |

## Installation (self-hosted)

### Option A — install from a local link (fastest dev loop)

```bash
git clone https://github.com/YOUR_USER/n8n-nodes-infomaniak-kdrive.git
cd n8n-nodes-infomaniak-kdrive
npm install
npm run build
npm link

# In your n8n custom folder
mkdir -p ~/.n8n/custom
cd ~/.n8n/custom
npm init -y                       # if not already
npm link n8n-nodes-infomaniak-kdrive

# Restart n8n
n8n start
```

### Option B — install from npm once published

In n8n: **Settings → Community Nodes → Install** → enter `n8n-nodes-infomaniak-kdrive`.

For Docker: set `N8N_COMMUNITY_PACKAGES_ENABLED=true` and install via the GUI, or bake it into your image:

```dockerfile
FROM n8nio/n8n:latest
USER root
RUN cd /usr/local/lib/node_modules/n8n && npm install n8n-nodes-infomaniak-kdrive
USER node
```

## Credentials

1. Go to [manager.infomaniak.com](https://manager.infomaniak.com) → **Profile → Developer → API tokens**.
2. Create a token with scope **`drive`**. Copy it immediately — it's shown only once.
3. Find your Drive ID: it's the numeric ID in the URL when you open kDrive at `ksuite.infomaniak.com/kdrive/<id>/`.
4. In n8n, create credentials of type **Infomaniak kDrive API** with the token and drive ID.

The credential test calls `GET /2/profile`, which confirms the token is valid.

## Usage example: Google-Drive-style pipeline

```
[Schedule] → [kDrive: Folder list (folderId=1)]
           → [Filter: name contains "invoice"]
           → [kDrive: File download]
           → [Your processing nodes]
           → [kDrive: File upload (parentId=<results folder>)]
```

`folderId = 1` is the kDrive root. Use **Folder → List** to discover IDs, then plug them into downstream nodes.

## Verifying the endpoints

Infomaniak's public REST docs do not exhaustively describe kDrive endpoints. The paths in this node were inferred from:

- the C# SDK [`anthonychaussin/DriveClient`](https://github.com/anthonychaussin/DriveClient),
- the official [`Infomaniak/android-kDrive`](https://github.com/Infomaniak/android-kDrive) (Ktor API layer),
- the WebDAV-based [`Infomaniak/flysystem-kdrive`](https://github.com/Infomaniak/flysystem-kdrive),
- Infomaniak API conventions: `/{version}/{command_path}`, OAuth2 / Bearer auth, 60 req/min hard rate limit.

Before publishing, **smoke-test every operation** against your own kDrive and adjust paths in `nodes/KDrive/KDrive.node.ts` where Infomaniak's actual API differs. The most likely deltas:

- **Upload** — kDrive supports direct upload for small files and a chunked/session upload for larger ones. This node uses the direct `POST /2/drive/{driveId}/upload` form. For files larger than a few hundred MB, port the chunked flow (`POST /2/drive/{driveId}/upload/session` → `PUT .../chunk/{n}` → `POST .../session/finish`).
- **Download** — the endpoint may return a 302 redirect to a signed CDN URL; n8n's HTTP helper follows redirects by default.
- **Share link** — the exact body shape (`password`, `valid_until`, `permission`, `can_download`) is best-effort. Confirm in the API explorer.
- **Search** — query parameter names (`query`, `types`, `extensions`) follow the pattern used by the official mobile client.

## Development

```bash
npm run dev    # tsc --watch
npm run lint   # checks node + credential conventions
npm run build  # compile + copy icons to dist/
```

## Roadmap

- [ ] Chunked upload for large files
- [ ] Resource locator with folder browser (load options helpers)
- [ ] Trigger node: poll a folder for new files
- [ ] OAuth2 credential alongside the personal API token
- [ ] Convert to load-options-based dropdowns for folder/file selection

## License

MIT
