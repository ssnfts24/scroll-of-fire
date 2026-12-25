
import hashlib, json, os, sys
office, root, outdir = sys.argv[1:4]
only = set(x for x in (sys.argv[4].split(",") if len(sys.argv) > 4 else []) if x)
bans = {}
if len(sys.argv) > 5 and sys.argv[5] and os.path.exists(sys.argv[5]):
    bans = {k: set(v) for k, v in
            json.load(open(sys.argv[5], encoding="utf-8")).items()}
sys.path.insert(0, office)
import tinymarks, tinymark_pack
from tinymarks import TinyDict, TinyMarks, canonical, B

BT = chr(96)  # a backtick, spelled so this driver rides a JS template
td = TinyDict()
tm = TinyMarks(td)
PROSE_MIN = 48
PROSE_CAP = 4

SURFACES = [
    {"name": "school-live", "root": True},
    {"name": "one-word-words", "list": "entries"},
    {"name": "codex-updates", "list": None},
    {"name": "spark-goods", "list": "items"},
    {"name": "documentation-hub", "list": "entries"},
    {"name": "link-graph", "dict": "pages"},
    {"name": "farm-garden-teaching", "dict": "guides"},
    {"name": "farm-western-wa", "list": "locations"},
    {"name": "codex-story", "list": "chapters"},
]

def sha(b):
    return hashlib.sha256(b).hexdigest()

def data_block(rid, payload):
    lit = payload.replace(BT, BT + BT)
    return ("TM: " + tinymarks.VERSION + " \u00b7 dict: " + td.stamp +
            "\n@" + rid + " ~S\nT \nS \nD '" + lit + BT)

def prose_block(rid, value):
    # the label must be one the dictionary carries (RECORD, code
    # ~S): an unknown label encodes as an empty code and the
    # record head refuses whole at decode
    return tm.encode_item({"id": rid, "label": "RECORD", "title": "",
                           "source": "", "body": value})

def prose_candidates(item):
    found = []
    def walk(node, path):
        if isinstance(node, dict):
            for k, v in node.items():
                if "." in k:
                    continue
                walk(v, path + [k])
        elif isinstance(node, str):
            if len(node) >= PROSE_MIN and canonical(node) == node:
                found.append((".".join(path), node))
    walk(item, [])
    found.sort(key=lambda kv: -len(kv[1]))
    return found[:PROSE_CAP]

def set_leaf(item, path, value):
    parts = path.split(".")
    node = item
    for p in parts[:-1]:
        node = node[p]
    node[parts[-1]] = value

def get_leaf(item, path):
    node = item
    for p in path.split("."):
        node = node[p]
    return node

def split_item(item, rid, banned):
    plain = json.dumps(item, ensure_ascii=False, separators=(",", ":"))
    if not isinstance(item, dict):
        return None, plain
    cands = [(p, v) for p, v in prose_candidates(item)
             if rid + "~" + p not in banned]
    if not cands:
        return None, plain
    import copy
    rest = copy.deepcopy(item)
    for path, _v in cands:
        set_leaf(rest, path, None)
    rest["__p__"] = [p for p, _v in cands]
    blocks = [prose_block(rid + "~" + p, v) for p, v in cands]
    blocks.append(data_block(rid, json.dumps(rest, ensure_ascii=False,
                                             separators=(",", ":"))))
    return blocks, plain

def round_trip(blocks, item):
    # decode the pair back and compare deep-equal with the item
    rest = None
    prose = {}
    for b in blocks:
        rec = tm.decode_record(b)
        if rec.get("data_body"):
            rest = json.loads(rec["body"])
        else:
            prose[rec["id"].split("~", 1)[1]] = rec["body"]
    if rest is None:
        raise ValueError("no data record in pair")
    for path in rest.get("__p__", []):
        if prose.get(path) is None:
            raise ValueError("prose field lost: " + path)
        set_leaf(rest, path, prose[path])
    rest.pop("__p__", None)
    if rest != item:
        raise ValueError("round trip mismatch")

