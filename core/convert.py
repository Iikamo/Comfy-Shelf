"""Convert a ComfyUI API-format prompt (what scripts send to /prompt and what every PNG stores as "prompt")
into a UI workflow (what the ComfyUI editor saves / loads), using the node definitions from /object_info.

Layout is automatic: one column per depth in the graph, nodes stacked top to bottom.
"""
import json
from collections import defaultdict

WIDGET_TYPES = {"INT", "FLOAT", "STRING", "BOOLEAN", "COMBO"}


def _is_link(v):
    return isinstance(v, list) and len(v) == 2 and isinstance(v[0], (str, int)) and isinstance(v[1], int)


def _spec_inputs(defn):
    """ordered [(name, type, opts, optional)] from an object_info entry"""
    inp = defn.get("input", {})
    order = defn.get("input_order") or {k: list(inp.get(k, {}).keys()) for k in ("required", "optional")}
    out = []
    for group in ("required", "optional"):
        for name in order.get(group, []):
            spec = inp.get(group, {}).get(name)
            if spec is None:
                continue
            typ = spec[0]
            opts = spec[1] if len(spec) > 1 and isinstance(spec[1], dict) else {}
            out.append((name, "COMBO" if isinstance(typ, list) else typ, opts, group == "optional"))
    return out


def _depths(graph):
    memo = {}

    def depth(nid, stack=()):
        if nid in memo:
            return memo[nid]
        if nid in stack:
            return 0
        d = 0
        for v in graph[nid].get("inputs", {}).values():
            if _is_link(v) and str(v[0]) in graph:
                d = max(d, depth(str(v[0]), stack + (nid,)) + 1)
        memo[nid] = d
        return d

    for nid in graph:
        depth(nid)
    return memo


def api_to_workflow(graph, object_info):
    graph = {str(k): v for k, v in graph.items() if isinstance(v, dict) and "class_type" in v}
    ids = {k: i + 1 for i, k in enumerate(graph)}
    depths = _depths(graph)
    cols = defaultdict(list)
    for k in graph:
        cols[depths[k]].append(k)

    nodes, links, link_id = {}, [], 0
    # outputs first, so links can register on them
    for k, n in graph.items():
        defn = object_info.get(n["class_type"])
        if defn:
            names = defn.get("output_name") or defn.get("output") or []
            types = defn.get("output") or []
            outputs = [{"name": names[i] if i < len(names) else t, "type": t, "links": [], "slot_index": i}
                       for i, t in enumerate(types)]
        else:
            outputs = []
        nodes[k] = {"id": ids[k], "type": n["class_type"], "pos": [0, 0], "size": [320, 120], "flags": {},
                    "order": 0, "mode": 0, "inputs": [], "outputs": outputs,
                    "properties": {"Node name for S&R": n["class_type"]}, "widgets_values": []}
        title = (n.get("_meta") or {}).get("title")
        if title and title != n["class_type"]:
            nodes[k]["title"] = title

    def ensure_output(src, slot):
        outs = nodes[src]["outputs"]
        while len(outs) <= slot:
            outs.append({"name": f"out{len(outs)}", "type": "*", "links": [], "slot_index": len(outs)})
        return outs[slot]

    def add_link(src, slot, dst_node, dst_slot):
        nonlocal link_id
        link_id += 1
        out = ensure_output(src, slot)
        out["links"].append(link_id)
        links.append([link_id, ids[src], slot, dst_node["id"], dst_slot, out["type"]])
        return link_id

    for k, n in graph.items():
        node = nodes[k]
        vals = n.get("inputs", {})
        defn = object_info.get(n["class_type"])
        if defn:
            for name, typ, opts, optional in _spec_inputs(defn):
                v = vals.get(name)
                if typ == "COMFY_DYNAMICCOMBO_V3":  # value + the chosen option's sub-widgets ("format.bit_depth")
                    options = opts.get("options", [])
                    chosen = v if isinstance(v, str) else (options[0]["key"] if options else "")
                    node["widgets_values"].append(chosen)
                    opt = next((o for o in options if o.get("key") == chosen), {})
                    for sub, sspec in opt.get("inputs", {}).get("required", {}).items():
                        sopts = sspec[1] if len(sspec) > 1 and isinstance(sspec[1], dict) else {}
                        node["widgets_values"].append(vals.get(f"{name}.{sub}", sopts.get("default", "")))
                    continue
                is_widget = typ in WIDGET_TYPES
                if is_widget:
                    if _is_link(v) and str(v[0]) in graph:  # widget driven by another node
                        slot = len(node["inputs"])
                        node["inputs"].append({"name": name, "type": typ, "widget": {"name": name}, "link": None})
                        node["inputs"][slot]["link"] = add_link(str(v[0]), v[1], node, slot)
                        wv = opts.get("default", "")
                    else:
                        wv = v if v is not None else opts.get("default", "")
                        if typ == "COMBO" and v is None:
                            choices = defn["input"].get("optional" if optional else "required", {}).get(name, [[]])[0]
                            wv = choices[0] if isinstance(choices, list) and choices else ""
                    node["widgets_values"].append(wv)
                    if typ == "INT" and (opts.get("control_after_generate") or name in ("seed", "noise_seed")):
                        node["widgets_values"].append("fixed")
                else:
                    slot = len(node["inputs"])
                    entry = {"name": name, "type": typ, "link": None}
                    if optional:
                        entry["shape"] = 7
                    node["inputs"].append(entry)
                    if _is_link(v) and str(v[0]) in graph:
                        entry["link"] = add_link(str(v[0]), v[1], node, slot)
        else:  # unknown node type (custom node not installed): keep the data, best effort
            for name, v in vals.items():
                if _is_link(v) and str(v[0]) in graph:
                    slot = len(node["inputs"])
                    node["inputs"].append({"name": name, "type": "*", "link": None})
                    node["inputs"][slot]["link"] = add_link(str(v[0]), v[1], node, slot)
                else:
                    node["widgets_values"].append(v)
        lines = sum(1 for w in node["widgets_values"] if isinstance(w, str) and len(w) > 60)
        node["size"] = [340, 60 + 26 * (len(node["inputs"]) + len(node["widgets_values"])) + 90 * lines]

    order = 0
    for d in sorted(cols):
        y = 80
        for k in cols[d]:
            nodes[k]["pos"] = [80 + d * 400, y]
            nodes[k]["order"] = order
            order += 1
            y += nodes[k]["size"][1] + 50

    return {
        "last_node_id": len(nodes), "last_link_id": link_id,
        "nodes": list(nodes.values()), "links": links, "groups": [], "config": {},
        "extra": {"ds": {"scale": 0.7, "offset": [0, 0]}}, "version": 0.4,
    }

