"""LoRA files: training metadata from the safetensors header, file listing, Markdown notes import/export."""
import json
import re
import struct
from pathlib import Path

LORA_EXT = {".safetensors", ".pt", ".ckpt", ".bin"}
MAX_HEADER = 100 * 1024 * 1024


def list_lora_files(dirs):
    """{file name: path} for every LoRA file under the given folders (first one wins on duplicates)"""
    out = {}
    for d in dirs:
        d = Path(d)
        if not d.exists():
            continue
        for p in d.rglob("*"):
            if p.suffix.lower() in LORA_EXT and p.is_file():
                out.setdefault(p.name, p)
    return out


def read_header(path):
    """the safetensors JSON header (tensor table + __metadata__), without reading the weights"""
    with open(path, "rb") as f:
        raw = f.read(8)
        if len(raw) < 8:
            return {}
        n = struct.unpack("<Q", raw)[0]
        if n <= 0 or n > MAX_HEADER:
            return {}
        return json.loads(f.read(n))


def _json(v):
    try:
        return json.loads(v) if isinstance(v, str) else v
    except ValueError:
        return None


def file_info(path):
    """what the file itself says about how it was trained"""
    path = Path(path)
    info = {"file": path.name, "size": path.stat().st_size}
    if path.suffix.lower() != ".safetensors":
        return info
    try:
        header = read_header(path)
    except (OSError, ValueError):
        return info
    meta = header.get("__metadata__", {}) or {}
    keys = [k for k in header if k != "__metadata__"]
    info["tensors"] = len(keys)
    info["format"] = ("LoKr" if any(".lokr_" in k for k in keys) else
                      "LoHa" if any(".hada_" in k for k in keys) else "LoRA")
    pick = {
        "title": meta.get("modelspec.title") or meta.get("ss_output_name"),
        "base_model": meta.get("ss_base_model_version") or meta.get("modelspec.architecture"),
        "trained_on": meta.get("ss_sd_model_name"),
        "rank": meta.get("ss_network_dim"), "alpha": meta.get("ss_network_alpha"),
        "images": meta.get("ss_num_train_images"), "steps": meta.get("ss_steps") or meta.get("ss_max_train_steps"),
        "epochs": meta.get("ss_epoch") or meta.get("ss_num_epochs"),
        "resolution": meta.get("modelspec.resolution"),
        "trigger_phrase": meta.get("modelspec.trigger_phrase"),
        "description": meta.get("modelspec.description"),
        "date": meta.get("modelspec.date"),
    }
    info.update({k: v for k, v in pick.items() if v not in (None, "", "None")})
    freq = _json(meta.get("ss_tag_frequency")) or {}
    total = collections_sum(freq)
    if total:
        n_img = int(meta.get("ss_num_train_images") or 0) or max(max(t.values()) for t in freq.values() if t)
        top = sorted(total.items(), key=lambda x: -x[1])
        info["top_tags"] = [[t, c] for t, c in top[:30]]
        # trigger candidates: tags on (almost) every training image, or the usual "@name"/rare-token style
        cands = [t for t, c in top if c >= 0.95 * n_img and t not in GENERIC_TAGS]
        cands += [t for t, _ in top[:60] if t.startswith("@") and t not in cands]
        info["trigger_candidates"] = cands[:5]
        info["tagged_images"] = n_img
    return info


GENERIC_TAGS = {"1girl", "1boy", "solo", "2girls", "multiple girls", "looking at viewer", "simple background",
                "white background", "highres", "absurdres", "masterpiece", "best quality", "female focus",
                "smile", "blush", "open mouth", "long hair", "short hair", "breasts"}


def collections_sum(freq):
    total = {}
    for tags in freq.values():
        if isinstance(tags, dict):
            for t, c in tags.items():
                t = t.strip()
                if t:
                    total[t] = total.get(t, 0) + int(c)
    return total


def load_triggers(path):
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        return {Path(k).name: v for k, v in data.items() if isinstance(v, list)}
    except (OSError, ValueError, AttributeError):
        return {}


# ---------------------------------------------------------------- Markdown
FILE_RE = re.compile(r"[`'\"]?([^\s`'\"/\\]+\.(?:safetensors|pt|ckpt))[`'\"]?", re.I)


def import_markdown(md, known_names):
    """Split notes into "#..." sections and assign each to the LoRA file it names.
    Returns {file name: section markdown}. A section that names several files goes to the first one."""
    lines = md.replace("\r\n", "\n").split("\n")
    sections, cur = [], None
    for line in lines:
        m = re.match(r"^(#{2,4})\s+(.*)", line)
        if m:
            cur = {"title": m.group(2).strip(), "level": len(m.group(1)), "body": []}
            sections.append(cur)
        elif cur is not None:
            cur["body"].append(line)
    lower = {n.lower(): n for n in known_names}
    out = {}
    for s in sections:
        text = "\n".join(s["body"]).strip()
        hits = [m.group(1) for m in FILE_RE.finditer(text + "\n" + s["title"])]
        name = next((lower[h.lower()] for h in hits if h.lower() in lower), None)
        if not name and hits:
            name = hits[0]
        if name and name not in out:
            out[name] = {"title": s["title"], "notes": text}
    return out


