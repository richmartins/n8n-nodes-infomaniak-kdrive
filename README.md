# n8n-nodes-infomaniak-kdrive

n8n community node for **[Infomaniak kDrive](https://www.infomaniak.com/en/ksuite/kdrive)** — a sovereign Swiss cloud storage. Mirrors the ergonomics of n8n's Google Drive node so you can use kDrive as a drop-in source/sink in workflows.

## Features

| Resource | Operations                                                                             |
| -------- | -------------------------------------------------------------------------------------- |
| File     | Download · Upload · Get · Delete · Move · Copy · Rename · Search · Share (create link) |
| Folder   | List · Create · Delete                                                                 |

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
- [ ] Choose licence
