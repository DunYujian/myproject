# 维护脚本

[返回仓库首页](../README.md)

从仓库根目录运行以下命令。脚本用于维护内容，网站发布与访客浏览不需要 Python 环境。

| 脚本 | 命令 | 依赖与输出 |
| --- | --- | --- |
| `sync_site.py` | `python scripts/sync_site.py` | 仅 Python 标准库；同步文章归档、博客最近 5 篇、`feed.xml`、`sitemap.xml`、`robots.txt` |
| `update_music.py` | `python scripts/update_music.py` | 仅 Python 标准库；扫描 `music/` 并更新 `music/playlist.json` |
| `create_origin_tutorial_assets.py` | `python scripts/create_origin_tutorial_assets.py` | 需要 Matplotlib；生成 Origin 教程的 CSV、配置示例、提示词、样式示意和 ZIP |

## 同步文章与订阅

新增或修改 `posts/*.html` 后运行 `python scripts/sync_site.py`。文章需提供 h1（或 title）、发布日期 time、description 与 categories 元数据；脚本按日期倒序更新归档和最近文章，保留文章标签，生成 RSS 2.0 与正式页面 Sitemap。RSS 固定使用 `https://dunyujian.cc.cd/feed.xml`。

发布前运行 `python scripts/sync_site.py --check`，只读检查文章列表、RSS、Sitemap、robots.txt 是否过期，以及文章、归档和博客首页的本地 href/src 是否存在；发现差异或死链返回非零退出码并显示差异。外部链接不发起网络请求。Sitemap 包含门户、博客、归档、关于、游戏、项目、日程及工具正式页，排除 404、test 和其他非公开目录。

## 更新歌单

把 MP3 放入 `music/` 后运行歌单脚本，将音频和 `playlist.json` 一起提交。不要把歌曲传到仓库根目录。

## 重建教程附件

如本地未安装 Matplotlib，可在自己的 Python 环境中安装：

```powershell
python -m pip install matplotlib
python scripts/create_origin_tutorial_assets.py
```

输出目录为 `assets/downloads/codex-origin/`。脚本会重建该教程的同名附件，图中使用人为构造的教学数据。

此脚本不会运行 Origin、安装 Origin MCP，也不会改动本机 Codex 配置。生成的 PNG/SVG 是 Matplotlib 样式示意，不是 Origin 截图。
