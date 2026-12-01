"""鹿影镜头卡：从 Motion Prompt（Shohei Ohtaki，MIT）的 camera / camera2 / photo / artstyle 四套名称表产生 96 张卡片。

用法：
  python -X utf8 packages/web/luying/build_luying.py <上游 meta.json 所在资料夹> [skill 参考档路径]

上游：https://github.com/showheyohtaki/motion-prompt  packs/<pack>/meta.json
输出：
  packages/web/luying/cards.json         卡片资料（网站与 skill 共用）
  packages/web/site-template.html        改写 LUYING:BEGIN … LUYING:END 之间的 const LUYING
  [skill 参考档]                          给 tianji-writing 用的 Markdown 卡片表
"""

import io
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
TEMPLATE = HERE.parent / "site-template.html"
LICENSE = HERE / "LICENSE-motion-prompt.txt"

# 上游分类 → 鹿影的分页与分组
GROUPS = {
    ("camera", "camera-movement"): ("镜头", "运镜"),
    ("camera2", "camera-movement"): ("镜头", "运镜"),
    ("camera", "shooting-style-time"): ("镜头", "拍法与时间"),
    ("camera2", "angles-framing"): ("镜头", "角度与构图"),
    ("camera", "transitions"): ("镜头", "转场与剪辑"),
    ("camera2", "transitions-editing"): ("镜头", "转场与剪辑"),
    ("photo", "lighting"): ("画面", "布光与时段"),
    ("photo", "lens-camera"): ("画面", "镜头效果"),
    ("photo", "tone-finish"): ("画面", "色调"),
    ("artstyle", "painting-printmaking"): ("画面", "画风"),
    ("artstyle", "graphic"): ("画面", "画风"),
    ("artstyle", "digital-3d-materials"): ("画面", "画风"),
}
ORDER = ["运镜", "角度与构图", "拍法与时间", "转场与剪辑", "布光与时段", "镜头效果", "色调", "画风"]


def cards(src):
    out = []
    for pack in ("camera", "camera2", "photo", "artstyle"):
        meta = json.loads((src / f"{pack}.json").read_text(encoding="utf-8"))
        for e in meta["elements"]:
            tab, group = GROUPS[(pack, e["category"])]
            out.append({"id": f"{pack}-{e['slug']}", "t": tab, "g": group,
                        "n": e["name"]["zh-Hans"], "m": e["meaning"]["zh-Hans"], "a": e["ask"]["zh-Hans"]})
    out.sort(key=lambda c: ORDER.index(c["g"]))
    assert len(out) == 96, len(out)
    return out


def main():
    src = Path(sys.argv[1])
    data = cards(src)
    (HERE / "cards.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    if (src / "LICENSE").is_file():
        LICENSE.write_text((src / "LICENSE").read_text(encoding="utf-8"), encoding="utf-8")
    notice = LICENSE.read_text(encoding="utf-8").strip().replace("*/", "* /")

    s = io.open(TEMPLATE, encoding="utf-8").read()
    a, b = "/* LUYING:BEGIN", "/* LUYING:END */"
    assert s.count(a) == 1 and s.count(b) == 1
    block = (f"{a} 鹿影镜头卡，由 packages/web/luying/build_luying.py 产生，不要手改。\n"
             f"内容改编自 Motion Prompt（https://github.com/showheyohtaki/motion-prompt）：\n{notice}\n*/\n"
             f"const LUYING={json.dumps(data, ensure_ascii=False, separators=(',', ':'))};\n")
    i, j = s.index(a), s.index(b)
    s = s[:i] + block + s[j:]
    io.open(TEMPLATE, "w", encoding="utf-8", newline="\n").write(s)

    if len(sys.argv) > 2:
        lines = ["# 鹿影镜头卡（96 张）", "",
                 "写分镜、视频提示词时用。每张卡：名称／意思／示范说法。画面卡写进统一视觉风格，镜头卡按剧情挑来用。",
                 "内容改编自 Motion Prompt（Copyright (c) 2026 Shohei Ohtaki，MIT License）。", ""]
        for tab in ("画面", "镜头"):
            lines.append(f"## {tab}")
            for g in ORDER:
                rows = [c for c in data if c["t"] == tab and c["g"] == g]
                if not rows:
                    continue
                lines += ["", f"### {g}", "", "| 名称 | 意思 | 示范说法 |", "|---|---|---|"]
                lines += [f"| {c['n']} | {c['m']} | {c['a']} |" for c in rows]
            lines.append("")
        Path(sys.argv[2]).write_text("\n".join(lines), encoding="utf-8")
    print(len(data), "cards")


if __name__ == "__main__":
    main()
