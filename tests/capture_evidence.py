"""重建默认视图的参考截图：evidence/wide.png（1440×960）与 evidence/mobile.png（390×844）。

用法（包根）：python tests/capture_evidence.py
需求：pytest / playwright / Chromium（与 tests/test_exam.py 相同）。离线上下文，不访问网络。
"""
from __future__ import annotations

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "reference"
OUT = ROOT / "evidence"


def main():
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for name, viewport in [("wide", {"width": 1440, "height": 960}), ("mobile", {"width": 390, "height": 844})]:
            ctx = browser.new_context(offline=True, viewport=viewport)
            page = ctx.new_page()
            page.goto((SRC / "index.html").as_uri())
            page.wait_for_selector("#rows .srow")
            page.wait_for_timeout(250)
            # 手机截图前把名单滚回顶部，避免内部滚动区在长截图里出现拼接假象
            page.evaluate("() => { const el = document.getElementById('rows'); if (el) el.scrollTop = 0; window.scrollTo(0, 0); }")
            page.wait_for_timeout(120)
            page.screenshot(path=str(OUT / f"{name}.png"), full_page=True)
            print(f"[ok] evidence/{name}.png  viewport={viewport['width']}x{viewport['height']}")
            ctx.close()
        browser.close()


if __name__ == "__main__":
    main()
