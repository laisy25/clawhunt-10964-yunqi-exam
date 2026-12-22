"""从原始题面与 JSON 输入计算题目指纹；可传入其他同结构题包根目录核对精确重复。

用法：
    python identify.py                # 输出本包 brief / data / key 三列 SHA-256
    python identify.py ../另一题包    # 若 brief 或输入 JSON 与本包逐字节相同，打印匹配并退出 1
"""
from hashlib import sha256
from pathlib import Path
import json
import sys


def identify(root):
    root = Path(root)
    files = [root / "brief.md", *sorted((root / "input").glob("*.json"))]
    if len(files) != 2:
        raise ValueError("需要题面 brief.md 与一份 JSON 输入（input/*.json）")
    digests = [sha256(p.read_bytes()).hexdigest() for p in files]
    return {
        "brief": digests[0],
        "data": digests[1],
        "key": sha256("".join(digests).encode("ascii")).hexdigest(),
    }


if __name__ == "__main__":
    current = identify(Path(__file__).resolve().parent)
    print(json.dumps(current, indent=2))
    for other in sys.argv[1:]:
        found = identify(Path(other))
        same = [k for k in current if current[k] == found[k]]
        print(other, "匹配 " + ", ".join(same) if same else "原始文件没有相同指纹")
        if same:
            sys.exit(1)
