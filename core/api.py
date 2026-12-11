"""HTTP routes, independent of the web framework.

dispatch() takes (method, path, query, headers, body bytes) relative to the gallery's mount point and returns a
Response. Both the standalone server and the ComfyUI custom node call it.

Security model (the gallery can write files into ComfyUI and queue generations):
- requests that change something must be POST with the header  X-Comfy-Shelf: 1  and a JSON body.
  Browsers do not let another site send a custom header cross-origin without a CORS preflight, which is never
  granted here, so a malicious page cannot trigger these actions.
- if an Origin header is present it must match the Host.
- the standalone server also rejects unknown Host names (DNS rebinding), unless it listens on all interfaces.
"""
import ipaddress
import json
import mimetypes
import re
import urllib.parse
from dataclasses import dataclass, field
from pathlib import Path

from .store import GalleryError

WEB = Path(__file__).resolve().parent.parent / "web"
LOCAL_HOSTS = {"127.0.0.1", "localhost", "::1", "[::1]"}

# sent with every response: no framing (clickjacking), scripts only from our own files
SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                               "img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; "
                               "form-action 'none'; frame-ancestors 'none'",
}
JOB_ID = re.compile(r"^[A-Za-z0-9-]{1,64}$")


def is_loopback(host):
    host = (host or "").strip().strip("[]").lower()
    if host == "localhost":
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


@dataclass
class Response:
    status: int = 200
    body: bytes = b""
    content_type: str = "application/json; charset=utf-8"
    headers: dict = field(default_factory=dict)
    file: Path = None  # send this file instead of body


def js(data, status=200):
    return Response(status, json.dumps(data, ensure_ascii=False).encode("utf-8"))


def attachment(text, name, ctype):
    return Response(200, text.encode("utf-8") if isinstance(text, str) else text, ctype,
                    {"Content-Disposition": f"attachment; filename*=UTF-8''{urllib.parse.quote(name)}"})


def error(code, detail="", status=400):
    return js({"error": code, "detail": detail}, status)


def host_allowed(headers, allowed_hosts):
    if allowed_hosts is None:
        return True
    host = (headers.get("host") or "").lower()
    name = host.rsplit(":", 1)[0] if not host.startswith("[") else host.split("]")[0] + "]"
    return name in allowed_hosts


def origin_ok(headers):
    origin = headers.get("origin")
    if not origin or origin == "null":
        return origin != "null"
    return urllib.parse.urlparse(origin).netloc.lower() == (headers.get("host") or "").lower()


def static(name):
    p = (WEB / name).resolve()
    if WEB.resolve() not in p.parents and p != WEB.resolve() or not p.is_file():
        return error("not_found", status=404)
    ctype = mimetypes.guess_type(str(p))[0] or "application/octet-stream"
    if ctype.startswith("text/") or ctype.endswith("javascript"):
        ctype += "; charset=utf-8"
    return Response(200, content_type=ctype, file=p, headers={"Cache-Control": "no-cache"})


def dispatch(g, method, path, query, headers, body=b"", allowed_hosts=None):
    headers = {k.lower(): v for k, v in headers.items()}
    if not host_allowed(headers, allowed_hosts):
        return error("bad_host", status=403)
    parts = [urllib.parse.unquote(p) for p in path.strip("/").split("/") if p]
    try:
        if method == "GET":
            return _get(g, parts, query)
        if method == "POST":
            if headers.get("x-comfy-shelf") != "1" or not origin_ok(headers):
                return error("forbidden", status=403)
            if "application/json" not in (headers.get("content-type") or ""):
                return error("json_required", status=415)
            data = json.loads(body or b"{}")
            if not isinstance(data, dict):
                return error("bad_request")
            return _post(g, parts, data)
        return error("method", status=405)
    except GalleryError as e:
        return error(e.code, e.detail, 503 if e.code == "comfy_offline" else 400)
    except (ValueError, KeyError, TypeError) as e:
        return error("bad_request", str(e))


