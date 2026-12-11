"""Run Comfy Shelf as a standalone app (ComfyUI does not need to load it as a custom node).

  python run_shelf.py --comfy-dir /path/to/ComfyUI
  python run_shelf.py --output-dir /path/to/images --data-dir ./data      (browse only, any image folder)
  python run_shelf.py --comfy-dir /path/to/ComfyUI --window               (own app window, needs pywebview)

Settings can also come from a JSON file (--config), with the same names as the options below
(comfy_dir, output_dir, workflows_dir, lora_dirs, comfy_url, data_dir, host, port, exclude_dirs, triggers_file).
"""
import argparse
import json
import sys
import threading
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from core.config import Config  # noqa: E402
from core.server_std import make_server, serve, server_url  # noqa: E402


def run_window(cfg, host, port):
    """Serve on a background thread and show the gallery in its own desktop window
    (Edge WebView2 on Windows). Closing the window stops the server."""
    try:
        import webview
    except ImportError:
        raise SystemExit("[comfy-shelf] --window needs pywebview:  python -m pip install pywebview")
    srv = make_server(cfg, host, port, fallback_port=True)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = server_url(srv, host)
    print(f"[comfy-shelf] {url}  (close the window to stop)")
    webview.settings["ALLOW_DOWNLOADS"] = True  # workflow JSON / image / notes download buttons
    webview.create_window("Comfy Shelf", url, width=1400, height=900, min_size=(720, 520), text_select=True)
    # keep the theme and language choices between runs (stored per address, so keep the port fixed)
    webview.start(private_mode=False, storage_path=str(cfg.data_dir / "webview"))
    srv.shutdown()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config", help="JSON file with settings (command line options win)")
    ap.add_argument("--comfy-dir", help="ComfyUI folder; output/, user/default/workflows and models/loras are derived")
    ap.add_argument("--output-dir", help="images to index (default: <comfy-dir>/output)")
    ap.add_argument("--workflows-dir", help="ComfyUI saved workflows folder")
    ap.add_argument("--lora-dir", action="append", dest="lora_dirs", help="LoRA folder (repeatable)")
    ap.add_argument("--comfy-url", help="ComfyUI address for re-generation (default http://127.0.0.1:8188)")
    ap.add_argument("--data-dir", help="where the gallery database and thumbnails go")
    ap.add_argument("--docs-dir", help="LoRA notes folder, one Markdown file per LoRA (default <data-dir>/lora-docs)")
    ap.add_argument("--triggers-file", help='optional JSON {"lora.safetensors": ["trigger"]}')
    ap.add_argument("--exclude-dir", action="append", dest="exclude_dirs", help="output subfolder name to skip")
    ap.add_argument("--host", help="default 127.0.0.1 (this PC only). 0.0.0.0 = whole network, no login!")
    ap.add_argument("--port", type=int)
    ap.add_argument("--auto-index", type=int, help="re-scan every N seconds (0 = off, default 60)")
    ap.add_argument("--index-only", action="store_true", help="update the database and exit")
    ap.add_argument("--window", action="store_true", help="open in its own desktop window instead of a browser "
                    "(needs: pip install pywebview)")
    a = ap.parse_args()

    conf = {}
    if a.config:
        conf = json.loads(Path(a.config).read_text(encoding="utf-8"))
    for k, v in vars(a).items():
        if v is not None and k not in ("config", "index_only", "window"):
            conf[k] = v
    host, port = conf.pop("host", "127.0.0.1"), int(conf.pop("port", 8190))
    if "auto_index" in conf:
        conf["auto_index_seconds"] = conf.pop("auto_index")

    comfy_dir = conf.pop("comfy_dir", None)
    if comfy_dir:
        cfg = Config.from_comfy_dir(comfy_dir, conf.pop("data_dir", None),
                                    **{k: v for k, v in conf.items() if k not in ("output_dir",)})
        if conf.get("output_dir"):
            cfg.output_dir = Path(conf["output_dir"])
    elif conf.get("output_dir"):
        conf.setdefault("data_dir", str(HERE / "data"))
        cfg = Config(**conf)
    else:
        ap.error("give --comfy-dir or --output-dir (or a --config file)")

    if a.index_only:
        from core.store import Gallery
        Gallery(cfg).index_all(verbose=True)
        return
    if a.window:
        run_window(cfg, host, port)
    else:
        serve(cfg, host, port)


if __name__ == "__main__":
    main()