def export_markdown(docs, usage, lang="ja"):
    L = {"ja": {"title": "LoRA 使い方まとめ", "file": "ファイル", "trigger": "トリガー", "strength": "強度",
                "base": "対応モデル", "category": "分類", "source": "配布元", "used": "使用枚数"},
         "en": {"title": "LoRA how-to", "file": "File", "trigger": "Trigger", "strength": "Strength",
                "base": "Base model", "category": "Category", "source": "Source", "used": "Images"}}[lang if lang in ("ja", "en") else "en"]
    out = [f"# {L['title']}", ""]
    for d in docs:
        out.append(f"## {d.get('title') or d['name']}")
        out.append("")
        out.append(f"- {L['file']}: `{d['name']}`")
        if d.get("trigger"):
            out.append(f"- {L['trigger']}: `{d['trigger']}`")
        s = [d.get("strength_min"), d.get("strength_default"), d.get("strength_max")]
        if any(v is not None for v in s):
            rng = " / ".join("-" if v is None else str(v) for v in s)
            clip = f" (CLIP {d['clip_strength']})" if d.get("clip_strength") is not None else ""
            out.append(f"- {L['strength']} (min / default / max): {rng}{clip}")
        for key in ("base_model", "category", "source_url"):
            if d.get(key):
                out.append(f"- {L['base' if key == 'base_model' else 'source' if key == 'source_url' else key]}: {d[key]}")
        if usage.get(d["name"]):
            out.append(f"- {L['used']}: {usage[d['name']]}")
        if d.get("notes"):
            out += ["", d["notes"].strip()]
        out.append("")
    return "\n".join(out)


# ---------------------------------------------------------------- one Markdown file per LoRA (lora-docs/)
DOC_KEYS = ("lora", "title", "trigger", "strength", "clip", "base_model", "category", "source_url")


def doc_filename(lora_name):
    stem = re.sub(r"\.(safetensors|pt|ckpt|bin)$", "", lora_name, flags=re.I)
    return re.sub(r'[\/:*?"<>|\x00-\x1f]+', "_", stem).strip(" .")[:150] + ".md"


def _num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def parse_doc_file(text):
    """front matter (key: value lines between --- lines) + Markdown notes -> fields for lora_docs"""
    text = text.lstrip("\ufeff").replace("\r\n", "\n")
    meta, notes = {}, text
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", text, re.S)
    if m:
        notes = m.group(2)
        for line in m.group(1).split("\n"):
            if ":" in line and not line.lstrip().startswith("#"):
                k, v = line.split(":", 1)
                v = v.strip()
                if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
                    v = v[1:-1]
                meta[k.strip().lower()] = v
    out = {"lora": meta.get("lora") or meta.get("file"), "notes": notes.strip()}
    for k in ("title", "trigger", "base_model", "category", "source_url"):
        out[k] = meta.get(k) or None
    s = meta.get("strength", "")
    parts = [p.strip() for p in re.split(r"[/,]", s)] if s else []
    if len(parts) == 3:
        out["strength_min"], out["strength_default"], out["strength_max"] = (_num(p) for p in parts)
    elif len(parts) == 1:
        out["strength_default"] = _num(parts[0])
    for k in ("strength_min", "strength_default", "strength_max"):
        if meta.get(k):
            out[k] = _num(meta[k])
    out["clip_strength"] = _num(meta.get("clip", meta.get("clip_strength")))
    return out


def render_doc_file(name, d):
    def q(v):
        v = " ".join(str(v).splitlines()).strip()
        return f'"{v}"' if v[:1] in "@'\"#!&*[{>|%`" or ": " in v else v

    fmt = lambda v: "" if v is None else (f"{v:g}" if isinstance(v, float) else str(v))
    lines = ["---", f"lora: {q(name)}"]
    for k in ("title", "trigger"):
        if d.get(k):
            lines.append(f"{k}: {q(d[k])}")
    s = [d.get("strength_min"), d.get("strength_default"), d.get("strength_max")]
    if any(v is not None for v in s):
        lines.append("strength: " + " / ".join(fmt(v) or "-" for v in s))
    if d.get("clip_strength") is not None:
        lines.append(f"clip: {fmt(d['clip_strength'])}")
    for k in ("base_model", "category", "source_url"):
        if d.get(k):
            lines.append(f"{k}: {q(d[k])}")
    lines.append("---")
    return "\n".join(lines) + "\n\n" + (d.get("notes") or "").strip() + "\n"
