from pathlib import Path
p = Path(__file__).resolve().parent
src = p / "src"
t = (src / "template.html").read_text(encoding="utf-8")
licenses = []
for item in sorted((p / "licenses").glob("*.txt")):
    licenses.append(item.name + "\n" + item.read_text(encoding="utf-8"))
t = t.replace("<!--LICENSES-->", "<!--\n" + "\n".join(licenses).replace("--", "—") + "\n-->")
for mark, tag, filename in [("VENDOR","style","tabler-core.css"),("STYLE","style","style.css"),("MODEL","script","model.js"),("APP","script","app.js")]:
    t = t.replace(f"<!--{mark}-->",f"<{tag}>\n"+(src / filename).read_text(encoding="utf-8")+f"\n</{tag}>")
(p / "index.html").write_text(t,encoding="utf-8")
