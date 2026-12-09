"""Read generation settings out of image metadata.

ComfyUI PNGs store the API graph as "prompt" (and the editor graph as "workflow").
A1111 / Forge store a text block as "parameters".
"""
import re

SAMPLERS = ("KSampler", "KSamplerAdvanced", "SamplerCustom", "SamplerCustomAdvanced")
TEXT_KEYS = ("text", "prompt", "string", "value", "text_g", "wildcard_text", "populated_text")
MODEL_KEYS = ("unet_name", "ckpt_name", "model_name", "gguf_name")
SKIP_LINKS = ("clip", "vae", "model", "image", "image1", "pixels")


def is_link(v):
    return isinstance(v, list) and len(v) == 2 and isinstance(v[0], (str, int)) and isinstance(v[1], int)


def node(graph, link):
    return graph.get(str(link[0])) if is_link(link) else None


def num(v):
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) else None


def resolve_text(graph, val, depth=0):
    """follow a conditioning / text link back to the prompt strings"""
    if depth > 12:
        return []
    if isinstance(val, str):
        return [val] if val.strip() else []
    n = node(graph, val)
    if not n:
        return []
    inp = n.get("inputs", {})
    for k in TEXT_KEYS:
        if k in inp:
            got = resolve_text(graph, inp[k], depth + 1)
            if got:
                return got
    out = []
    for k, v in inp.items():  # ConditioningCombine, FluxGuidance, ...
        if is_link(v) and k not in SKIP_LINKS:
            out += resolve_text(graph, v, depth + 1)
    return out


def text_node(graph, link, depth=0):
    """(node, key) that holds the literal prompt behind a conditioning link, when there is a single path"""
    n = node(graph, link)
    if not n or depth > 12:
        return None
    inp = n.get("inputs", {})
    for k in TEXT_KEYS:
        if isinstance(inp.get(k), str):
            return n, k
        if is_link(inp.get(k)):
            return text_node(graph, inp[k], depth + 1)
    links = [v for k, v in inp.items() if is_link(v) and k not in SKIP_LINKS]
    return text_node(graph, links[0], depth + 1) if len(links) == 1 else None


def lora_from_node(n):
    """yield (name, strength_model, strength_clip) for LoRA loader style nodes"""
    inp = n.get("inputs", {})
    if isinstance(inp.get("lora_name"), str):
        yield inp["lora_name"], num(inp.get("strength_model", inp.get("strength", 1.0))), num(inp.get("strength_clip"))
    for v in inp.values():  # rgthree Power Lora Loader: lora_1 = {on, lora, strength, strengthTwo}
        if isinstance(v, dict) and isinstance(v.get("lora"), str) and v.get("on", True) and v["lora"] != "None":
            yield v["lora"], num(v.get("strength", 1.0)), num(v.get("strengthTwo", v.get("strength")))


def trace_latent_is_empty(graph, link, depth=0):
    n = node(graph, link)
    if not n or depth > 10:
        return False
    if "Empty" in n.get("class_type", ""):
        return True
    nxt = n.get("inputs", {}).get("samples") or n.get("inputs", {}).get("latent_image")
    return trace_latent_is_empty(graph, nxt, depth + 1) if nxt else False


def main_sampler(graph):
    """the sampler that starts from an empty latent (text-to-image), else the first one"""
    samplers = [(k, n) for k, n in graph.items() if isinstance(n, dict) and n.get("class_type") in SAMPLERS]
    if not samplers:
        return None, None
    return next(((k, n) for k, n in samplers if trace_latent_is_empty(graph, n["inputs"].get("latent_image"))),
                samplers[0])


def conditioning_source(graph, sampler):
    """inputs dict that holds positive/negative/cfg (the sampler itself, or its CFGGuider)"""
    inp = sampler["inputs"]
    if "guider" in inp:
        g = node(graph, inp["guider"])
        return g["inputs"] if g else {}
    return inp


def base_name(path):
    return re.split(r"[\\/]", path)[-1]


