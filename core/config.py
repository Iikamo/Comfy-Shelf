from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional


@dataclass
class Config:
    output_dir: Path                      # ComfyUI output folder (scanned recursively)
    data_dir: Path                        # where the gallery keeps its DB, thumbnails and caches
    workflows_dir: Optional[Path] = None  # ComfyUI user/default/workflows (list + "send to ComfyUI")
    lora_dirs: List[Path] = field(default_factory=list)
    comfy_url: str = "http://127.0.0.1:8188"
    triggers_file: Optional[Path] = None  # optional {"lora.safetensors": ["trigger", ...]} map
    send_subdir: str = "gallery"          # subfolder of workflows_dir used by "send to ComfyUI"
    exclude_dirs: List[str] = field(default_factory=list)  # output subfolder names to skip
    auto_index_seconds: int = 60
    docs_dir: Optional[Path] = None       # one Markdown file per LoRA; default <data_dir>/lora-docs
    check_host: bool = True               # reject requests whose Host header is not local (DNS rebinding)

    def __post_init__(self):
        self.output_dir = Path(self.output_dir)
        self.data_dir = Path(self.data_dir)
        self.data_dir.mkdir(parents=True, exist_ok=True)
        if self.workflows_dir:
            self.workflows_dir = Path(self.workflows_dir)
        self.lora_dirs = [Path(p) for p in self.lora_dirs]
        if self.triggers_file:
            self.triggers_file = Path(self.triggers_file)
        self.comfy_url = self.comfy_url.rstrip("/")
        self.docs_dir = Path(self.docs_dir) if self.docs_dir else self.data_dir / "lora-docs"
        self.docs_dir.mkdir(parents=True, exist_ok=True)

    @property
    def db_path(self):
        return self.data_dir / "gallery.sqlite"

    @property
    def thumbs_dir(self):
        return self.data_dir / "thumbs"

    @property
    def trash_dir(self):
        return self.data_dir / "trash"

    @property
    def object_info_cache(self):
        return self.data_dir / "object_info.json"

    @classmethod
    def from_comfy_dir(cls, comfy_dir, data_dir=None, **kw):
        """Layout of a standard ComfyUI install (portable or git)."""
        comfy_dir = Path(comfy_dir)
        if (comfy_dir / "ComfyUI" / "main.py").exists():  # portable build: the code is one level down
            comfy_dir = comfy_dir / "ComfyUI"
        return cls(output_dir=comfy_dir / "output",
                   data_dir=Path(data_dir) if data_dir else comfy_dir / "user" / "comfy-shelf",
                   workflows_dir=comfy_dir / "user" / "default" / "workflows",
                   lora_dirs=[comfy_dir / "models" / "loras"],
                   **kw)
