"""Screenshot ONE page on its own:  python tools/preview.py <pageFile> [open]
   e.g.  python tools/preview.py 14        -> shots/preview/14.png
         python tools/preview.py 14 open   -> shots/preview/14-open.png (sidebar opened)
Safe to run while others build: it only writes shots/preview/<page>*.{html,png}."""
import pathlib, re, subprocess, sys, tempfile, uuid, shutil
root = pathlib.Path(__file__).resolve().parent.parent
src = root / "src"
n = sys.argv[1]; opened = len(sys.argv) > 2 and sys.argv[2] == "open"
page = (src / "pages" / f"{n}.html").read_text(encoding="utf-8")
css = (src / "styles.css").read_text(encoding="utf-8") + "".join(re.findall(r"<style>(.*?)</style>", page, re.S))
page = re.sub(r"\s*<style>.*?</style>", "", page, flags=re.S)
top = (src / "shell-top.html").read_text(encoding="utf-8").replace('<link rel="stylesheet" href="assets/styles.css">', f"<style>{css}</style>")
out = root / "shots" / "preview"; out.mkdir(parents=True, exist_ok=True)
name = f"{n}-open" if opened else n
f = out / f"{name}.html"
f.write_text(top + page + (src / "shell-bottom.html").read_text(encoding="utf-8"), encoding="utf-8")
prof = pathlib.Path(tempfile.gettempdir()) / f"edge-{uuid.uuid4().hex}"
url = f.as_uri() + ("?rail=open" if opened else "") + "#1"
png = out / f"{name}.png"
subprocess.run([r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", "--headless=new", "--disable-gpu",
                "--hide-scrollbars", "--window-size=1334,794", f"--user-data-dir={prof}", "--virtual-time-budget=1500",
                f"--screenshot={png}", url], capture_output=True, timeout=90)
shutil.rmtree(prof, ignore_errors=True)
print(png)