def _get(g, parts, q):
    if not parts or parts == ["index.html"]:
        return static("index.html")
    head = parts[0]
    if head == "static" and len(parts) >= 2:
        return static("/".join(parts[1:]))
    if head in ("img", "thumb") and len(parts) == 2:
        f = g.image_file(int(parts[1])) if head == "img" else g.thumb(int(parts[1]))
        if not f:
            return error("not_found", status=404)
        ctype = "image/webp" if head == "thumb" else (mimetypes.guess_type(str(f))[0] or "image/png")
        headers = {"Cache-Control": "max-age=3600"}
        if head == "img":  # shown inline, but saved under its own name (not "1234") by download links
            headers["Content-Disposition"] = f"inline; filename*=UTF-8''{urllib.parse.quote(f.name)}"
        return Response(200, content_type=ctype, file=f, headers=headers)
    if head != "api" or len(parts) < 2:
        return error("not_found", status=404)
    what = parts[1]
    arg = parts[2] if len(parts) > 2 else None
    if what == "images":
        return js(g.images(q))
    if what == "facets":
        return js(g.facets())
    if what == "image" and arg:
        d = g.detail(int(arg))
        return js(d) if d else error("not_found", status=404)
    if what == "workflow" and arg:
        wf, _ = g.workflow_for(int(arg))
        stem = Path(g._row(int(arg))["filename"]).stem
        return attachment(json.dumps(wf, ensure_ascii=False), f"{stem}_workflow.json", "application/json; charset=utf-8")
    if what in ("prompt", "params") and arg:
        text, fname = g.raw(int(arg), what)
        if text is None:
            return error("not_found", status=404)
        stem = Path(fname).stem
        return attachment(text, f"{stem}_{'api.json' if what == 'prompt' else 'parameters.txt'}",
                          "application/json; charset=utf-8" if what == "prompt" else "text/plain; charset=utf-8")
    if what == "editable" and arg:
        return js(g.editable(int(arg)))
    if what == "job" and arg:
        if not JOB_ID.match(arg):
            return error("bad_request", "job id")
        return js(g.job(arg))
    if what == "saved_workflow" and arg:
        text, name = g.saved_workflow(int(arg))
        if text is None:
            return error("not_found", status=404)
        return attachment(text, f"{name}.json", "application/json; charset=utf-8")
    if what == "loras":
        return js(g.lora_list())
    if what == "lora" and arg:
        return js(g.lora_detail(arg))
    if what == "lora_docs":
        return js(g.lora_docs())
    if what == "lora_docs.md":
        return attachment(g.export_docs_md(q.get("lang", "en")), "lora-howto.md", "text/markdown; charset=utf-8")
    if what == "config":
        c = g.cfg
        return js({"output_dir": str(c.output_dir), "workflows_dir": str(c.workflows_dir or ""),
                   "lora_dirs": [str(p) for p in c.lora_dirs], "comfy_url": c.comfy_url,
                   "send_subdir": c.send_subdir, "data_dir": str(c.data_dir), "docs_dir": str(c.docs_dir)})
    return error("not_found", status=404)


def _post(g, parts, data):
    what = parts[1] if len(parts) > 1 and parts[0] == "api" else None
    arg = parts[2] if len(parts) > 2 else None
    if what == "reindex":
        return js(g.index_all())
    if what == "image" and arg:
        return js(g.update_image(int(arg), data))
    if what == "send" and arg:
        return js(g.send_to_comfy(int(arg), data.get("name")))
    if what == "regen" and arg:
        return js(g.regenerate(int(arg), data))
    if what == "lora" and arg:
        return js(g.save_lora_doc(arg, data))
    if what == "delete":
        return js(g.delete_images([int(i) for i in data.get("ids", [])]))
    if what == "restore":
        return js(g.restore_images([int(i) for i in data.get("ids", [])]))
    if what == "empty_trash":
        if data.get("confirm") != "empty":
            return error("bad_request", "confirm")
        return js(g.empty_trash())
    if what == "lora_import":
        return js(g.import_docs_md(str(data.get("markdown", "")), bool(data.get("overwrite"))))
    return error("not_found", status=404)
