"""Build the mock screens.

- src/styles.css + every page's <style> block  ->  assets/styles.css
- src/shell-top.html + src/pages/*.html + src/shell-bottom.html  ->  index.html (links assets/styles.css)
"""
import pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
src = root / "src"
pages = sorted((src / "pages").glob("*.html"), key=lambda p: int(re.match(r"\d+", p.stem).group()))

css = [(src / "styles.css").read_text(encoding="utf-8")]
html = [(src / "shell-top.html").read_text(encoding="utf-8")]
for p in pages:
    body = p.read_text(encoding="utf-8")
    for block in re.findall(r"<style>(.*?)</style>", body, re.S):
        css.append(f"\n/* ===== page {p.stem} ===== */\n{block.strip()}\n")
    body = re.sub(r"\s*<style>.*?</style>", "", body, flags=re.S)
    html.append(f"\n<!-- ===== page {p.stem} ===== -->\n{body}")
html.append((src / "shell-bottom.html").read_text(encoding="utf-8"))

(root / "assets").mkdir(exist_ok=True)
(root / "assets" / "styles.css").write_text("".join(css), encoding="utf-8")
import time; ver = str(int(time.time()))
(root / "index.html").write_text("".join(html).replace("assets/styles.css\"", "assets/styles.css?v=" + ver + "\"").replace("assets/app.js\"", "assets/app.js?v=" + ver + "\""), encoding="utf-8")
(root / "assets" / "app.js").write_text((src / "app.js").read_text(encoding="utf-8"), encoding="utf-8")
print(f"built index.html + assets/styles.css with {len(pages)} pages: {[p.stem for p in pages]}")
