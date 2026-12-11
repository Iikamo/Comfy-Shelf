# Comfy Shelf

[日本語](README.ja.md)

A local gallery for your ComfyUI outputs, organized around LoRAs.

- **Images**: indexes every image in `output/`. You can search prompts and filter by LoRA, model, folder or tag. Images can be rated, favorited, tagged and annotated.
- **Delete** images: one at a time from the viewer (button or Delete key), or several at once with *Select* (Shift+click for a range, Ctrl+click to start selecting). The files are deleted for good after a confirmation; for single images you can turn the confirmation off.
- Group images that differ only by seed (*Show seed variants* switch).
- **LoRA pages** combine three sources:
  - what the file itself says: base model, rank, training images, trigger candidates from the training tags
  - how you actually used the LoRA: strengths, models, other LoRAs it was often combined with, sample images
  - your own notes (Markdown)
- **How-to page**: all your LoRA notes on one page with a table of contents. You can import existing Markdown notes and export everything back to `.md`.
- **Workflows**:
  - Save any image's workflow straight into ComfyUI's workflow list with one click (no download, no copying files).
  - Download it as JSON.
  - Images that only kept the API prompt (no editor workflow) are rebuilt into a loadable workflow.
- **Re-generate**: change the prompt, seed, steps, CFG or LoRA strengths and queue it on ComfyUI. The results appear in the gallery.
- Reads ComfyUI metadata and A1111/Forge `parameters`. It handles common loaders, including rgthree Power Lora Loader.
- Material-style UI, English and Japanese, dark (default) / light / system theme, collapsible filters, and a "blur thumbnails" switch for screen sharing.
- No cloud, no CDN, no telemetry. The only dependency is Pillow.

## Install

### As a ComfyUI custom node (recommended)

```
cd ComfyUI/custom_nodes
git clone https://github.com/Iikamo/Comfy-Shelf
```

Restart ComfyUI, then open **http://127.0.0.1:8188/comfy-shelf/**. You can also use *Extensions → Open Comfy Shelf* in the ComfyUI menu.

Paths come from ComfyUI itself: the output folder, `extra_model_paths` LoRA folders, and the user folder. The gallery database is kept in `ComfyUI/user/comfy-shelf/`. The node adds no nodes to the graph.

### Standalone

Needs Python 3.9+ and Pillow (`pip install Pillow`). ComfyUI only has to be running when you send workflows or re-generate.

```
python run_shelf.py --comfy-dir /path/to/ComfyUI
```

Then open http://127.0.0.1:8190/. The launchers `run_shelf.bat` and `run_shelf.sh` do the same.

Options:

| option | meaning |
|---|---|
| `--comfy-dir` | ComfyUI folder. `output/`, `models/loras/` and `user/default/workflows/` are derived from it |
| `--output-dir` | image folder to index; overrides the one derived from `--comfy-dir` |
| `--lora-dir` | extra LoRA folder (repeatable) |
| `--comfy-url` | ComfyUI address for re-generation (default `http://127.0.0.1:8188`) |
| `--data-dir` | where the database and thumbnails go |
| `--exclude-dir` | output subfolder name to skip (repeatable) |
| `--triggers-file` | optional JSON `{"lora.safetensors": ["trigger", ...]}` |
| `--docs-dir` | LoRA notes folder (default `<data-dir>/lora-docs`) |
| `--host` / `--port` | default `127.0.0.1:8190` |
| `--config` | JSON file with the same settings (see `config.example.json`) |
| `--index-only` | update the database and exit |
| `--window` | open in its own desktop window instead of a browser (see below) |

### Desktop window (Windows)

Comfy Shelf can also run as a desktop app in its own window instead of a browser tab. It is the same standalone server, shown in a [pywebview](https://pywebview.flowrl.com/) window (Microsoft Edge WebView2, which comes with Windows 10/11). Closing the window stops the server.

```
python -m pip install pywebview
python run_shelf.py --comfy-dir C:\path\to\ComfyUI --window
```

Or double-click `run_shelf_window.bat` (it reads `config.json` like `run_shelf.bat`, or takes the ComfyUI folder as its first argument). To use a specific Python, such as a venv, set `SHELF_PYTHON` to its `python.exe`.

- If the port is already taken (for example the browser version is running), the window takes a free port instead.
- Theme and language are kept in `<data-dir>/webview/`. They are stored per address, so keep `--port` fixed to keep them.
- Links to other sites and "open image in a new tab" open in your normal browser. Download buttons ask where to save (starting in your Downloads folder).

## LoRA notes are Markdown files (let your AI agent write them)

Each LoRA's notes are stored as one Markdown file in the notes folder:

- custom node: `ComfyUI/user/comfy-shelf/lora-docs/`
- standalone: `<data-dir>/lora-docs/`

The folder is the source of truth. Adding, editing or deleting a file there adds, changes or removes that LoRA's notes within a minute, or right away when you press rescan. Edits made in the gallery are written back to the file.

```
---
lora: my_style_v1.safetensors
title: My Style v1
trigger: "@mystyle"
strength: 0.4 / 0.7 / 1.0      # min / recommended / max
clip: 0
base_model: Anima
category: style
source_url: https://...
---

Free Markdown notes.
```

Because the notes are just files, any agent that can write files can maintain them, such as Claude Code, Codex or Cursor. On the **How-to** page, *Add with an AI agent* shows the folder and copies ready-made instructions for your agent. The instructions point the agent at:

- `api/loras`: which LoRAs have no notes yet
- `api/lora/<file>`: training tags, trigger candidates, and how you used the LoRA

## Importing your LoRA notes

On the **How-to** page, choose *Import Markdown*, then paste your notes or choose a file. Each `##`/`###` section that mentions a LoRA file name, such as `` `my_style.safetensors` ``, becomes the notes of that LoRA. A line like ``Trigger: `@mystyle` `` fills the trigger field. Existing notes are kept unless you tick *Overwrite*.

## Security

The gallery can write workflow files into ComfyUI and queue generations, so:

- It listens on `127.0.0.1` only by default.
- Every action that changes something needs a custom request header and a JSON body. Other websites open in your browser therefore cannot trigger them: no CSRF, and no CORS is granted.
- Cross-origin `Origin` headers are rejected.
- The standalone server rejects unknown `Host` names, to guard against DNS rebinding.
- File access is limited to the configured output folder.
- As a custom node it also rejects unknown `Host` names while ComfyUI listens only on this PC. ComfyUI's own check compares Origin with Host only, so this closes the DNS-rebinding gap for the gallery.
- Pages cannot be embedded in other sites (`X-Frame-Options`, CSP `frame-ancestors`), and the CSP allows scripts from the gallery's own files only.

**Re-generate runs the graph stored in the image.** Only re-generate images you made yourself. An image from someone else can carry any graph, including nodes from custom packs you have installed.

There is **no login**. Do not expose it to the internet. `--host 0.0.0.0` makes it reachable to everyone on your network.

## Notes

- Auto-rescan runs every 60 s. The ↻ button rescans immediately.
- Re-generated images get `_regen` appended to their filename prefix.
- Converted workflows use an automatic layout. Widget values are restored, but node positions and groups are not.

## License

MIT. Icons: Material Icons (Apache 2.0).
