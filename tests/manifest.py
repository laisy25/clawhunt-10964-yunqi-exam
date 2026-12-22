"""生成/校验 evidence/MANIFEST.sha256：包内文件逐项 SHA-256（排除 .git、缓存与 MANIFEST 自身）。

用法（包根）：
    python tests/manifest.py            # 重写 evidence/MANIFEST.sha256
    python tests/manifest.py --check    # 校验现有清单与磁盘一致
"""
from __future__ import annotations

import hashlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "evidence" / "MANIFEST.sha256"
SKIP_DIRS = {".git", "__pycache__", ".pytest_cache", "node_modules", ".venv"}


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def collect():
    rows = []
    for p in sorted(ROOT.rglob("*")):
        if not p.is_file():
            continue
        rel = p.relative_to(ROOT)
        if any(part in SKIP_DIRS for part in rel.parts):
            continue
        if str(rel).replace("\\", "/") == "evidence/MANIFEST.sha256":
            continue
        rows.append((str(rel).replace("\\", "/"), digest(p)))
    return rows


def main():
    rows = collect()
    text = "".join(f"{h}  {f}\n" for f, h in rows)
    if "--check" in sys.argv:
        if not OUT.exists():
            print("[fail] evidence/MANIFEST.sha256 不存在")
            sys.exit(1)
        current = OUT.read_bytes().decode("utf-8")
        if current == text:
            print(f"[ok] MANIFEST.sha256 与磁盘一致（{len(rows)} 个文件）")
        else:
            print("[fail] MANIFEST.sha256 与磁盘不一致，请重新运行 python tests/manifest.py")
            sys.exit(1)
        return
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_bytes(text.encode("utf-8"))
    print(f"[ok] 已写入 evidence/MANIFEST.sha256（{len(rows)} 个文件）")


if __name__ == "__main__":
    main()
