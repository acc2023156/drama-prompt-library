"""从模块目录组装提示词。

  python packages/web/build.py all [-o 输出.md]
      合并回《外部提示词汇总》单文件（与拆分前逐字一致，可直接发给团队）。

  python packages/web/build.py video [--style 末日废土写实] [--option 成人内容] [-o 输出.txt]
      组装 6.0 视频专用提示词正文（只含代码框里那段，可直接复制给 AI）。
      换项目时在 docs/06-video/styles/ 新建一个风格文件，用 --style 指定。
      可选条款放在 docs/06-video/core/options/，默认关闭，用 --option 逐个打开。

  python packages/web/build.py patches
      列出能补进 6.0 各部分的条目。

  python packages/web/build.py data [-o 数据.json]
      只输出网页内嵌的内容数据（JSON），供 packages/web-react 构建时注入。
"""
import argparse
import json
import os
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent          # packages/web
ROOT = HERE.parent.parent                       # 仓库根目录
DOCS = ROOT / "docs"                            # 提示词内容资料（01-outline … 07-compliance、archive）
CORE = DOCS / "06-video" / "core"
STYLES = DOCS / "06-video" / "styles"


def read(p):
    return Path(p).read_text(encoding="utf-8")


def split_front(text):
    if text.startswith("---\n"):
        end = text.index("\n---\n", 4)
        fm = {}
        for ln in text[4:end].split("\n"):
            k, v = ln.split(": ", 1)
            fm[k] = json.loads(v)
        return fm, text[end + 5:]
    return {}, text


OPTIONS = CORE / "options"
OPT_RE = re.compile(r"^\{\{OPT:([^}]+)\}\}\n?", re.M)


def all_options():
    return sorted(p.stem for p in OPTIONS.glob("*.md"))


def core_prompt(style, options=()):
    """options：要打开的可选条款（docs/06-video/core/options/ 下的文件名）。没打开的整行去掉。"""
    style_path = STYLES / f"{style}.md"
    if not style_path.exists():
        names = ", ".join(p.stem for p in STYLES.glob("*.md") if not re.match(r"\d", p.stem))
        sys.exit(f"找不到风格文件 {style_path.name}，可选：{names}")
    unknown = set(options) - set(all_options())
    if unknown:
        sys.exit(f"找不到可选条款 {'、'.join(unknown)}，可选：{'、'.join(all_options())}")
    order = json.loads(read(CORE / "parts" / "order.json"))
    text = "\n".join(read(CORE / "parts" / n) for n in order)

    def sub(m):
        name = m.group(1)
        if name in options:
            return read(OPTIONS / f"{name}.md") + ("\n" if m.group(0).endswith("\n") else "")
        return ""

    return OPT_RE.sub(sub, text).replace("{{STYLE}}", read(style_path))


def build_all(style):
    manifest = json.loads(read(ROOT / "_meta" / "manifest.json"))
    out = [read(ROOT / "CHANGELOG.md"), read(ROOT / "_meta" / "usage.md")]

    toc = ["## 目录", ""]
    for item in manifest:
        if item["kind"] == "chapter":
            if len(toc) > 2:
                toc.append("")
            toc.append(item["toc_title"])
        elif item["kind"] == "entry":
            if "toc" in item:
                line = item["toc"]
            else:
                _, body = split_front(read(ROOT / item["path"]))
                line = body.split("\n", 1)[0][3:].split(" ", 1)[1]
            toc.append(f"- {item['id']} {line}")
    toc += [""] + read(ROOT / "_meta" / "toc-appendix.md").split("\n")
    out.append("\n".join(toc))

    for item in manifest:
        if item["kind"] == "chapter" or item["kind"] == "appendix":
            out.append(read(ROOT / item["path"]))
        else:
            _, body = split_front(read(ROOT / item["path"]))
            if item["id"] == "6.0":
                # 汇总文档保留全部条款，与原文一致
                body = body.replace("{{CORE_PROMPT}}", core_prompt(style, all_options()))
            out.append(body)
    return "\n".join(out)


def list_patches():
    rows = {}
    for p in sorted(DOCS.glob("**/*.md")):
        fm, _ = split_front(read(p))
        for sec in fm.get("patches", []):
            rows.setdefault(sec, []).append(f"{fm['id']} {fm['title']}  ({p.relative_to(ROOT).as_posix()})")
    for sec in "一二三四五六七":
        if sec in rows:
            print(f"【{sec}】")
            for r in sorted(rows[sec], key=lambda s: [int(x) for x in s.split()[0].split(".")]):
                print("  " + r)