os.makedirs(outdir, exist_ok=True)
manifest_path = os.path.join(outdir, ".manifest-data.json")
if only and os.path.exists(manifest_path):
    manifest = json.load(open(manifest_path, encoding="utf-8"))
else:
    manifest = {
        "schemaVersion": 1,
        "format": "site-data-tmpk-1",
        "generator": "scripts/build-packed-data.mjs",
        "stamp": td.stamp,
        "note": ("Packed form of the site's large data files in "
                 "docs/assets/data/, which stay canonical. Each packed "
                 "store verifies by its dictionary stamp and refuses "
                 "whole on mismatch; the client then falls back to the "
                 "plain file."),
        "surfaces": {},
        "plainOnly": [],
    }
for surf in SURFACES:
    name = surf["name"]
    if only and name not in only:
        continue
    plain_path = os.path.join(root, "docs", "assets", "data", name + ".json")
    plain_bytes = open(plain_path, "rb").read()
    doc = json.loads(plain_bytes)
    if surf.get("dict"):
        key = surf["dict"]
        items = []
        for k, v in doc[key].items():
            if isinstance(v, dict):
                it = dict(v); it["__key__"] = k
            else:
                it = {"__v__": v, "__key__": k}
            items.append(it)
        skeleton = dict(doc); skeleton[key] = {}
        skeleton["__list__"] = key; skeleton["__dict__"] = True
    elif surf.get("root"):
        items = [doc]
        skeleton = {"__root_record__": True}
    elif surf.get("list"):
        key = surf["list"]
        items = doc[key]
        skeleton = dict(doc); skeleton[key] = []
        skeleton["__list__"] = key
    else:
        items = doc
        skeleton = {"__root_list__": True}
    blocks = [data_block(name + "~root",
                         json.dumps(skeleton, ensure_ascii=False,
                                    separators=(",", ":")))]
    earn = 0
    banned = bans.get(name, set())
    for i, item in enumerate(items):
        rid = name + "-" + str(i)
        pair, plain = split_item(item, rid, banned)
        if pair is not None:
            try:
                round_trip(pair, item)
                cost = sum(B(x) for x in pair) + 2 * len(pair)
                if cost < B(plain):
                    blocks.extend(pair)
                    earn += 1
                    continue
            except Exception:
                pass
        blocks.append(plain)
    store = tinymark_pack.join_store(blocks)
    tmp_path = os.path.join(outdir, "." + name + "-tm.tmp.txt")
    with open(tmp_path, "w", encoding="utf-8") as f:
        f.write(store)
    try:
        packed, info = tinymark_pack.pack_store(td, tmp_path)
    finally:
        os.unlink(tmp_path)
    entry = {"plain": len(plain_bytes), "items": len(items), "earn": earn,
             "plainSha256": sha(plain_bytes)}
    if banned:
        entry["jsDemoted"] = len(banned)
    manifest["plainOnly"] = [p for p in manifest["plainOnly"]
                             if p["name"] != name]
    if len(packed) < len(plain_bytes):
        out_path = os.path.join(outdir, name + ".tmk")
        with open(out_path, "wb") as f:
            f.write(packed)
        entry["packed"] = len(packed)
        entry["packedSha256"] = sha(packed)
        manifest["surfaces"][name] = entry
    else:
        manifest["surfaces"].pop(name, None)
        entry["packed"] = len(packed)
        manifest["plainOnly"].append(
            {"name": name,
             "reason": ("packed store %d B does not beat plain %d B; "
                        "the surface rides plain" %
                        (len(packed), len(plain_bytes))),
             **entry})
    print(name + ": plain " + str(len(plain_bytes)) + " -> packed " +
          str(len(packed)) + " (items " + str(len(items)) +
          ", prose-earned " + str(earn) + ")", flush=True)
with open(os.path.join(outdir, ".manifest-data.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=1)
print("driver done", flush=True)
