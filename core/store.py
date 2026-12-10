"""The gallery: SQLite index of generated images, LoRA how-to notes, ComfyUI export / re-generation."""
import hashlib
import json
import random
import re
import shutil
import sqlite3
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

from . import loras as L
from .convert import api_to_workflow
from .parse import (base_name, conditioning_source, lora_from_node, main_sampler, node, parse_a1111, parse_comfy,
                    text_node)

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp"}

SCHEMA = """
CREATE TABLE IF NOT EXISTS images (
  id INTEGER PRIMARY KEY,
  path TEXT UNIQUE NOT NULL,
  folder TEXT, filename TEXT,
  mtime REAL, size INTEGER, width INTEGER, height INTEGER,
  positive TEXT, negative TEXT,
  model TEXT, seed INTEGER, steps INTEGER, cfg REAL, sampler TEXT, scheduler TEXT,
  denoise REAL, shift REAL,
  source TEXT,
  prompt_json TEXT, workflow_json TEXT, params_text TEXT,
  favorite INTEGER DEFAULT 0, rating INTEGER DEFAULT 0, notes TEXT DEFAULT '',
  missing INTEGER DEFAULT 0,
  indexed_at REAL,
  gen_key TEXT,
  trashed TEXT,
  orig_path TEXT
);
CREATE TABLE IF NOT EXISTS image_loras (
  image_id INTEGER, name TEXT, strength_model REAL, strength_clip REAL,
  FOREIGN KEY(image_id) REFERENCES images(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS image_tags (
  image_id INTEGER, tag TEXT,
  FOREIGN KEY(image_id) REFERENCES images(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS workflows (
  id INTEGER PRIMARY KEY, path TEXT UNIQUE, name TEXT, mtime REAL, json TEXT
);
CREATE TABLE IF NOT EXISTS lora_docs (
  name TEXT PRIMARY KEY,
  title TEXT, trigger TEXT, category TEXT, base_model TEXT, source_url TEXT,
  strength_min REAL, strength_default REAL, strength_max REAL, clip_strength REAL,
  notes TEXT, updated_at REAL
);
CREATE TABLE IF NOT EXISTS lora_doc_files (
  path TEXT PRIMARY KEY, name TEXT, mtime REAL
);
CREATE INDEX IF NOT EXISTS il_name ON image_loras(name);
CREATE INDEX IF NOT EXISTS il_img ON image_loras(image_id);
CREATE INDEX IF NOT EXISTS it_tag ON image_tags(tag);
CREATE INDEX IF NOT EXISTS im_model ON images(model);
CREATE INDEX IF NOT EXISTS im_mtime ON images(mtime);
"""

DOC_FIELDS = ("title", "trigger", "category", "base_model", "source_url", "strength_min", "strength_default",
              "strength_max", "clip_strength", "notes")
LIST_COLS = ("i.id,COALESCE(i.orig_path,i.path) path,i.trashed,i.folder,i.filename,i.mtime,i.width,i.height,i.model,i.seed,i.favorite,i.rating,i.gen_key,"
             "(SELECT COUNT(*) FROM images v WHERE v.gen_key=i.gen_key AND v.missing=0) variants")
NONE = "(none)"


def gen_key(row, loras):
    """identical for images whose settings match except for the seed (None when there is nothing to compare)"""
    if not (row.get("positive") or row.get("model")):
        return None
    r = lambda v: round(v, 4) if isinstance(v, float) else v
    key = [row.get(k) if not isinstance(row.get(k), float) else r(row.get(k))
           for k in ("positive", "negative", "model", "steps", "cfg", "sampler", "scheduler", "denoise", "shift",
                     "width", "height")]
    key.append(sorted((base_name(n), r(sm), r(sc)) for n, sm, sc in loras))
    return hashlib.sha1(json.dumps(key, ensure_ascii=False, default=str).encode("utf-8")).hexdigest()[:20]


DOCS_README = """# LoRA how-to notes

One Markdown file per LoRA. Comfy Shelf reads this folder every minute (or when you press rescan).
Adding, editing or deleting a file here adds, changes or removes that LoRA's notes. Edits made in the
gallery are written back to the file.

```
---
lora: my_style_v1.safetensors      # LoRA file name (required unless the file is named after it)
title: My Style v1
trigger: "@mystyle"
strength: 0.4 / 0.7 / 1.0           # min / recommended / max  (or a single number)
clip: 0
base_model: Anima
category: style                     # style, character, concept, body, detail, speed-up ...
source_url: https://example.com/...
---

Free Markdown: what it does, prompt tips, good combinations, problems.
```
"""


class GalleryError(Exception):
    """an error whose message is meant for the user (code = i18n key)"""

    def __init__(self, code, detail=""):
        super().__init__(f"{code}: {detail}" if detail else code)
        self.code, self.detail = code, detail


