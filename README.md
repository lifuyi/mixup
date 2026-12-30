# Chinida (`chinida.com`)

面向全球中文学习者的「**中文学习小游戏 + 易混词详解**」静态网站（英文界面）。Astro + Markdown + 纯浏览器端小游戏，零服务器成本。

## 已包含模块
- **6 个小游戏**（`/games/`，核心词库覆盖 HSK 1–5 共 4,200+ 词，按需异步加载）：
  - `/games/hanzi-match/` 汉字连连看（HSK 1–5）
  - `/games/tone-challenge/` 声调挑战（经典最小对立词 + HSK 1–5 单字听辨）
  - `/games/idiom-fill/` 成语填空（30 条常用成语，每局随机 10 条，附字面义与例句）
  - `/games/idiom-chain/` 成语接龙（5,400+ 成语库，支持四选一/输入、同音模式与中文释义）
  - `/games/hanzi-guess/` 中文猜字（免输入法 Wordle 玩法，入门题库 + HSK 1–5）
  - `/games/hsk-sprint/` HSK 闯关（HSK 1–5 词库与易混词题库混合）
- **全局汉字释义弹窗**：点击任意词表里的部首/笔画标签，即可弹出该汉字的《新华字典》（`word.json`）拼音、部首、笔画和分义项释义。
- **易混词详解**（`/compare/`）：再 vs 又、会 vs 能 vs 可以、了 vs 过，每页配对照表、例句、常见错误和测验。
- **AdSense 预留位**：首页 1 处、每个游戏页下方（学习指南前）1 处、每个对比页 3 处（均远离互动按钮）。未填 `adsenseClient` 前不渲染。

## 常用命令

```bash
bun install          # 安装依赖（首次）
bun run dev          # 本地开发 http://localhost:4321
bun run build        # 生成静态网站到 dist/
bun run preview      # 预览 dist/
```

## 开源数据：chinese-xinhua & complete-hsk-vocabulary（MIT / CC BY-SA 4.0）

数据统一放在 `vendor/`（不提交 Git），由脚本生成站点所需的轻量分片文件到 `public/data/`：

- [chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua)（MIT）：`word.json` 提供部首、笔画与《新华字典》弹窗释义；`idiom.json`（及可选 `ci.json`）校验成语填空并生成成语接龙词库。
- [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary)（MIT，英文释义源自 CC-CEDICT CC BY-SA 4.0）：提供 HSK 1–5（HSK 3.0）完整词库（4,200+ 词）。

```bash
# 首次准备数据（放在 vendor/，不提交 Git）
git clone --depth 1 https://github.com/pwxcoo/chinese-xinhua /tmp/x
mkdir -p vendor/chinese-xinhua && cp /tmp/x/data/{idiom,word,ci}.json vendor/chinese-xinhua/

git clone --depth 1 https://github.com/drkameleon/complete-hsk-vocabulary /tmp/hsk
mkdir -p vendor/complete-hsk-vocabulary && cp -r /tmp/hsk/wordlists/exclusive/new vendor/complete-hsk-vocabulary/

# 每次更新词库/成语后依次运行
bun run data      # 生成 HSK 1–5 词库、汉字释义分片与成语接龙数据
bun run xinhua    # 校验精选成语和声调项（有 ERROR 会退出）
bun run audio     # 预生成静态音频并更新 public/audio/index.json
```

> 不要用开源词典批量生成几万个薄内容网页：容易与网上现有词典重复，会被 Google 和 AdSense 判为低价值内容。

## 新增一组易混词

1. 复制 `src/content/pairs/zai-vs-you.md`，改名为 `拼音-vs-拼音.md`（文件名就是网址，例如 `jiu-vs-cai.md` → `/compare/jiu-vs-cai/`）。
2. 修改 frontmatter：标题、描述（≤170 字符）、词、分类、HSK 等级、对照表、例句（≥4）、常见错误（≥2）、测验（≥4）。
3. 正文写详细讲解（Markdown）。
4. `bun run build`：如果字段缺漏或格式不对，构建会直接报错。
5. 没写完的页面加 `draft: true`，不会生成、不会进 sitemap。

分类页和 HSK 等级页**只有在有内容时才生成**，不会出现空页面。

### 质量自查（每组发布前）
- [ ] 每个例句读出来自然吗？拼音变调正确吗（一 / 不）？
- [ ] 测验每题只有一个正确答案？如果两个都可以，解释里有说明吗？
- [ ] 常见错误是不是学习者真的会犯的？
- [ ] 标题里同时有汉字、拼音和英文关键词（如 `再 vs 又 (zài vs yòu)`）？

## 上线前必须完成

- [ ] 注册域名，修改 `src/site.config.ts` 中的 `url`、`email`、`author`
- [ ] 填写 `src/pages/about.astro` 中黄色 TODO（你的真实背景）
- [ ] 填写 `src/pages/privacy.astro` 中的统计工具 TODO
- [ ] 部署到 Cloudflare Pages（构建命令 `bun run build`，输出目录 `dist`）
- [ ] 在 Google Search Console 验证网站并提交 `sitemap-index.xml`

## AdSense（内容达到约 25–30 组后）

1. 申请通过后，把 `ca-pub-...` 填入 `site.config.ts` 的 `adsenseClient`。
2. 新建 `public/ads.txt`，内容：`google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`
3. 在 AdSense 后台开启 Google 认证的同意管理（CMP），用于欧洲/英国访客。
4. 手动广告位：在 `AdSlot` 组件上填入 slot id（位置已预留在正文与例句之间，远离测验按钮）。