def parse_comfy(graph):
    info = {"loras": []}
    _, main = main_sampler(graph)
    if main:
        inp = main["inputs"]
        src = conditioning_source(graph, main)
        pos, neg = src.get("positive", src.get("conditioning")), src.get("negative")
        info["cfg"] = num(src.get("cfg"))
        model_link = src.get("model") if "guider" in inp else inp.get("model")
        info["positive"] = "\n".join(dict.fromkeys(resolve_text(graph, pos))) if pos else ""
        info["negative"] = "\n".join(dict.fromkeys(resolve_text(graph, neg))) if neg else ""
        seed = inp.get("seed", inp.get("noise_seed"))
        if is_link(seed) or (seed is None and "noise" in inp):  # RandomNoise node
            seed = (node(graph, seed if is_link(seed) else inp["noise"]) or {}).get("inputs", {}).get("noise_seed")
        info["seed"] = seed if isinstance(seed, int) else None
        info["steps"] = num(inp.get("steps"))
        info["sampler"] = inp.get("sampler_name") if isinstance(inp.get("sampler_name"), str) else None
        info["scheduler"] = inp.get("scheduler") if isinstance(inp.get("scheduler"), str) else None
        info["denoise"] = num(inp.get("denoise"))
        for key in ("sampler", "sigmas"):  # SamplerCustom*: KSamplerSelect / BasicScheduler
            sn = node(graph, inp.get(key))
            if sn:
                si = sn.get("inputs", {})
                info["sampler"] = info["sampler"] or si.get("sampler_name")
                info["scheduler"] = info["scheduler"] or si.get("scheduler")
                info["steps"] = info["steps"] or num(si.get("steps"))
                info["denoise"] = info["denoise"] or num(si.get("denoise"))
        seen, link = 0, model_link  # model chain: LoRAs, shift, base model
        while link and seen < 40:
            n = node(graph, link)
            if not n:
                break
            seen += 1
            ni = n.get("inputs", {})
            info["loras"] += list(lora_from_node(n))
            if num(ni.get("shift")) is not None and "shift" not in info:
                info["shift"] = ni["shift"]
            name = next((ni[k] for k in MODEL_KEYS if isinstance(ni.get(k), str)), None)
            if name:
                info["model"] = name
                break
            link = ni.get("model")
        info["loras"].reverse()  # base -> last applied
    names = {l[0] for l in info["loras"]}
    for n in graph.values():  # LoRAs on other branches (detailers, ...)
        if isinstance(n, dict):
            for l in lora_from_node(n):
                if l[0] not in names:
                    info["loras"].append(l)
                    names.add(l[0])
    if "model" not in info:
        for n in graph.values():
            ni = n.get("inputs", {}) if isinstance(n, dict) else {}
            name = next((ni[k] for k in MODEL_KEYS if isinstance(ni.get(k), str)), None)
            if name:
                info["model"] = name
                break
    return info


def parse_a1111(text):
    info = {"loras": []}
    neg_i = text.find("\nNegative prompt:")
    steps_i = text.rfind("\nSteps:")
    end_pos = neg_i if neg_i >= 0 else (steps_i if steps_i >= 0 else len(text))
    info["positive"] = text[:end_pos].strip()
    info["negative"] = text[neg_i + 17: steps_i if steps_i > neg_i else len(text)].strip() if neg_i >= 0 else ""
    for m in re.finditer(r"<lora:([^:>]+):([-\d.]+)(?::([-\d.]+))?>", info["positive"]):
        info["loras"].append((m.group(1) + ".safetensors", float(m.group(2)),
                              float(m.group(3)) if m.group(3) else float(m.group(2))))
    if steps_i >= 0:
        kv = dict(re.findall(r"([A-Za-z][\w \-]*?):\s*(\"[^\"]*\"|[^,]+)", text[steps_i:]))
        kv = {k.strip(): v.strip().strip('"') for k, v in kv.items()}

        def f(k, t):
            return t(kv[k]) if k in kv and re.match(r"^-?[\d.]+$", kv[k]) else None

        info.update(steps=f("Steps", int), cfg=f("CFG scale", float), seed=f("Seed", int),
                    sampler=kv.get("Sampler"), scheduler=kv.get("Schedule type"),
                    model=kv.get("Model"), shift=f("Shift", float), denoise=None)
    return info