class Gallery:
    def __init__(self, cfg):
        self.cfg = cfg
        self.lock = threading.Lock()
        self.docs_lock = threading.RLock()
        self._lora_files = (0, {})
        self._file_info = {}
        self._migrate()
        self.sync_docs()

    def _migrate(self):
        con = self.connect()
        try:
            cols = {r[1] for r in con.execute("PRAGMA table_info(images)")}
            if "gen_key" not in cols:
                con.execute("ALTER TABLE images ADD COLUMN gen_key TEXT")
            for col in ("trashed", "orig_path"):
                if col not in cols:
                    con.execute(f"ALTER TABLE images ADD COLUMN {col} TEXT")
            con.execute("CREATE INDEX IF NOT EXISTS im_genkey ON images(gen_key)")
            rows = con.execute("SELECT * FROM images WHERE gen_key IS NULL AND source<>'none'").fetchall()
            for row in rows:
                loras = con.execute("SELECT name,strength_model,strength_clip FROM image_loras WHERE image_id=?",
                                    (row["id"],)).fetchall()
                con.execute("UPDATE images SET gen_key=? WHERE id=?", (gen_key(dict(row), [tuple(l) for l in loras]), row["id"]))
            con.commit()
        finally:
            con.close()

    # ------------------------------------------------------------ db
    def connect(self):
        con = sqlite3.connect(self.cfg.db_path, check_same_thread=False, timeout=30)
        con.row_factory = sqlite3.Row
        con.execute("PRAGMA foreign_keys = ON")
        con.execute("PRAGMA journal_mode = WAL")
        con.executescript(SCHEMA)
        return con

    def query(self, sql, args=(), one=False):
        con = self.connect()
        try:
            cur = con.execute(sql, args)
            return cur.fetchone() if one else cur.fetchall()
        finally:
            con.close()

    def execute(self, sql, args=()):
        con = self.connect()
        try:
            con.execute(sql, args)
            con.commit()
        finally:
            con.close()

    # ------------------------------------------------------------ indexing
    def _excluded(self, rel):
        parts = rel.split("/")[:-1]
        return any(p in self.cfg.exclude_dirs for p in parts)

    def index_all(self, verbose=False):
        t0 = time.time()
        out = self.cfg.output_dir
        with self.lock:
            con = self.connect()
            known = {r["path"]: (r["mtime"], r["size"], r["id"])
                     for r in con.execute("SELECT id,path,mtime,size FROM images")}
            present, added, updated = set(), 0, 0
            if out.exists():
                for p in out.rglob("*"):
                    if p.suffix.lower() not in IMAGE_EXT or not p.is_file():
                        continue
                    rel = p.relative_to(out).as_posix()
                    if self._excluded(rel):
                        continue
                    present.add(rel)
                    st = p.stat()
                    k = known.get(rel)
                    if k and abs(k[0] - st.st_mtime) < 1e-3 and k[1] == st.st_size:
                        continue
                    try:
                        row = self.read_image(p, rel, st)
                    except Exception as e:  # partial / broken file: try again next scan
                        if verbose:
                            print("  skip", rel, e)
                        continue
                    loras = row.pop("loras")
                    if k:
                        sets = ",".join(f"{c}=?" for c in row)
                        con.execute(f"UPDATE images SET {sets}, missing=0 WHERE id=?", [*row.values(), k[2]])
                        img_id = k[2]
                        con.execute("DELETE FROM image_loras WHERE image_id=?", (img_id,))
                        updated += 1
                    else:
                        cur = con.execute(f"INSERT INTO images ({','.join(row)}) VALUES ({','.join('?' * len(row))})",
                                          list(row.values()))
                        img_id = cur.lastrowid
                        added += 1
                    con.executemany("INSERT INTO image_loras VALUES (?,?,?,?)",
                                    [(img_id, base_name(n), sm, sc) for n, sm, sc in loras])
            gone = [k for k in known if k not in present]
            con.executemany("UPDATE images SET missing=1 WHERE path=?", [(g,) for g in gone])
            con.executemany("UPDATE images SET missing=0 WHERE path=?", [(p,) for p in present if p in known])
            self._index_workflows(con)
            con.commit()
            con.close()
        self.sync_docs()
        if verbose:
            print(f"[comfy-shelf] indexed: +{added} new, {updated} updated, {len(gone)} missing ({time.time() - t0:.1f}s)")
        return {"added": added, "updated": updated, "missing": len(gone)}

    def _index_workflows(self, con):
        wdir = self.cfg.workflows_dir
        seen = set()
        if wdir and wdir.exists():
            for p in wdir.rglob("*.json"):
                rel = p.relative_to(wdir).as_posix()
                seen.add(rel)
                st = p.stat()
                r = con.execute("SELECT mtime FROM workflows WHERE path=?", (rel,)).fetchone()
                if r and abs(r[0] - st.st_mtime) < 1e-3:
                    continue
                con.execute("INSERT INTO workflows (path,name,mtime,json) VALUES (?,?,?,?) ON CONFLICT(path) DO UPDATE "
                            "SET name=excluded.name, mtime=excluded.mtime, json=excluded.json",
                            (rel, p.stem, st.st_mtime, p.read_text(encoding="utf-8", errors="replace")))
        for (rel,) in con.execute("SELECT path FROM workflows").fetchall():
            if rel not in seen:
                con.execute("DELETE FROM workflows WHERE path=?", (rel,))

    @staticmethod
    def read_image(p, rel, st):
        with Image.open(p) as im:
            w, h = im.size
            meta = dict(im.info)
        prompt, workflow, params = meta.get("prompt"), meta.get("workflow"), meta.get("parameters")
        info, source = {"loras": []}, "none"
        if prompt:
            try:
                info, source = parse_comfy(json.loads(prompt)), "comfy"
            except Exception:
                pass
        elif params:
            info, source = parse_a1111(params), "a1111"
        row = {
            "path": rel, "folder": rel.rsplit("/", 1)[0] if "/" in rel else "", "filename": p.name,
            "mtime": st.st_mtime, "size": st.st_size, "width": w, "height": h,
            "positive": info.get("positive", ""), "negative": info.get("negative", ""),
            "model": info.get("model"), "seed": info.get("seed"), "steps": info.get("steps"),
            "cfg": info.get("cfg"), "sampler": info.get("sampler"), "scheduler": info.get("scheduler"),
            "denoise": info.get("denoise"), "shift": info.get("shift"), "source": source,
            "prompt_json": prompt, "workflow_json": workflow, "params_text": params,
            "indexed_at": time.time(), "loras": info.get("loras", []),
        }
        row["gen_key"] = gen_key(row, row["loras"])
        return row

    def image_file(self, img_id):
        r = self.query("SELECT path, trashed FROM images WHERE id=?", (img_id,), one=True)
        if not r:
            return None
        root = self.cfg.trash_dir if r["trashed"] else self.cfg.output_dir
        p = (root / (r["trashed"] or r["path"])).resolve()
        if root.resolve() not in p.parents or not p.exists():
            return None
        return p

    # ------------------------------------------------------------ delete
    def delete_images(self, ids):
        """delete the image files for good (and their rows and thumbnails)"""
        out, trash = self.cfg.output_dir.resolve(), self.cfg.trash_dir.resolve()
        done, failed = [], []
        with self.lock:
            con = self.connect()
            try:
                for img_id in dict.fromkeys(int(i) for i in ids):
                    r = con.execute("SELECT path, trashed FROM images WHERE id=?", (img_id,)).fetchone()
                    if not r:
                        continue
                    root = trash if r["trashed"] else out
                    f = (root / (r["trashed"] or r["path"])).resolve()
                    if root not in f.parents:
                        failed.append(img_id)
                        continue
                    try:
                        if f.exists():
                            f.unlink()
                    except OSError:  # locked or read-only: keep the row so the image does not silently vanish
                        failed.append(img_id)
                        continue
                    t = self.cfg.thumbs_dir / f"{img_id}.webp"
                    if t.exists():
                        t.unlink()
                    con.execute("DELETE FROM images WHERE id=?", (img_id,))
                    done.append(img_id)
                con.commit()
            finally:
                con.close()
        return {"deleted": done, "failed": failed}

    # Images moved to the trash by older versions can still be restored or emptied.

    def restore_images(self, ids):
        done, failed = [], []
        with self.lock:
            con = self.connect()
            try:
                for img_id in ids:
                    r = con.execute("SELECT orig_path, trashed FROM images WHERE id=?", (int(img_id),)).fetchone()
                    if not r or not r["trashed"]:
                        continue
                    src, dst = self.cfg.trash_dir / r["trashed"], self.cfg.output_dir / r["orig_path"]
                    if dst.exists() or not src.exists():
                        failed.append(int(img_id))
                        continue
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    shutil.move(str(src), str(dst))
                    con.execute("DELETE FROM images WHERE path=? AND id<>?", (r["orig_path"], int(img_id)))  # stale row
                    con.execute("UPDATE images SET path=orig_path, orig_path=NULL, trashed=NULL, missing=0 WHERE id=?",
                                (int(img_id),))
                    done.append(int(img_id))
                con.commit()
            finally:
                con.close()
        return {"restored": done, "failed": failed}

    def empty_trash(self):
        """permanently delete everything in the trash"""
        with self.lock:
            con = self.connect()
            try:
                rows = con.execute("SELECT id, trashed FROM images WHERE trashed IS NOT NULL").fetchall()
                for r in rows:
                    f = (self.cfg.trash_dir / r["trashed"]).resolve()
                    if self.cfg.trash_dir.resolve() in f.parents and f.exists():
                        f.unlink()
                    t = self.cfg.thumbs_dir / f"{r['id']}.webp"
                    if t.exists():
                        t.unlink()
                    con.execute("DELETE FROM images WHERE id=?", (r["id"],))
                con.commit()
            finally:
                con.close()
        for d in sorted((p for p in self.cfg.trash_dir.rglob("*") if p.is_dir()), key=lambda p: -len(p.parts)):
            try:
                d.rmdir()  # only removes empty folders
            except OSError:
                pass
        return {"removed": len(rows)}

    def thumb(self, img_id):
        src = self.image_file(img_id)
        if not src:
            return None
        self.cfg.thumbs_dir.mkdir(parents=True, exist_ok=True)
        t = self.cfg.thumbs_dir / f"{img_id}.webp"
        if not t.exists() or t.stat().st_mtime < src.stat().st_mtime:
            with Image.open(src) as im:
                im = im.convert("RGB")
                im.thumbnail((420, 630))
                im.save(t, "WEBP", quality=82)
        return t

    # ------------------------------------------------------------ browse
    def images(self, q):
        if q.get("trash") == "1":
            where, args = ["i.trashed IS NOT NULL"], []
        else:
            where, args = ["i.missing=0", "i.trashed IS NULL"], []
        for word in (q.get("q") or "").split():
            where.append("(i.positive LIKE ? OR i.negative LIKE ? OR i.path LIKE ? OR i.notes LIKE ? "
                         "OR i.id IN (SELECT image_id FROM image_tags WHERE tag LIKE ?))")
            args += [f"%{word}%"] * 5
        if q.get("lora") == NONE:
            where.append("i.id NOT IN (SELECT image_id FROM image_loras)")
        elif q.get("lora"):
            for name in q["lora"].split("|"):
                where.append("i.id IN (SELECT image_id FROM image_loras WHERE name=?)")
                args.append(name)
        for key in ("model", "folder", "source"):
            if key in q and q[key] is not None and q[key] != "":
                where.append(f"COALESCE(i.{key},'')=?")
                args.append("" if q[key] == NONE else q[key])
        if q.get("tag"):
            where.append("i.id IN (SELECT image_id FROM image_tags WHERE tag=?)")
            args.append(q["tag"])
        if q.get("fav") == "1":
            where.append("i.favorite=1")
        if q.get("gen"):
            where.append("i.gen_key=?")
            args.append(q["gen"])
        if q.get("collapse") == "1":  # one image per "same settings, other seed" group: the newest that passes the filters
            w_inner = " AND ".join(x.replace("i.", "j.") for x in where)
            where.append(f"(i.gen_key IS NULL OR NOT EXISTS (SELECT 1 FROM images j WHERE j.gen_key=i.gen_key AND {w_inner} "
                         "AND (j.mtime>i.mtime OR (j.mtime=i.mtime AND j.id>i.id))))")
            args = args + args
        order = {"new": "i.mtime DESC", "old": "i.mtime ASC", "rating": "i.rating DESC, i.mtime DESC",
                 "name": "i.path ASC"}.get(q.get("sort", "new"), "i.mtime DESC")
        limit = max(1, min(int(q.get("limit", 120)), 500))
        offset = max(0, int(q.get("offset", 0)))
        w = " AND ".join(where)
        con = self.connect()
        try:
            total = con.execute(f"SELECT COUNT(*) FROM images i WHERE {w}", args).fetchone()[0]
            items = [dict(r) for r in con.execute(
                f"SELECT {LIST_COLS} FROM images i WHERE {w} ORDER BY {order} LIMIT ? OFFSET ?", args + [limit, offset])]
            if items:
                ids = [r["id"] for r in items]
                lmap = {}
                for r in con.execute(f"SELECT image_id,name,strength_model FROM image_loras WHERE image_id IN "
                                     f"({','.join('?' * len(ids))})", ids):
                    lmap.setdefault(r[0], []).append([r[1], r[2]])
                for it in items:
                    it["loras"] = lmap.get(it["id"], [])
        finally:
            con.close()
        return {"total": total, "items": items}

    def facets(self):
        con = self.connect()
        try:
            return {
                "loras": [dict(r) for r in con.execute(
                    "SELECT l.name, COUNT(DISTINCT l.image_id) n FROM image_loras l JOIN images i ON i.id=l.image_id "
                    "WHERE i.missing=0 GROUP BY l.name ORDER BY n DESC")],
                "no_lora": con.execute("SELECT COUNT(*) FROM images WHERE missing=0 AND id NOT IN "
                                       "(SELECT image_id FROM image_loras)").fetchone()[0],
                "models": [dict(r) for r in con.execute(
                    f"SELECT COALESCE(model,'{NONE}') name, COUNT(*) n FROM images WHERE missing=0 GROUP BY model ORDER BY n DESC")],
                "folders": [dict(r) for r in con.execute(
                    "SELECT COALESCE(folder,'') name, COUNT(*) n FROM images WHERE missing=0 GROUP BY folder ORDER BY name")],
                "tags": [dict(r) for r in con.execute("SELECT tag name, COUNT(*) n FROM image_tags GROUP BY tag ORDER BY n DESC")],
                "total": con.execute("SELECT COUNT(*) FROM images WHERE missing=0").fetchone()[0],
                "trash": con.execute("SELECT COUNT(*) FROM images WHERE trashed IS NOT NULL").fetchone()[0],
                "workflows": [dict(r) for r in con.execute("SELECT id,path,name,mtime FROM workflows ORDER BY mtime DESC")],
            }
        finally:
            con.close()

    def detail(self, img_id):
        con = self.connect()
        try:
            r = con.execute("SELECT * FROM images WHERE id=?", (img_id,)).fetchone()
            if not r:
                return None
            d = dict(r)
            d["path"] = d.pop("orig_path") or d["path"]
            d["has_workflow"] = bool(d.pop("workflow_json"))
            d["has_prompt"] = bool(d.pop("prompt_json"))
            d["has_params"] = bool(d.pop("params_text"))
            d["workflow_converted"] = d["has_prompt"] and not d["has_workflow"]
            d["loras"] = [dict(x) for x in con.execute(
                "SELECT name,strength_model,strength_clip FROM image_loras WHERE image_id=?", (img_id,))]
            d["tags"] = [x[0] for x in con.execute("SELECT tag FROM image_tags WHERE image_id=? ORDER BY tag", (img_id,))]
            d["variants"] = con.execute("SELECT COUNT(*) FROM images WHERE gen_key=? AND missing=0",
                                        (d["gen_key"],)).fetchone()[0] if d.get("gen_key") else 1
            return d
        finally:
            con.close()

    def update_image(self, img_id, body):
        with self.lock:
            con = self.connect()
            try:
                if "favorite" in body:
                    con.execute("UPDATE images SET favorite=? WHERE id=?", (1 if body["favorite"] else 0, img_id))
                if "rating" in body:
                    con.execute("UPDATE images SET rating=? WHERE id=?", (max(0, min(5, int(body["rating"]))), img_id))
                if "notes" in body:
                    con.execute("UPDATE images SET notes=? WHERE id=?", (str(body["notes"])[:20000], img_id))
                if "tags" in body:
                    con.execute("DELETE FROM image_tags WHERE image_id=?", (img_id,))
                    tags = sorted({str(t).strip()[:80] for t in body["tags"] if str(t).strip()})
                    con.executemany("INSERT INTO image_tags VALUES (?,?)", [(img_id, t) for t in tags])
                con.commit()
            finally:
                con.close()
        return self.detail(img_id)

    def raw(self, img_id, kind):
        col = {"workflow": "workflow_json", "prompt": "prompt_json", "params": "params_text"}[kind]
        r = self.query(f"SELECT {col}, filename FROM images WHERE id=?", (img_id,), one=True)
        return (r[0], r[1]) if r and r[0] else (None, None)

    # ------------------------------------------------------------ LoRA how-to
    def lora_files(self):
        stamp, files = self._lora_files
        if time.time() - stamp > 60:
            files = L.list_lora_files(self.cfg.lora_dirs)
            self._lora_files = (time.time(), files)
        return files

    def lora_file_info(self, name):
        p = self.lora_files().get(name)
        if not p:
            return None
        key = (str(p), p.stat().st_mtime)
        if key not in self._file_info:
            self._file_info[key] = L.file_info(p)
        return self._file_info[key]

    def triggers_map(self):
        return L.load_triggers(self.cfg.triggers_file) if self.cfg.triggers_file else {}

    def lora_list(self):
        files = self.lora_files()
        con = self.connect()
        try:
            used = {r["name"]: dict(r) for r in con.execute(
                "SELECT l.name, COUNT(DISTINCT l.image_id) n, MAX(i.mtime) last FROM image_loras l "
                "JOIN images i ON i.id=l.image_id WHERE i.missing=0 GROUP BY l.name")}
            covers = {}
            for r in con.execute(
                    "SELECT l.name, i.id FROM image_loras l JOIN images i ON i.id=l.image_id WHERE i.missing=0 "
                    "ORDER BY i.favorite DESC, i.rating DESC, i.mtime DESC"):
                covers.setdefault(r[0], r[1])
            docs = {r["name"]: dict(r) for r in con.execute("SELECT * FROM lora_docs")}
        finally:
            con.close()
        trig = self.triggers_map()
        out = []
        for name in sorted(set(files) | set(used) | set(docs), key=str.lower):
            d = docs.get(name, {})
            out.append({
                "name": name, "installed": name in files, "n": used.get(name, {}).get("n", 0),
                "last": used.get(name, {}).get("last"), "cover": covers.get(name),
                "documented": bool(d.get("notes") or d.get("trigger")),
                "title": d.get("title"), "category": d.get("category"),
                "trigger": d.get("trigger") or ", ".join(trig.get(name, [])) or None,
            })
        return out

    def lora_detail(self, name):
        con = self.connect()
        try:
            doc = con.execute("SELECT * FROM lora_docs WHERE name=?", (name,)).fetchone()
            strengths = [dict(r) for r in con.execute(
                "SELECT ROUND(l.strength_model,2) s, COUNT(*) n FROM image_loras l JOIN images i ON i.id=l.image_id "
                "WHERE l.name=? AND i.missing=0 GROUP BY s ORDER BY s", (name,))]
            together = [dict(r) for r in con.execute(
                "SELECT l2.name, COUNT(*) n FROM image_loras l1 JOIN image_loras l2 ON l1.image_id=l2.image_id "
                "AND l2.name<>l1.name JOIN images i ON i.id=l1.image_id WHERE l1.name=? AND i.missing=0 "
                "GROUP BY l2.name ORDER BY n DESC LIMIT 10", (name,))]
            models = [dict(r) for r in con.execute(
                "SELECT COALESCE(i.model,'') name, COUNT(*) n FROM image_loras l JOIN images i ON i.id=l.image_id "
                "WHERE l.name=? AND i.missing=0 GROUP BY i.model ORDER BY n DESC LIMIT 8", (name,))]
            samples = [r[0] for r in con.execute(
                "SELECT DISTINCT i.id FROM image_loras l JOIN images i ON i.id=l.image_id WHERE l.name=? AND i.missing=0 "
                "ORDER BY i.favorite DESC, i.rating DESC, i.mtime DESC LIMIT 12", (name,))]
            total = con.execute("SELECT COUNT(DISTINCT l.image_id) FROM image_loras l JOIN images i ON i.id=l.image_id "
                                "WHERE l.name=? AND i.missing=0", (name,)).fetchone()[0]
        finally:
            con.close()
        return {"name": name, "installed": name in self.lora_files(), "doc": dict(doc) if doc else None,
                "file": self.lora_file_info(name), "triggers_file": self.triggers_map().get(name),
                "usage": {"images": total, "strengths": strengths, "together": together, "models": models},
                "samples": samples}

    def save_lora_doc(self, name, body):
        """save from the UI / import: database and the LoRA's Markdown file"""
        with self.docs_lock:
            self._upsert_doc(name, body)
            self._write_doc_file(name)
        return self.lora_detail(name)

    def _upsert_doc(self, name, body):
        vals = {}
        for k in DOC_FIELDS:
            v = body.get(k)
            if k.startswith("strength") or k == "clip_strength":
                try:
                    v = float(v) if v not in (None, "") else None
                except (TypeError, ValueError):
                    v = None
            else:
                v = str(v)[:50000] if v not in (None,) else None
            vals[k] = v
        with self.lock:
            con = self.connect()
            try:
                con.execute(f"INSERT INTO lora_docs (name,{','.join(DOC_FIELDS)},updated_at) VALUES "
                            f"({','.join('?' * (len(DOC_FIELDS) + 2))}) ON CONFLICT(name) DO UPDATE SET "
                            + ",".join(f"{k}=excluded.{k}" for k in DOC_FIELDS) + ",updated_at=excluded.updated_at",
                            [name, *vals.values(), time.time()])
                con.commit()
            finally:
                con.close()

    # Markdown files: the folder is the source of truth, so an agent or a text editor can add notes
    def _doc_path_for(self, name):
        r = self.query("SELECT path FROM lora_doc_files WHERE name=?", (name,), one=True)
        if r and (self.cfg.docs_dir / r[0]).exists():
            return self.cfg.docs_dir / r[0]
        return self.cfg.docs_dir / L.doc_filename(name)

    def _track(self, rel, name, mtime):
        con = self.connect()
        try:
            con.execute("DELETE FROM lora_doc_files WHERE name=? AND path<>?", (name, rel))
            con.execute("INSERT INTO lora_doc_files VALUES (?,?,?) ON CONFLICT(path) DO UPDATE SET name=excluded.name, "
                        "mtime=excluded.mtime", (rel, name, mtime))
            con.commit()
        finally:
            con.close()

    def _write_doc_file(self, name):
        doc = self.query("SELECT * FROM lora_docs WHERE name=?", (name,), one=True)
        if not doc:
            return
        path = self._doc_path_for(name)
        path.write_text(L.render_doc_file(name, dict(doc)), encoding="utf-8")
        self._track(path.name, name, path.stat().st_mtime)

    def _resolve_doc_name(self, fields, path):
        known = set(self.lora_files()) | {r[0] for r in self.query("SELECT DISTINCT name FROM image_loras")}
        lower = {n.lower(): n for n in known}
        want = (fields.get("lora") or "").strip()
        if want:
            want = base_name(want)
            if want.lower() in lower:
                return lower[want.lower()]
            stems = {Path(n).stem.lower(): n for n in known}
            return stems.get(Path(want).stem.lower() if Path(want).suffix else want.lower(),
                             want if Path(want).suffix else want + ".safetensors")
        stems = {Path(n).stem.lower(): n for n in known}
        return stems.get(path.stem.lower(), path.stem + ".safetensors")

    def sync_docs(self):
        """pick up new / edited / deleted files in docs_dir; write files for notes that only live in the database"""
        d = self.cfg.docs_dir
        with self.docs_lock:
            tracked = {r["path"]: dict(r) for r in self.query("SELECT * FROM lora_doc_files")}
            seen = set()
            changed = 0
            for path in sorted(d.glob("*.md")):
                if path.name.lower() == "readme.md":
                    continue
                seen.add(path.name)
                mt = path.stat().st_mtime
                t = tracked.get(path.name)
                if t and abs(t["mtime"] - mt) < 1e-3:
                    continue
                try:
                    fields = L.parse_doc_file(path.read_text(encoding="utf-8"))
                except (OSError, UnicodeDecodeError) as e:
                    print("[comfy-shelf] cannot read", path.name, e)
                    continue
                name = self._resolve_doc_name(fields, path)
                if t and t["name"] != name:  # the file now describes another LoRA
                    self.execute("DELETE FROM lora_docs WHERE name=?", (t["name"],))
                self._upsert_doc(name, fields)
                self._track(path.name, name, mt)
                changed += 1
            con = self.connect()
            try:
                for rel, t in tracked.items():
                    if rel not in seen:  # file deleted -> notes deleted
                        con.execute("DELETE FROM lora_docs WHERE name=?", (t["name"],))
                        con.execute("DELETE FROM lora_doc_files WHERE path=?", (rel,))
                        changed += 1
                con.commit()
                orphans = [r[0] for r in con.execute(
                    "SELECT name FROM lora_docs WHERE name NOT IN (SELECT name FROM lora_doc_files)")]
            finally:
                con.close()
            for name in orphans:
                self._write_doc_file(name)
            readme = d / "README.md"
            if not readme.exists():
                readme.write_text(DOCS_README, encoding="utf-8")
        return changed

    def lora_docs(self):
        return [dict(r) for r in self.query("SELECT * FROM lora_docs ORDER BY COALESCE(title,name) COLLATE NOCASE")]

    def export_docs_md(self, lang):
        usage = {r[0]: r[1] for r in self.query(
            "SELECT l.name, COUNT(DISTINCT l.image_id) FROM image_loras l JOIN images i ON i.id=l.image_id "
            "WHERE i.missing=0 GROUP BY l.name")}
        return L.export_markdown(self.lora_docs(), usage, lang)

    def import_docs_md(self, md, overwrite=False):
        known = set(self.lora_files()) | {r[0] for r in self.query("SELECT DISTINCT name FROM image_loras")}
        found = L.import_markdown(md, known)
        existing = {r["name"]: dict(r) for r in self.query("SELECT * FROM lora_docs")}
        done, skipped = [], []
        for name, sec in found.items():
            cur = existing.get(name) or {}
            if cur.get("notes") and not overwrite:
                skipped.append(name)
                continue
            body = {k: cur.get(k) for k in DOC_FIELDS}
            body["notes"] = sec["notes"]
            body["title"] = cur.get("title") or sec["title"]
            m = re.search(r"(?:トリガー|trigger)[^:：]*[:：]\s*`([^`]+)`", sec["notes"], re.I)
            if m and not body.get("trigger"):
                body["trigger"] = m.group(1)
            self.save_lora_doc(name, body)
            done.append(name)
        return {"imported": done, "skipped": skipped}

    # ------------------------------------------------------------ ComfyUI
    def comfy(self, path, data=None, timeout=15):
        req = urllib.request.Request(self.cfg.comfy_url + path,
                                     data=None if data is None else json.dumps(data).encode("utf-8"),
                                     headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            raise GalleryError("comfy_error", e.read().decode("utf-8", "replace")[:1500]) from None
        except (urllib.error.URLError, OSError):
            raise GalleryError("comfy_offline", self.cfg.comfy_url) from None

    def object_info(self):
        cache = self.cfg.object_info_cache
        if not cache.exists() or time.time() - cache.stat().st_mtime > 3600:
            try:
                oi = self.comfy("/object_info", timeout=60)
                cache.write_text(json.dumps(oi), encoding="utf-8")
                return oi
            except GalleryError:
                if not cache.exists():
                    raise
        return json.loads(cache.read_text(encoding="utf-8"))

    def _row(self, img_id):
        r = self.query("SELECT id,filename,prompt_json,workflow_json FROM images WHERE id=?", (img_id,), one=True)
        if not r:
            raise GalleryError("not_found")
        return r

    def workflow_for(self, img_id):
        r = self._row(img_id)
        if r["workflow_json"]:
            return json.loads(r["workflow_json"]), False
        if r["prompt_json"]:
            return api_to_workflow(json.loads(r["prompt_json"]), self.object_info()), True
        raise GalleryError("no_generation_data")

    def send_to_comfy(self, img_id, name):
        if not self.cfg.workflows_dir:
            raise GalleryError("no_workflows_dir")
        wf, converted = self.workflow_for(img_id)
        folder = self.cfg.workflows_dir / self.cfg.send_subdir
        folder.mkdir(parents=True, exist_ok=True)
        stem = re.sub(r'[\\/:*?"<>|\x00-\x1f]+', "_", name or Path(self._row(img_id)["filename"]).stem).strip(" .")
        stem = stem[:120] or "workflow"
        if re.fullmatch(r"(con|prn|aux|nul|com\d|lpt\d)(\..*)?", stem, re.I):
            stem = "_" + stem
        text = json.dumps(wf, ensure_ascii=False)
        dst, n = folder / f"{stem}.json", 2
        while dst.exists():
            try:
                if dst.read_text(encoding="utf-8") == text:  # saved before: do not make a copy
                    return {"path": f"{self.cfg.send_subdir}/{dst.name}", "converted": converted, "existed": True}
            except (OSError, UnicodeDecodeError):
                pass
            dst, n = folder / f"{stem}_{n}.json", n + 1
        dst.write_text(text, encoding="utf-8")
        return {"path": f"{self.cfg.send_subdir}/{dst.name}", "converted": converted, "existed": False}

    def editable(self, img_id):
        r = self._row(img_id)
        if not r["prompt_json"]:
            return {"ok": False}
        graph = json.loads(r["prompt_json"])
        _, main = main_sampler(graph)
        if not main:
            return {"ok": False}
        src = conditioning_source(graph, main)
        pos = text_node(graph, src.get("positive", src.get("conditioning")))
        neg = text_node(graph, src.get("negative")) if src.get("negative") else None
        info = parse_comfy(graph)
        return {"ok": True,
                "positive": pos[0]["inputs"][pos[1]] if pos else None,
                "negative": neg[0]["inputs"][neg[1]] if neg else None,
                "seed": info.get("seed"), "steps": info.get("steps"), "cfg": info.get("cfg"),
                "loras": [{"name": base_name(n), "strength": sm} for n, sm, _ in info.get("loras", [])]}

    def build_regen(self, img_id, body):
        """the stored API graph with the form's changes applied"""
        r = self._row(img_id)
        if not r["prompt_json"]:
            raise GalleryError("no_comfy_data")
        original = json.loads(r["prompt_json"])
        graph = json.loads(r["prompt_json"])
        _, main = main_sampler(graph)
        if not main:
            raise GalleryError("no_sampler")
        inp = main["inputs"]
        src = conditioning_source(graph, main)
        for key, link in (("positive", src.get("positive", src.get("conditioning"))), ("negative", src.get("negative"))):
            if body.get(key) is not None and link:
                t = text_node(graph, link)
                if t:
                    t[0]["inputs"][t[1]] = str(body[key])
        old_seed = parse_comfy(original).get("seed")
        seed = body.get("seed")
        seed = random.randint(1, 2 ** 48) if seed in (None, "", -1, "-1") else int(seed)
        for n in graph.values():  # every sampler / noise node that used the original seed (hires passes too)
            ni = n.get("inputs", {}) if isinstance(n, dict) else {}
            for k in ("seed", "noise_seed"):
                if isinstance(ni.get(k), int) and (ni[k] == old_seed or n is main):
                    ni[k] = seed
        if body.get("steps") not in (None, ""):
            if "steps" in inp:
                inp["steps"] = int(body["steps"])
            else:
                sn = node(graph, inp.get("sigmas"))
                if sn and "steps" in sn.get("inputs", {}):
                    sn["inputs"]["steps"] = int(body["steps"])
        if body.get("cfg") not in (None, ""):
            if "cfg" in src:
                src["cfg"] = float(body["cfg"])
        for name, strength in (body.get("loras") or {}).items():
            for n in graph.values():
                ni = n.get("inputs", {}) if isinstance(n, dict) else {}
                if isinstance(ni.get("lora_name"), str) and base_name(ni["lora_name"]) == name:
                    ni["strength_model" if "strength_model" in ni else "strength"] = float(strength)
                for v in ni.values():
                    if isinstance(v, dict) and isinstance(v.get("lora"), str) and base_name(v["lora"]) == name:
                        v["strength"] = float(strength)
        for n in graph.values():  # keep results apart from the originals
            ni = n.get("inputs", {}) if isinstance(n, dict) else {}
            if isinstance(ni.get("filename_prefix"), str) and not ni["filename_prefix"].endswith("_regen"):
                ni["filename_prefix"] += "_regen"
        return graph, seed

    def regenerate(self, img_id, body):
        graph, seed = self.build_regen(img_id, body)
        payload = {"prompt": graph, "client_id": "comfy-shelf"}
        try:
            payload["extra_data"] = {"extra_pnginfo": {"workflow": api_to_workflow(graph, self.object_info())}}
        except Exception:
            pass
        res = self.comfy("/prompt", payload)
        if res.get("node_errors"):
            raise GalleryError("comfy_error", json.dumps(res["node_errors"], ensure_ascii=False)[:1500])
        return {"prompt_id": res["prompt_id"], "seed": seed}

    def job(self, pid):
        h = self.comfy(f"/history/{pid}")
        if pid not in h:
            q = self.comfy("/queue")
            running = any(len(x) > 1 and x[1] == pid for x in q.get("queue_running", []))
            return {"state": "running" if running else "queued"}
        st = h[pid].get("status", {})
        if st.get("status_str") == "error":
            msg = next((m[1].get("exception_message") for m in st.get("messages", [])
                        if m and m[0] == "execution_error"), "")
            return {"state": "error", "message": msg}
        files = [((im.get("subfolder") + "/") if im.get("subfolder") else "") + im["filename"]
                 for out in h[pid].get("outputs", {}).values() for im in out.get("images", [])
                 if im.get("type") == "output"]
        self.index_all()
        ids = [r[0] for f in files for r in self.query("SELECT id FROM images WHERE path=?", (f,))]
        return {"state": "done", "ids": ids, "files": files}

    def saved_workflow(self, wf_id):
        r = self.query("SELECT json,name FROM workflows WHERE id=?", (wf_id,), one=True)
        return (r[0], r[1]) if r else (None, None)

    # ------------------------------------------------------------ background
    def start_auto_index(self):
        if self.cfg.auto_index_seconds <= 0:
            return

        def loop():
            while True:
                time.sleep(self.cfg.auto_index_seconds)
                try:
                    self.index_all()
                except Exception as e:  # keep the loop alive
                    print("[comfy-shelf] auto-index failed:", e)

        threading.Thread(target=loop, daemon=True, name="comfy-shelf-index").start()
