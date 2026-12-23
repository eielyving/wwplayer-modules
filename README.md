# WWPlayer Custom Modules

面向 [WWPlayer](https://github.com/Carrottor/WWPlayer)（契约 7 规范）的自定义扩展模块仓库，支持通过 GitHub Raw URL 直接导入并在客户端一键更新。

## 模块列表

### `wwplayer_cn_hot_ranks.js`（v3.0.0）— 国内实时热榜与追新大屏（双轨融合版）

**纯工程实现，零 LLM / AI 依赖。** 升级至 **档位 1（客户端深度优化）+ 档位 2（`aws` 每日定时核验 Emby 现货与无字剧照）** 双轨架构：

- 若在顶部大屏模块填入 `curatedJsonUrl`，优先拉取云端每日预策展的静态 JSON（3 秒超时，50ms 秒开）；
- 若未配置、超时或返回为空，**立即无感回退**到升级后的档位 1 客户端实时引擎。

**WWPlayer URL 导入地址：**
```text
https://raw.githubusercontent.com/eielyving/wwplayer-modules/main/wwplayer_cn_hot_ranks.js
```

#### v3.0.0 档位 1 客户端核心升级
- **受控并发池（`concurrency = 5`）**：替代原先 28 路裸 `Promise.all`，严格保序解析，消除 TMDB 429 限流与首屏抖动。
- **2 小时负缓存机制**：TMDB 正常返回但未命中时写入 2 小时负缓存（`wwp_cn_hot_tmdb_v2`），避免重复无效搜索；瞬时网络异常或 429 抛错**不**写入负缓存，防止误封。
- **地区匹配防错配**：从豆瓣 `card_subtitle` 提取国家/地区词（优先区分中国香港/台湾/澳门与中国大陆），与 TMDB `origin_country` 交叉校验加减分；电影缺失 `origin_country` 时自动退化为 `original_language` 校验。
- **豆瓣评分质量过滤**：解析豆瓣 `rexxar` 的 `rating.value`（与 TMDB 飙升池 `vote_average`），大屏轮播自动剔除已开分 `< 6.0` 的低分剧/烂片，保留未开分新片；仅在优质池不足 5 部时以 `5.0~5.9` 分候选降权兜底（最终条目评分仍保持 TMDB 原生 `vote_average`）。
- **Top 2 置顶 + 每 6 小时确定性轮转**：按北京时间 `00:00 / 06:00 / 12:00 / 18:00` 切换 Seeded Shuffle 种子，锁定当红爆款 Top 2，其余候选动态轮转防审美疲劳。

#### 内置 10 个榜单栏目
1. **⚡ 每日全球飙升大屏（日更推荐）**：新增可选 `curatedJsonUrl` 参数；回退时融合 TMDB 今日全球飙升、豆瓣实时热播剧集、已出源流媒体电影与本季热门动漫。
2. **🔥 首页大屏轮播（国内爆火精选）**：新增可选 `curatedJsonUrl` 参数；回退时交错抽取国内豆瓣近期最火的剧集、已出源流媒体电影与动漫。
3. **🔥 全网实时爆火总榜（影+剧）**：豆瓣全网实时热门书影音飙升总榜。
4. **📺 实时爆火剧集榜**：全网各大平台当前热度飙升最快的剧集总榜。
5. **🎬 实时爆火电影榜**：当前全网热度最高的实时热门电影榜。
6. **🇨🇳 本周热门国剧**：近期热门国产剧（支持切换：近期热度榜 / 最新上线 / 高分好评）。
7. **🇺🇸 本周热门美剧**：近期热门欧美剧集（支持切换：近期热度榜 / 最新上线 / 高分好评）。
8. **🌸 本周热门动漫**：近期热门国漫与日番（支持切换：近期热度榜 / 最新上线新番 / 高分口碑番剧）。
9. **🍿 热门流媒体电影（已出片源）**：优先提供已出流媒体片源的热门电影（支持切换：热门流媒体新片 / 一周口碑电影榜 / 最新上线电影 / 院线正在热映）。
10. **🌍 国际流媒体热门新片/新剧**：直连 TMDB Discover 实时拉取 Netflix、Apple TV+、Disney+、HBO / Max、Prime Video 近期最火或最新上线的剧集与电影。

---

## 档位 2：`curator/` 云端每日 Emby 现货与无字剧照策展（零常驻）

纯 Python 3 标准库脚本（**零第三方 `pip` 依赖、零常驻内存**），供部署到 `ssh aws` 经 `cron` 每日北京时间 `06:00` 执行一次并退出：

- [curator/curate_emby_hero.py](curator/curate_emby_hero.py)：拉取豆瓣实时热榜 + TMDB 每日飙升/流媒体新片 → 支持主/备双服批量按 `AnyProviderIdEquals=tmdb.<id>` 联合核验 Emby 现货并过滤 `Played=true` 已看完影片 → 按 4K / 杜比视界 / HDR / 杜比音效（含剧集首集探测）取最高规格加权排序 → 调 TMDB `/images?include_image_language=null,zh,en` 优先挑选 `iso_639_1 == null` 的纯无字 16:9 高清剧照 → 原子写入标准 WWPlayer 契约 7 兼容静态 JSON（空结果保护不覆盖旧有效文件）。
- [curator/run_and_publish.sh](curator/run_and_publish.sh)：`cron` 调度入口；执行策展成功后通过仓库专用 Deploy Key 将仅含公开 TMDB 元数据的 `hero_curated.json` 推送至 `curated-data` 分支（质检报告 `hero_curated_report.json` 仅留 VPS 本机）。
- [curator/emby-curator.env.example](curator/emby-curator.env.example)：配置模板（部署后位于 `/etc/emby-curator.env`，权限 `chmod 600`，**严禁入仓**）。
- [curator/deploy_aws_curator.sh](curator/deploy_aws_curator.sh)：一键部署脚本（优先注册原生 `systemd timer` 每日 `06:00 Asia/Shanghai` 一次执行退出，无 `systemd` 时自动回退 `/etc/cron.d` 与 `logrotate`）。

### 部署与试运行流程（在 `aws` 上执行）
```bash
sudo bash curator/deploy_aws_curator.sh
sudo vi /etc/emby-curator.env          # 填入只读 Emby API Key / UserId 与 TMDB Key
sudo /usr/bin/python3 /opt/emby-curator/curate_emby_hero.py --env-file /etc/emby-curator.env --dry-run
```

### 静态 JSON 轻量托管建议（任选其一）
1. **GitHub 独立数据分支（推荐，零暴露 VPS IP）**：将每日生成的 `hero_curated.json` 推送至本仓库 `curated-data` 分支，`curatedJsonUrl` 填写：
   ```text
   https://raw.githubusercontent.com/eielyving/wwplayer-modules/curated-data/hero_curated.json
   ```
2. **自有静态反代 / 对象存储**：将 `OUTPUT_JSON_PATH` 指向现有 Nginx / Caddy 静态目录或上传至 Cloudflare R2 / Pages，在 `curatedJsonUrl` 填入对应 HTTPS 地址。

## 推荐「双首页一键切换」搭配
- **首页 1「全网热榜 & 流媒体」**：顶部轮播选 `⚡ 每日全球飙升大屏（日更推荐）`（可选填入 `curatedJsonUrl`），下方排列全网爆火总榜、国际流媒体热门新片/新剧、本周国剧/美剧/动漫、热门流媒体电影。
- **首页 2「服务器现货」**：使用 WWPlayer 原生多首页功能，顶部轮播直接绑定主力 Emby 服务器的「最近更新」，下方排布主力电影/剧集/动漫服务器「最近更新」，实现每日入库片源即点即播。
