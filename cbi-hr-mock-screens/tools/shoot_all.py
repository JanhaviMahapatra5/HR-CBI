import pathlib, subprocess, tempfile, uuid, shutil, sys
from concurrent.futures import ThreadPoolExecutor
root = pathlib.Path(__file__).resolve().parent.parent
out = root / "shots" / "final"; out.mkdir(parents=True, exist_ok=True)
url0 = (root / "index.html").as_uri()
def shot(n, opened=False):
    prof = pathlib.Path(tempfile.gettempdir()) / f"edge-{uuid.uuid4().hex}"
    png = out / (f"{n:02d}-open.png" if opened else f"{n:02d}.png")
    for _ in range(3):
        subprocess.run([r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", "--headless=new", "--disable-gpu",
            "--hide-scrollbars", "--window-size=1700,860", f"--user-data-dir={prof}", "--virtual-time-budget=1500",
            f"--screenshot={png}", url0 + ("?rail=open" if opened else "") + f"#{n}"], capture_output=True, timeout=90)
        if png.exists(): break
    shutil.rmtree(prof, ignore_errors=True)
    return png.exists()
pages = [int(a) for a in sys.argv[1:]] or range(1, 49)
with ThreadPoolExecutor(1) as ex: res = list(ex.map(shot, pages))
print("missing:", [p for p, ok in zip(pages, res) if not ok])
