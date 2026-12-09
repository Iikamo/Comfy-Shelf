"""ComfyUI custom node entry point.

Adds no nodes. It mounts the gallery on ComfyUI's own server at  /comfy-shelf/  and adds a
"Comfy Shelf" button to the ComfyUI menu (see js/). Paths come from ComfyUI itself.
"""
import asyncio
import os
import sys

NODE_CLASS_MAPPINGS = {}
NODE_DISPLAY_NAME_MAPPINGS = {}
WEB_DIRECTORY = "./js"
__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]

MOUNT = "/comfy-shelf"


def _setup():
    from aiohttp import web

    import folder_paths
    from server import PromptServer

    try:
        from comfy.cli_args import args
        port = args.port
        tls = bool(getattr(args, "tls_keyfile", None))
        listen = [h.strip() for h in str(args.listen or "127.0.0.1").split(",") if h.strip()]
    except Exception:
        port, tls, listen = 8188, False, ["127.0.0.1"]

    from .core.api import LOCAL_HOSTS, SECURITY_HEADERS, dispatch, is_loopback

    # ComfyUI only compares Origin with Host, which a DNS-rebinding page passes. When ComfyUI listens on this PC
    # only, accept local host names only; with --listen on the network the user chose to expose it.
    allowed_hosts = set(LOCAL_HOSTS) if all(is_loopback(h) for h in listen) else None
    from .core.config import Config
    from .core.store import Gallery

    user_dir = folder_paths.get_user_directory()
    here = os.path.dirname(os.path.abspath(__file__))
    triggers = None
    for cand in (os.path.join(os.path.dirname(here), "ComfyUI_Auto_LoRA_Trigger", "triggers.json"),):
        if os.path.exists(cand):
            triggers = cand
    cfg = Config(
        output_dir=folder_paths.get_output_directory(),
        data_dir=os.path.join(user_dir, "comfy-shelf"),
        workflows_dir=os.path.join(user_dir, "default", "workflows"),
        lora_dirs=folder_paths.get_folder_paths("loras"),
        comfy_url=f"{'https' if tls else 'http'}://127.0.0.1:{port}",
        triggers_file=triggers,
    )
    gallery = Gallery(cfg)
    routes = PromptServer.instance.routes

    async def handle(request):
        sub = request.match_info.get("tail", "")
        if request.path == MOUNT:
            raise web.HTTPFound(MOUNT + "/")
        body = await request.read() if request.method == "POST" else b""
        loop = asyncio.get_running_loop()
        r = await loop.run_in_executor(None, dispatch, gallery, request.method, "/" + sub,
                                       dict(request.query), dict(request.headers), body, allowed_hosts)
        headers = {**SECURITY_HEADERS, **r.headers}
        if r.file:
            return web.FileResponse(r.file, status=r.status, headers={**headers, "Content-Type": r.content_type})
        return web.Response(status=r.status, body=r.body, headers={**headers, "Content-Type": r.content_type})

    routes.get(MOUNT)(handle)
    routes.get(MOUNT + "/{tail:.*}")(handle)
    routes.post(MOUNT + "/{tail:.*}")(handle)

    def first_index():
        try:
            gallery.index_all(verbose=True)
        except Exception as e:
            print("[comfy-shelf] first index failed:", e)
        gallery.start_auto_index()

    import threading
    threading.Thread(target=first_index, daemon=True, name="comfy-shelf-first-index").start()
    print(f"[comfy-shelf] mounted at {MOUNT}/")


try:
    _setup()
except ImportError as e:  # imported outside ComfyUI (tests, standalone)
    if "folder_paths" not in str(e) and "server" not in str(e):
        print("[comfy-shelf] not loaded:", e, file=sys.stderr)
except Exception as e:
    print("[comfy-shelf] failed to start:", e, file=sys.stderr)
