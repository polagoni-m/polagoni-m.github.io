"""Add a newly public repo: copy staged clips into media/<repo>/ and insert its entry before the course projects.
Usage: add_repo.py <entry.json>"""
import json, shutil, sys, pathlib
SITE = pathlib.Path(__file__).resolve().parent.parent  # the site this copy of the script lives in
entry = json.load(open(sys.argv[1], encoding="utf-8"))
repo = entry["repo"]
src, dst = SITE / "media" / "_staged" / repo, SITE / "media" / repo
if src.is_dir():
    dst.mkdir(exist_ok=True)
    for f in src.iterdir():
        if f.is_file():
            shutil.copy2(f, dst / f.name)
    print("copied", len(list(dst.iterdir())), "files to", dst)
path = SITE / "_src" / "projects.json"
d = json.load(open(path, encoding="utf-8"))
ps = d["projects"]
ps[:] = [p for p in ps if p["repo"] != repo]
i = next(i for i, p in enumerate(ps) if not p["kind"].startswith("Independent"))
ps.insert(i, entry)
json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("inserted", repo, "at", i)