FOLDERS = [
    ("01-outline", "一、立项与大纲"),
    ("02-adaptation", "二、小说转剧本"),
    ("03-revision/dialogue", "三、精修 · 对白与台词"),
    ("03-revision/de-ai", "三、精修 · 去 AI 味 / 反套路"),
    ("03-revision/trim", "三、精修 · 删减"),
    ("03-revision/review", "三、精修 · 审核与检查"),
    ("03-revision/shootability", "三、精修 · 可拍性 / OS·VO"),
    ("03-revision/craft", "三、精修 · 其他手法"),
    ("06-video/core", "六、视频 · 主模板（生产在用）"),
    ("06-video/patches", "六、视频 · 写法规则（标明补主模板哪一部分）"),
    ("06-video/styles", "六、视频 · 画风"),
    ("06-video/reference", "六、视频 · 范例与平台"),
    ("07-compliance", "七、合规"),
    ("archive/04-storyboard", "归档 · 四、分镜（10/30 实测后基本不用）"),
    ("archive/05-design", "归档 · 五、角色与场景设定（已由画布素材替代）"),
]


def build_index():
    usage = read(ROOT / "_meta" / "usage.md")
    out = [
        "# 提示词库（模块版）",
        "",
        "由《外部提示词汇总》拆分而来，一条提示词一个文件，文件开头的元数据写明编号、来源许可、实测状态、适用工具、补 6.0 哪一部分。",
        "",
        "## 仓库结构（monorepo）",
        "",
        "| 位置 | 内容 |",
        "|---|---|",
        "| `packages/web` | 天玑网站：`site-template.html` + `build.py`，产出单文件 `packages/web/site/index.html` |",
        "| `packages/worker` | 天玑后端 `tianji-api`（TypeScript + Hono + Prisma + PostgreSQL，见 [packages/worker/README.md](packages/worker/README.md)） |",
        "| `docs/01-outline` … `docs/07-compliance`、`docs/archive` | 提示词内容资料（一条一个 md），网站打包时读取 |",
        "| `docs/sources.md` | 提示词来源与许可附录 |",
        "| `_meta`、`data` | 目录顺序与章节元数据（manifest.json）、角色原型（roles.json） |",
        "| `.github/workflows` | 发布网站、长剧本任务、热点同步 |",
        "",
        "根目录 `npm run build:web` / `dev:web` / `build:worker` / `dev:worker` / `start:worker` / `test:worker` / `typecheck:worker` / `migrate:worker`。",
        "",
        "## 常用命令",
        "",
        "```bash",
        "python packages/web/build.py video --style 末日废土写实 -o 视频提示词.txt   # 组装 6.0 视频专用提示词",
        "python packages/web/build.py video --option 成人内容 -o 视频提示词.txt     # 成人线项目：打开 6.0【一】第 7 条",
        "python packages/web/build.py patches                                    # 查看能补进 6.0 各部分的条目",
        "python packages/web/build.py all -o 外部提示词汇总.md                       # 合并回单文件发给团队",
        "python packages/web/build.py index                                        # 增删条目后重新生成本目录",
        "python packages/web/build.py site                                         # 生成网页版 packages/web/site/index.html（双击打开）",
        "```",
        "",
        "- 新增一条：在对应目录新建 `编号-名称.md`（照抄任一文件的元数据格式），在 `_meta/manifest.json` 里按位置加一行，再在 `CHANGELOG.md` 记一笔。",
        "- 换项目画风：在 `docs/06-video/styles/` 新建风格文件，组装时用 `--style` 指定，不用改 6.0 原文。",
        "- 改 6.0 主模板：直接改 `docs/06-video/core/parts/` 里对应那一部分。",
        "- 可选条款：`docs/06-video/core/options/` 里每个文件是一条按项目开关的条款，在 parts 里用 `{{OPT:名称}}` 占位。组装视频提示词时默认关闭，用 `--option 名称` 打开；合并回汇总文档时全部保留。目前有：成人内容（6.0【一】第 7 条，全年龄线项目不要打开）、背景音乐（6.0【六】第 7 条，需要配乐的项目再打开）。",
        "- 其他资料：更新记录见 [CHANGELOG.md](CHANGELOG.md)，来源与许可见 [docs/sources.md](docs/sources.md)。",
        "",
        usage.replace("## 使用说明", "## 使用说明（原文）").rstrip(),
        "",
        "## 目录",
    ]
    for folder, label in FOLDERS:
        files = sorted((DOCS / folder).glob("*.md"),
                       key=lambda p: [int(x) for x in p.name.split("-")[0].split(".") if x.isdigit()])
        if not files:
            continue
        out += ["", f"### {label}", "", "| 编号 | 名称 | 来源 | 状态 |", "|---|---|---|---|"]
        for p in files:
            fm, _ = split_front(read(p))
            if not fm:
                continue
            extra = [fm.get("status", "")]
            if fm.get("patches"):
                extra.append("补 6.0【" + "】【".join(fm["patches"]) + "】")
            if fm.get("tool"):
                extra.append("适用 " + fm["tool"])
            link = p.relative_to(ROOT).as_posix()
            status = "；".join(x for x in extra if x)
            out.append(f"| {fm['id']} | [{fm['title']}](<{link}>) | {fm['license']} | {status} |")
        if folder == "06-video/core":
            out.append("| | [6.0 各部分 parts/](<docs/06-video/core/parts>) | | 【一】…【七】分文件，【三】风格取自 styles/ |")
    return "\n".join(out) + "\n"


def site_data():
    """网页内嵌的内容数据（site 与 data 子命令共用）。"""
    entries = []
    for folder, label in FOLDERS:
        for p in (DOCS / folder).glob("*.md"):
            fm, body = split_front(read(p))
            if not fm:
                continue
            if fm["id"] == "6.0":
                body = body.replace("{{CORE_PROMPT}}", core_prompt("末日废土写实", all_options()))
            entries.append({**fm, "folder": folder, "path": p.relative_to(ROOT).as_posix(),
                            "body": body.split("\n", 1)[1] if body.startswith("## ") else body})
    order = json.loads(read(CORE / "parts" / "order.json"))
    data = {
        "groups": [{"key": f, "label": l} for f, l in FOLDERS],
        "entries": entries,
        "core": {
            "parts": [read(CORE / "parts" / n) for n in order],
            "styles": {p.stem: read(p) for p in STYLES.glob("*.md") if not re.match(r"\d", p.stem)},
            "options": {n: read(OPTIONS / f"{n}.md") for n in all_options()},
        },
        "roles": json.loads(read(ROOT / "data" / "roles.json")),
        "changelog": read(ROOT / "CHANGELOG.md"),
    }
    return data


def build_site():
    """把全部模块打包进 packages/web/site/index.html（单文件，双击即可打开）。"""
    blob = json.dumps(site_data(), ensure_ascii=False).replace("</", "<\\/")
    html = read(HERE / "site-template.html").replace("/*__DATA__*/null", blob)
    # 写作引擎（后台化第 1 阶段）：原样贴回模板原处，产出的网页跟搬出来之前逐字一样
    for ph, fn in (("/*__ENGINE_SHARED__*/\n", "shared.js"), ("/*__ENGINE__*/\n", "writing.js")):
        assert html.count(ph) == 1, ph
        html = html.replace(ph, read(HERE / "engine" / fn), 1)
    # 后端地址从环境变量 TIANJI_API_BASE 取（不写进代码）；留空则网页与后端同源
    api_base = os.environ.get("TIANJI_API_BASE", "").strip().rstrip("/")
    html = html.replace("/*__API_BASE__*/''", json.dumps(api_base).replace("</", "<\\/"))
    out = HERE / "site" / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(html, encoding="utf-8", newline="\n")
    # 上手指南是独立静态页（含截图与教学视频），原样复制到 site/guide/，顶栏「上手指南」链接到这里
    guide_out = out.parent / "guide"
    if guide_out.exists():
        shutil.rmtree(guide_out)
    shutil.copytree(HERE / "guide", guide_out)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["all", "video", "patches", "index", "site", "data"])
    ap.add_argument("--style", default="末日废土写实")
    ap.add_argument("--option", action="append", default=[],
                    help="打开 6.0 的可选条款，可多次使用，如 --option 成人内容（默认全部关闭）")
    ap.add_argument("-o", "--out")
    a = ap.parse_args()
    if a.mode == "patches":
        return list_patches()
    if a.mode == "index":
        (ROOT / "README.md").write_text(build_index(), encoding="utf-8", newline="\n")
        return print("已生成 README.md")
    if a.mode == "site":
        return print(f"已生成 {build_site()}")
    if a.mode == "data":
        text = json.dumps(site_data(), ensure_ascii=False)
        if a.out:
            Path(a.out).write_text(text, encoding="utf-8", newline="\n")
            return print(f"已写入 {a.out}")
        sys.stdout.reconfigure(encoding="utf-8")
        return sys.stdout.write(text)
    text = build_all(a.style) if a.mode == "all" else core_prompt(a.style, a.option)
    if a.out:
        Path(a.out).write_text(text, encoding="utf-8", newline="\n")
        print(f"已写入 {a.out}")
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stdout.write(text)


if __name__ == "__main__":
    main()
