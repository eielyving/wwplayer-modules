// WWPlayer 契约 7 模块：国内实时热榜与追新大屏
// 版本：v3.0.0（档位 1 客户端深度优化 + 档位 2 aws 云端现货与无字剧照双轨融合）
// 数据来源：可选云端 Emby 现货策展 JSON -> 豆瓣实时热榜 & 分类热榜 / TMDB 飙升与流媒体 -> WWPlayer 内置 TMDB 原生元数据

var WidgetMetadata = {
  id: "wwplayer.cn.hot.ranks",
  title: "国内实时热榜与追新大屏",
  description: "v3.0.0 双轨引擎：支持优先秒开云端 Emby 现货+无字高清剧照策展 JSON，未配置/超时/空结果自动无感回退客户端受控并发引擎（负缓存、地区交叉校验、豆瓣评分过滤、Top 2 置顶 + 6 小时动态轮转）。",
  version: "3.0.0",
  author: "Antigravity",
  globalParams: [
    {
      name: "language",
      title: "TMDB 语言",
      type: "enumeration",
      defaultValue: "zh-CN",
      enumOptions: [
        { title: "简体中文", value: "zh-CN" },
        { title: "繁體中文", value: "zh-TW" },
        { title: "English", value: "en-US" }
      ]
    }
  ],
  modules: [
    {
      id: "daily_fresh_hero",
      title: "⚡ 每日全球飙升大屏（日更推荐）",
      description: "支持云端 Emby 现货 JSON 秒开（3s 超时自动兜底）；回退时融合 TMDB 今日全球飙升、豆瓣实时热播剧集、已出源流媒体电影与本季热门动漫，剔除老片/纪录片/未上映/低分烂片，Top 2 置顶 + 每 6 小时动态轮转。",
      type: "media_list",
      functionName: "loadDailyFreshHero",
      cacheDuration: 600,
      params: [
        {
          name: "curatedJsonUrl",
          title: "云端现货策展 JSON 地址（可选）",
          description: "填入 aws 每日 06:00 定时生成的 hero_curated.json URL 后优先拉取现货无字剧照（3 秒超时），留空或异常立即回退本地实时引擎。",
          type: "input",
          defaultValue: ""
        },
        {
          name: "includeVariety",
          title: "是否包含综艺真人秀",
          type: "enumeration",
          defaultValue: "no",
          enumOptions: [
            { title: "仅电影 / 电视剧 / 动漫（推荐）", value: "no" },
            { title: "包含热门综艺", value: "yes" }
          ]
        }
      ]
    },
    {
      id: "hero_banner",
      title: "🔥 首页大屏轮播（国内爆火精选）",
      description: "支持云端 Emby 现货 JSON 秒开（3s 超时自动兜底）；回退时交错抽取豆瓣近期最火剧集、已出源流媒体电影与动漫，过滤低分与无横版背景图，Top 2 置顶 + 每 6 小时动态轮转。",
      type: "media_list",
      functionName: "loadHeroBanner",
      cacheDuration: 900,
      params: [
        {
          name: "curatedJsonUrl",
          title: "云端现货策展 JSON 地址（可选）",
          description: "填入 aws 每日 06:00 定时生成的 hero_curated.json URL 后优先拉取现货无字剧照（3 秒超时），留空或异常立即回退本地实时引擎。",
          type: "input",
          defaultValue: ""
        },
        {
          name: "includeVariety",
          title: "是否包含综艺真人秀",
          type: "enumeration",
          defaultValue: "no",
          enumOptions: [
            { title: "仅电影 / 电视剧 / 动漫（推荐）", value: "no" },
            { title: "包含热门综艺", value: "yes" }
          ]
        }
      ]
    },
    {
      id: "realtime_all",
      title: "🔥 全网实时爆火总榜（影+剧）",
      description: "豆瓣实时热门书影音飙升总榜，实时反映当前全网讨论度最高的剧集与电影。",
      type: "media_list",
      functionName: "loadRealtimeAll",
      cacheDuration: 900,
      params: [
        { name: "page", type: "page", startPage: 1 }
      ]
    },
    {
      id: "realtime_tv",
      title: "📺 实时爆火剧集榜",
      description: "全网各大平台当前正在热播、热度飙升最快的剧集总榜。",
      type: "media_list",
      functionName: "loadRealtimeTv",
      cacheDuration: 900,
      params: [
        { name: "page", type: "page", startPage: 1 }
      ]
    },
    {
      id: "realtime_movie",
      title: "🎬 实时爆火电影榜",
      description: "当前全网热度最高的实时热门电影榜。",
      type: "media_list",
      functionName: "loadRealtimeMovie",
      cacheDuration: 900,
      params: [
        { name: "page", type: "page", startPage: 1 }
      ]
    },
    {
      id: "weekly_domestic",
      title: "🇨🇳 本周热门国剧",
      description: "近期国内各大视频平台热播或最新上线的国产剧榜单。",
      type: "media_list",
      functionName: "loadDomesticTv",
      cacheDuration: 1800,
      params: [
        {
          name: "sortBy",
          title: "榜单维度",
          type: "enumeration",
          defaultValue: "hot",
          enumOptions: [
            { title: "近期热度榜", value: "hot" },
            { title: "最新上线", value: "time" },
            { title: "高分好评", value: "rank" }
          ]
        },
        { name: "page", type: "page", startPage: 1 }
      ]
    },
    {
      id: "weekly_american",
      title: "🇺🇸 本周热门美剧",
      description: "近期热播或最新上线的欧美剧集榜单。",
      type: "media_list",
      functionName: "loadAmericanTv",
      cacheDuration: 1800,
      params: [
        {
          name: "sortBy",
          title: "榜单维度",
          type: "enumeration",
          defaultValue: "hot",
          enumOptions: [
            { title: "近期热度榜", value: "hot" },
            { title: "最新上线", value: "time" },
            { title: "高分好评", value: "rank" }
          ]
        },
        { name: "page", type: "page", startPage: 1 }
      ]
    },
    {
      id: "weekly_anime",
      title: "🌸 本周热门动漫",
      description: "近期热播番剧、国漫与日漫实时榜单。",
      type: "media_list",
      functionName: "loadAnime",
      cacheDuration: 1800,
      params: [
        {
          name: "sortBy",
          title: "榜单维度",
          type: "enumeration",
          defaultValue: "hot",
          enumOptions: [
            { title: "近期热度榜（国漫+日番）", value: "hot" },
            { title: "最新上线新番", value: "time" },
            { title: "高分口碑番剧", value: "rank" }
          ]
        },
        { name: "page", type: "page", startPage: 1 }
      ]
    },
    {
      id: "hot_streaming_movie",
      title: "🍿 热门流媒体电影（已出片源）",
      description: "近期已上线流媒体/网络片源的热门电影，在 Emby 服务器中命中率极高。",
      type: "media_list",
      functionName: "loadStreamingMovies",
      cacheDuration: 1800,
      params: [
        {
          name: "listType",
          title: "电影榜类型",
          type: "enumeration",
          defaultValue: "gaia",
          enumOptions: [
            { title: "热门流媒体新片（Emby高命中）", value: "gaia" },
            { title: "一周口碑电影榜", value: "weekly" },
            { title: "最新上线电影", value: "latest" },
            { title: "院线正在热映", value: "showing" }
          ]
        },
        { name: "page", type: "page", startPage: 1 }
      ]
    },
    {
      id: "streaming_originals",
      title: "🌍 国际流媒体热门新片/新剧",
      description: "直连 TMDB 实时拉取 Netflix、Apple TV+、Disney+、HBO/Max、Prime Video 近期热播或最新上线的流媒体大片与剧集。",
      type: "media_list",
      functionName: "loadStreamingOriginals",
      cacheDuration: 900,
      params: [
        {
          name: "platform",
          title: "流媒体平台",
          type: "enumeration",
          defaultValue: "all",
          enumOptions: [
            { title: "五大平台聚合（Netflix/Apple/Disney/HBO/Prime）", value: "all" },
            { title: "Netflix", value: "netflix" },
            { title: "Apple TV+", value: "apple" },
            { title: "Disney+", value: "disney" },
            { title: "HBO / Max", value: "hbo" },
            { title: "Prime Video", value: "prime" }
          ]
        },
        {
          name: "mediaKind",
          title: "内容类型",
          type: "enumeration",
          defaultValue: "tv",
          enumOptions: [
            { title: "流媒体剧集", value: "tv" },
            { title: "流媒体电影", value: "movie" }
          ]
        },
        {
          name: "sortBy",
          title: "排序方式",
          type: "enumeration",
          defaultValue: "hot",
          enumOptions: [
            { title: "近期最火", value: "hot" },
            { title: "最新上线", value: "latest" }
          ]
        },
        { name: "page", type: "page", startPage: 1 }
      ]
    }
  ]
};

var MOBILE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
var CACHE_NS = "wwp_cn_hot_tmdb_v2";
var CACHE_TTL_MS = 12 * 3600 * 1000;
var NEGATIVE_CACHE_TTL_MS = 2 * 3600 * 1000;
var TMDB_CONCURRENCY = 5;
var CURATED_FETCH_TIMEOUT_MS = 3000;
var HERO_MIN_DOUBAN_RATING = 6.0;
var HERO_MIN_TMDB_RATING = 6.0;
var HERO_MIN_TMDB_VOTES = 20;
var HERO_ROTATE_INTERVAL_MS = 6 * 3600 * 1000;
var HERO_PIN_COUNT = 2;
var PAGE_SIZE = 16;

// 有序地区匹配表：先匹配特区/复合词并抹除已命中子串，避免“中国香港/中国台湾”被误识别为 CN
var DOUBAN_REGION_PATTERNS = [
  { pattern: /中国香港|香港/g, code: "HK" },
  { pattern: /中国台湾|台湾/g, code: "TW" },
  { pattern: /中国澳门|澳门/g, code: "MO" },
  { pattern: /中国大陆|中国内地|内地|大陆|中国/g, code: "CN" },
  { pattern: /美国/g, code: "US" },
  { pattern: /英国/g, code: "GB" },
  { pattern: /日本/g, code: "JP" },
  { pattern: /韩国/g, code: "KR" },
  { pattern: /法国/g, code: "FR" },
  { pattern: /德国/g, code: "DE" },
  { pattern: /西班牙/g, code: "ES" },
  { pattern: /意大利/g, code: "IT" },
  { pattern: /加拿大/g, code: "CA" },
  { pattern: /澳大利亚|澳洲/g, code: "AU" },
  { pattern: /新西兰/g, code: "NZ" },
  { pattern: /爱尔兰/g, code: "IE" },
  { pattern: /俄罗斯|苏联/g, code: "RU" },
  { pattern: /印度尼西亚|印尼/g, code: "ID" },
  { pattern: /印度/g, code: "IN" },
  { pattern: /泰国/g, code: "TH" },
  { pattern: /新加坡/g, code: "SG" },
  { pattern: /马来西亚/g, code: "MY" },
  { pattern: /菲律宾/g, code: "PH" },
  { pattern: /越南/g, code: "VN" },
  { pattern: /瑞典/g, code: "SE" },
  { pattern: /丹麦/g, code: "DK" },
  { pattern: /挪威/g, code: "NO" },
  { pattern: /芬兰/g, code: "FI" },
  { pattern: /比利时/g, code: "BE" },
  { pattern: /荷兰/g, code: "NL" },
  { pattern: /瑞士/g, code: "CH" },
  { pattern: /奥地利/g, code: "AT" },
  { pattern: /波兰/g, code: "PL" },
  { pattern: /墨西哥/g, code: "MX" },
  { pattern: /巴西/g, code: "BR" },
  { pattern: /阿根廷/g, code: "AR" },
  { pattern: /土耳其/g, code: "TR" },
  { pattern: /伊朗/g, code: "IR" },
  { pattern: /以色列/g, code: "IL" }
];

var GREATER_CHINA_CODES = { CN: true, HK: true, TW: true, MO: true };

// 当 TMDB 候选缺失 origin_country（常见于 /search/movie）时的原声语言兜底表
var REGION_TO_LANGS = {
  CN: ["zh", "cn"],
  HK: ["zh", "cn", "yue", "en"],
  TW: ["zh", "cn"],
  MO: ["zh", "cn", "yue", "pt"],
  US: ["en"],
  GB: ["en"],
  CA: ["en", "fr"],
  AU: ["en"],
  NZ: ["en"],
  IE: ["en", "ga"],
  JP: ["ja"],
  KR: ["ko"],
  FR: ["fr"],
  DE: ["de"],
  ES: ["es"],
  MX: ["es"],
  AR: ["es"],
  IT: ["it"],
  RU: ["ru"],
  IN: ["hi", "ta", "te", "ml", "bn", "kn", "en"],
  TH: ["th"],
  SG: ["zh", "en", "ms"],
  MY: ["ms", "zh", "en"],
  PH: ["tl", "en"],
  ID: ["id"],
  VN: ["vi"],
  SE: ["sv"],
  DK: ["da"],
  NO: ["no", "nb"],
  FI: ["fi"],
  BE: ["fr", "nl"],
  NL: ["nl"],
  CH: ["de", "fr", "it"],
  AT: ["de"],
  PL: ["pl"],
  BR: ["pt"],
  TR: ["tr"],
  IR: ["fa"],
  IL: ["he"]
};

var STREAMING_NETWORKS = {
  all: "213|2552|2739|49|3186|1024",
  netflix: "213",
  apple: "2552",
  disney: "2739",
  hbo: "49|3186",
  prime: "1024"
};

var STREAMING_PROVIDERS = {
  all: "8|350|337|1899|119",
  netflix: "8",
  apple: "350",
  disney: "337",
  hbo: "1899",
  prime: "119"
};

function normalizeTitle(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[\s·・:：,，.。!！?？'’"“”()（）\[\]【】\-_/]+/g, "")
    .trim();
}

function stripSeasonSuffix(rawTitle) {
  var title = String(rawTitle || "").trim();
  if (!title) return "";
  var cleaned = title
    .replace(/\s*第[一二三四五六七八九十百零\d]+[季部篇章期]\s*$/i, "")
    .replace(/\s*season\s*\d+\s*$/i, "")
    .replace(/\s*s\d{1,2}\s*$/i, "")
    .replace(/\s*part\s*\d+\s*$/i, "")
    .trim();
  return cleaned || title;
}

function extractYear(item) {
  if (item && item.year && /^\d{4}$/.test(String(item.year).trim())) {
    return Number(String(item.year).trim());
  }
  var sub = String((item && (item.card_subtitle || item.info)) || "");
  var match = sub.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? Number(match[1]) : 0;
}

function extractRegionsFromSubtitle(subtitle) {
  var text = String(subtitle || "").trim();
  if (!text) return [];
  // 豆瓣 card_subtitle 结构通常为：年份 / 国家地区 / 类型 / 导演 / 主演
  var parts = text.split("/");
  var regionSegment = text;
  if (parts.length >= 2) {
    var first = parts[0].trim();
    var second = parts[1].trim();
    regionSegment = /\b(19\d{2}|20\d{2})\b/.test(first) ? second : (first + " " + second);
  }

  var working = regionSegment;
  var found = [];
  var seen = {};
  for (var i = 0; i < DOUBAN_REGION_PATTERNS.length; i++) {
    var rule = DOUBAN_REGION_PATTERNS[i];
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(working)) {
      if (!seen[rule.code]) {
        seen[rule.code] = true;
        found.push(rule.code);
      }
      rule.pattern.lastIndex = 0;
      working = working.replace(rule.pattern, " ");
    }
  }
  return found;
}

function extractTargetRegions(item) {
  if (!item) return [];
  var fromSub = extractRegionsFromSubtitle(item.card_subtitle || item.info || "");
  if (fromSub.length > 0) return fromSub;
  if (Array.isArray(item.regionHint) && item.regionHint.length > 0) {
    var normalized = [];
    var seen = {};
    for (var i = 0; i < item.regionHint.length; i++) {
      var code = String(item.regionHint[i] || "").toUpperCase().trim();
      if (code && !seen[code]) {
        seen[code] = true;
        normalized.push(code);
      }
    }
    return normalized;
  }
  return [];
}

function extractDoubanRating(item) {
  if (!item) return 0;
  var val = NaN;
  if (item.rating && typeof item.rating === "object" && item.rating.value !== undefined && item.rating.value !== null) {
    val = Number(item.rating.value);
  } else if (typeof item.rating === "number" || typeof item.rating === "string") {
    val = Number(item.rating);
  } else if (item.rate !== undefined && item.rate !== null) {
    val = Number(item.rate);
  }
  if (isNaN(val) || val <= 0) return 0;
  return val;
}

function isLowQualityDoubanItem(item, minRating) {
  var threshold = Number(minRating || HERO_MIN_DOUBAN_RATING);
  var rating = extractDoubanRating(item);
  return rating > 0 && rating < threshold;
}

function isPureVarietyShow(item) {
  var sub = String((item && (item.card_subtitle || item.info)) || "");
  return /真人秀|脱口秀/.test(sub) && !/剧情|动画|动作|科幻|悬疑|古装|爱情|犯罪/.test(sub);
}

function isDocumentary(item) {
  var sub = String((item && (item.card_subtitle || item.info)) || "");
  return /纪录片/.test(sub);
}

function todayIsoDate() {
  var d = new Date();
  var yyyy = String(d.getFullYear());
  var mm = String(d.getMonth() + 1).padStart(2, "0");
  var dd = String(d.getDate()).padStart(2, "0");
  return yyyy + "-" + mm + "-" + dd;
}

function extractReleaseYear(dateStr) {
  var text = String(dateStr || "").trim();
  return /^\d{4}/.test(text) ? Number(text.slice(0, 4)) : 0;
}

function isTmdbExcludedHeroGenre(candidate, includeVariety) {
  if (includeVariety) return false;
  var genres = Array.isArray(candidate && candidate.genre_ids) ? candidate.genre_ids : [];
  // 99: 纪录片, 10764: 真人秀, 10767: 脱口秀, 10763: 新闻
  return genres.indexOf(99) >= 0 || genres.indexOf(10764) >= 0 || genres.indexOf(10767) >= 0 || genres.indexOf(10763) >= 0;
}

function isLowQualityTmdbHeroCandidate(candidate) {
  if (!candidate) return true;
  var votes = Number(candidate.vote_count || 0);
  var avg = Number(candidate.vote_average || 0);
  return votes >= HERO_MIN_TMDB_VOTES && avg > 0 && avg < HERO_MIN_TMDB_RATING;
}

// 缓存工具：同时支持 12h 正缓存 与 2h 负缓存
function getSharedCacheEntry(key) {
  try {
    if (Widget.sharedCache && typeof Widget.sharedCache.get === "function") {
      var entry = Widget.sharedCache.get(CACHE_NS, key);
      if (entry && entry.expiresAt > Date.now()) {
        if (entry.missed === true) {
          return { hit: true, missed: true, data: null };
        }
        if (entry.data) {
          return { hit: true, missed: false, data: entry.data };
        }
      }
    }
  } catch (_e) {}
  return { hit: false, missed: false, data: null };
}

function setSharedCacheItem(key, data) {
  try {
    if (Widget.sharedCache && typeof Widget.sharedCache.set === "function") {
      Widget.sharedCache.set(CACHE_NS, key, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        missed: false,
        data: data
      });
    }
  } catch (_e) {}
}

function setSharedNegativeCacheItem(key) {
  try {
    if (Widget.sharedCache && typeof Widget.sharedCache.set === "function") {
      Widget.sharedCache.set(CACHE_NS, key, {
        expiresAt: Date.now() + NEGATIVE_CACHE_TTL_MS,
        missed: true,
        data: null
      });
    }
  } catch (_e) {}
}

// 受控并发池：消除 28 路裸 Promise.all 造成的 TMDB 429 限流与首屏抖动，严格保序
async function mapWithConcurrency(items, concurrency, worker) {
  var list = Array.isArray(items) ? items : [];
  var total = list.length;
  if (total === 0) return [];
  var limit = Math.max(1, Math.min(total, Number(concurrency || TMDB_CONCURRENCY)));
  var results = new Array(total);
  var cursor = 0;

  async function runWorker() {
    while (cursor < total) {
      var idx = cursor;
      cursor += 1;
      try {
        results[idx] = await worker(list[idx], idx);
      } catch (_err) {
        results[idx] = null;
      }
    }
  }

  var workers = [];
  for (var w = 0; w < limit; w++) {
    workers.push(runWorker());
  }
  await Promise.all(workers);
  return results;
}

// 6 小时确定性轮转：Top 2 当红爆款置顶 + 其余按 Seeded Shuffle 洗牌
function hashStringSeed(str) {
  var h = 2166136261;
  var text = String(str || "");
  for (var i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = typeof Math.imul === "function" ? Math.imul(h, 16777619) : ((h * 16777619) >>> 0);
  }
  return h >>> 0;
}

function createSeededRandom(seed) {
  var state = seed >>> 0;
  return function() {
    state = (state + 0x6D2B79F5) >>> 0;
    var t = typeof Math.imul === "function"
      ? Math.imul(state ^ (state >>> 15), 1 | state)
      : (((state ^ (state >>> 15)) * (1 | state)) >>> 0);
    var m = typeof Math.imul === "function"
      ? Math.imul(t ^ (t >>> 7), 61 | t)
      : (((t ^ (t >>> 7)) * (61 | t)) >>> 0);
    t = (t + m) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getSixHourBucket(nowMs) {
  var ts = (typeof nowMs === "number" && !isNaN(nowMs)) ? nowMs : Date.now();
  // 按北京时间 (UTC+8) 00:00 / 06:00 / 12:00 / 18:00 整点切换，契合 aws 06:00 每日策展节奏
  return Math.floor((ts + 8 * 3600 * 1000) / HERO_ROTATE_INTERVAL_MS);
}

function rotateHeroEntries(entries, seedTag, pinCount, maxItems, nowMs) {
  var list = Array.isArray(entries) ? entries.slice() : [];
  var pins = Math.max(0, Number(pinCount === undefined ? HERO_PIN_COUNT : pinCount));
  var limit = Number(maxItems || 0);
  if (list.length <= pins + 1) {
    return limit > 0 ? list.slice(0, limit) : list;
  }
  var pinned = list.slice(0, pins);
  var rest = list.slice(pins);
  var bucket = getSixHourBucket(nowMs);
  var rng = createSeededRandom(hashStringSeed(String(seedTag || "hero") + ":" + bucket));
  for (var i = rest.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var tmp = rest[i];
    rest[i] = rest[j];
    rest[j] = tmp;
  }
  var rotated = pinned.concat(rest);
  return limit > 0 ? rotated.slice(0, limit) : rotated;
}

function normalizeCuratedEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  var id = String(raw.tmdbId || raw.id || "").trim();
  var title = String(raw.title || "").trim();
  if (!id || !title) return null;
  var mediaType = String(raw.mediaType || "").toLowerCase() === "movie" ? "movie" : "tv";
  return {
    id: id,
    tmdbId: id,
    type: "tmdb",
    mediaType: mediaType,
    title: title,
    posterPath: String(raw.posterPath || ""),
    backdropPath: String(raw.backdropPath || ""),
    releaseDate: String(raw.releaseDate || ""),
    description: String(raw.description || ""),
    rating: Number(raw.rating || 0)
  };
}

function fetchWithTimeout(promise, timeoutMs) {
  if (typeof setTimeout !== "function" || typeof clearTimeout !== "function") {
    return promise;
  }
  var timer = null;
  var timeoutPromise = new Promise(function(_resolve, reject) {
    timer = setTimeout(function() {
      reject(new Error("curated_timeout"));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).then(
    function(value) {
      clearTimeout(timer);
      return value;
    },
    function(err) {
      clearTimeout(timer);
      throw err;
    }
  );
}

// 档位 2 双轨入口：优先读取云端 Emby 现货策展 JSON，3 秒超时或异常/空结果返回 null 交由档位 1 无感回退
async function fetchCuratedHeroList(curatedJsonUrl, seedTag, maxItems) {
  var url = String(curatedJsonUrl || "").trim();
  if (!/^https?:\/\/\S+/i.test(url)) return null;

  var response = null;
  try {
    response = await fetchWithTimeout(
      Widget.http.get(url, {
        headers: { "Accept": "application/json" },
        timeout: CURATED_FETCH_TIMEOUT_MS
      }),
      CURATED_FETCH_TIMEOUT_MS
    );
  } catch (_err) {
    return null;
  }

  if (!response || !response.ok) return null;
  var payload = null;
  try {
    payload = typeof response.data === "string" ? JSON.parse(response.data) : response.data;
  } catch (_parseErr) {
    return null;
  }

  var rawItems = Array.isArray(payload)
    ? payload
    : (payload && Array.isArray(payload.items) ? payload.items : []);
  if (!rawItems.length) return null;

  var seen = new Set();
  var normalized = [];
  for (var i = 0; i < rawItems.length; i++) {
    var entry = normalizeCuratedEntry(rawItems[i]);
    if (!entry) continue;
    var uKey = entry.mediaType + ":" + entry.id;
    if (seen.has(uKey)) continue;
    seen.add(uKey);
    normalized.push(entry);
  }
  if (!normalized.length) return null;

  return rotateHeroEntries(normalized, seedTag + ":curated", HERO_PIN_COUNT, maxItems);
}

async function fetchDoubanRexxar(collectionId, page, count) {
  var size = Number(count || PAGE_SIZE);
  var pageNum = Math.max(1, Number(page || 1));
  var start = (pageNum - 1) * size;
  var url = "https://m.douban.com/rexxar/api/v2/subject_collection/" + encodeURIComponent(collectionId) + "/items";
  var response = await Widget.http.get(url, {
    params: { start: start, count: size },
    headers: {
      "Accept": "application/json",
      "Referer": "https://m.douban.com/",
      "User-Agent": MOBILE_UA
    },
    timeout: 12000
  });
  if (!response.ok) {
    throw new Error("豆瓣榜单接口请求失败 (" + collectionId + ")：HTTP " + response.status);
  }
  var data = typeof response.data === "string" ? JSON.parse(response.data) : response.data;
  var items = (data && Array.isArray(data.subject_collection_items)) ? data.subject_collection_items : [];
  return items.filter(function(item) {
    var t = String((item && item.type) || "").toLowerCase();
    return item && item.title && (t === "movie" || t === "tv" || t === "");
  });
}

async function fetchDoubanTagSubjects(mediaType, tag, sort, page, count, regionHint) {
  var size = Number(count || PAGE_SIZE);
  var pageNum = Math.max(1, Number(page || 1));
  var start = (pageNum - 1) * size;
  var url = "https://movie.douban.com/j/search_subjects";
  var response = await Widget.http.get(url, {
    params: {
      type: mediaType === "movie" ? "movie" : "tv",
      tag: tag,
      sort: sort || "recommend",
      page_limit: size,
      page_start: start
    },
    headers: {
      "Accept": "application/json",
      "Referer": "https://movie.douban.com/",
      "User-Agent": MOBILE_UA
    },
    timeout: 12000
  });
  if (!response.ok) {
    throw new Error("豆瓣分类接口请求失败 (" + tag + ")：HTTP " + response.status);
  }
  var data = typeof response.data === "string" ? JSON.parse(response.data) : response.data;
  var subjects = (data && Array.isArray(data.subjects)) ? data.subjects : [];
  return subjects.map(function(sub) {
    return {
      id: String(sub.id || ""),
      title: String(sub.title || ""),
      type: mediaType === "movie" ? "movie" : "tv",
      year: "",
      card_subtitle: "",
      rate: sub.rate || "",
      regionHint: Array.isArray(regionHint) ? regionHint : []
    };
  }).filter(function(item) {
    return Boolean(item.title);
  });
}

function scoreRegionMatch(candidate, targetRegions) {
  if (!Array.isArray(targetRegions) || !targetRegions.length) return 0;

  var originCountries = Array.isArray(candidate && candidate.origin_country)
    ? candidate.origin_country.map(function(c) { return String(c || "").toUpperCase().trim(); }).filter(Boolean)
    : [];

  if (originCountries.length > 0) {
    var hasExact = false;
    var targetHasChinese = false;
    var originHasChinese = false;
    for (var i = 0; i < targetRegions.length; i++) {
      var tr = targetRegions[i];
      if (GREATER_CHINA_CODES[tr]) targetHasChinese = true;
      if (originCountries.indexOf(tr) >= 0) {
        hasExact = true;
        break;
      }
    }
    if (hasExact) return 25;
    for (var j = 0; j < originCountries.length; j++) {
      if (GREATER_CHINA_CODES[originCountries[j]]) {
        originHasChinese = true;
        break;
      }
    }
    return (targetHasChinese && originHasChinese) ? -5 : -20;
  }

  // /search/movie 经常不返回 origin_country，改用 original_language 做温和交叉校验
  var origLang = String((candidate && candidate.original_language) || "").toLowerCase().trim();
  if (!origLang || origLang === "xx") return 0;
  var allowedLangs = {};
  for (var k = 0; k < targetRegions.length; k++) {
    var mapped = REGION_TO_LANGS[targetRegions[k]];
    if (mapped) {
      for (var m = 0; m < mapped.length; m++) {
        allowedLangs[mapped[m]] = true;
      }
    }
  }
  if (Object.keys(allowedLangs).length === 0) return 0;
  return allowedLangs[origLang] ? 12 : -15;
}

function pickBestTmdbCandidate(results, rawTitle, baseTitle, targetYear, targetRegions) {
  if (!Array.isArray(results) || !results.length) return null;
  var normRaw = normalizeTitle(rawTitle);
  var normBase = normalizeTitle(baseTitle);
  var best = null;
  var bestScore = -9999;

  for (var i = 0; i < results.length; i++) {
    var candidate = results[i];
    if (!candidate || !candidate.id) continue;
    var candTitle = candidate.title || candidate.name || "";
    var candOriginal = candidate.original_title || candidate.original_name || "";
    if (!candTitle && !candOriginal) continue;

    var normCand = normalizeTitle(candTitle);
    var normOrig = normalizeTitle(candOriginal);
    var score = 0;

    if (normCand && (normCand === normBase || normCand === normRaw)) {
      score += 100;
    } else if (normOrig && (normOrig === normBase || normOrig === normRaw)) {
      score += 90;
    } else if (normCand && normBase && (normCand.indexOf(normBase) >= 0 || normBase.indexOf(normCand) >= 0)) {
      score += 55;
    } else if (normOrig && normBase && (normOrig.indexOf(normBase) >= 0 || normBase.indexOf(normOrig) >= 0)) {
      score += 45;
    } else {
      score -= 10;
    }

    var dateStr = String(candidate.release_date || candidate.first_air_date || "");
    var candYear = /^\d{4}/.test(dateStr) ? Number(dateStr.slice(0, 4)) : 0;
    if (targetYear > 0 && candYear > 0) {
      var diff = Math.abs(targetYear - candYear);
      if (diff === 0) score += 35;
      else if (diff === 1) score += 15;
      else if (diff >= 3 && rawTitle === baseTitle) score -= 25;
    }

    // 地区/国家交叉校验加减分，降低同名剧/老版跨区错挂
    score += scoreRegionMatch(candidate, targetRegions);

    if (candidate.backdrop_path) score += 12;
    if (candidate.poster_path) score += 8;
    if (candidate.overview) score += 5;
    score += Math.min(10, Number(candidate.popularity || 0) / 20);
    score -= i * 2;

    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return bestScore >= 20 ? best : null;
}

function formatTmdbEntry(candidate, mediaType) {
  var finalType = mediaType === "movie" ? "movie" : "tv";
  var title = String(candidate.title || candidate.name || candidate.original_title || candidate.original_name || "").trim();
  if (!candidate.id || !title) return null;
  return {
    id: String(candidate.id),
    tmdbId: String(candidate.id),
    type: "tmdb",
    mediaType: finalType,
    title: title,
    posterPath: candidate.poster_path || "",
    backdropPath: candidate.backdrop_path || "",
    releaseDate: candidate.release_date || candidate.first_air_date || "",
    description: candidate.overview || "",
    rating: Number(candidate.vote_average || 0)
  };
}

async function resolveDoubanItemToTmdb(item, defaultMediaType, language) {
  var rawTitle = String((item && item.title) || "").trim();
  if (!rawTitle) return null;
  var mediaType = String((item && item.type) || defaultMediaType || "tv").toLowerCase() === "movie" ? "movie" : "tv";
  var baseTitle = mediaType === "tv" ? stripSeasonSuffix(rawTitle) : rawTitle;
  var year = extractYear(item);
  var targetRegions = extractTargetRegions(item);
  var regionSig = targetRegions.slice().sort().join(",");
  var lang = String(language || "zh-CN");
  var cacheKey = mediaType + ":" + lang + ":" + normalizeTitle(baseTitle) + ":" + (year || 0) + ":" + regionSig;

  var cacheEntry = getSharedCacheEntry(cacheKey);
  if (cacheEntry.hit) {
    return cacheEntry.missed ? null : cacheEntry.data;
  }

  var endpoint = mediaType === "movie" ? "/search/movie" : "/search/tv";
  var searchData = null;
  try {
    searchData = await Widget.tmdb.get(endpoint, {
      params: { query: baseTitle, language: lang, page: 1 }
    });
  } catch (_err) {
    // 网络抖动或 429 异常不写入负缓存，避免误封 2 小时
    return null;
  }

  var results = (searchData && Array.isArray(searchData.results)) ? searchData.results : [];
  if (!results.length && baseTitle !== rawTitle) {
    try {
      var fallbackData = await Widget.tmdb.get(endpoint, {
        params: { query: rawTitle, language: lang, page: 1 }
      });
      results = (fallbackData && Array.isArray(fallbackData.results)) ? fallbackData.results : [];
    } catch (_err2) {
      return null;
    }
  }

  var best = pickBestTmdbCandidate(results, rawTitle, baseTitle, year, targetRegions);
  if (!best) {
    setSharedNegativeCacheItem(cacheKey);
    return null;
  }

  var formatted = formatTmdbEntry(best, mediaType);
  if (formatted) {
    setSharedCacheItem(cacheKey, formatted);
  } else {
    setSharedNegativeCacheItem(cacheKey);
  }
  return formatted;
}

async function mapDoubanListToTmdb(items, defaultMediaType, language, options) {
  var opts = options || {};
  var requireBackdrop = Boolean(opts.requireBackdrop);
  var onlyReleased = Boolean(opts.onlyReleased);
  var minYear = Number(opts.minYear || 0);
  var maxItems = Number(opts.maxItems || 0);
  var concurrency = Number(opts.concurrency || TMDB_CONCURRENCY);
  var todayStr = onlyReleased ? todayIsoDate() : "";

  var resolved = await mapWithConcurrency(items, concurrency, function(item) {
    return resolveDoubanItemToTmdb(item, defaultMediaType, language);
  });

  var seen = new Set();
  var output = [];
  for (var i = 0; i < resolved.length; i++) {
    var entry = resolved[i];
    if (!entry || !entry.id) continue;
    if (requireBackdrop && !entry.backdropPath) continue;
    var releaseDate = String(entry.releaseDate || "").trim();
    if (minYear > 0) {
      var relYear = extractReleaseYear(releaseDate);
      if (relYear > 0 && relYear < minYear) continue;
    }
    if (onlyReleased && /^\d{4}-\d{2}-\d{2}$/.test(releaseDate) && releaseDate > todayStr) {
      continue;
    }
    var uniqueKey = entry.mediaType + ":" + entry.id;
    if (seen.has(uniqueKey)) continue;
    seen.add(uniqueKey);
    output.push(entry);
    if (maxItems > 0 && output.length >= maxItems) break;
  }
  return output;
}

function splitHeroQualityBuckets(items, minYear, includeVariety) {
  var primary = [];
  var fallbackLow = [];
  var list = Array.isArray(items) ? items : [];
  for (var i = 0; i < list.length; i++) {
    var item = list[i];
    if (!item || !item.title) continue;
    var itemYear = extractYear(item);
    if (itemYear > 0 && itemYear < minYear) continue;
    if (!includeVariety && (isPureVarietyShow(item) || isDocumentary(item))) continue;
    if (isLowQualityDoubanItem(item, HERO_MIN_DOUBAN_RATING)) {
      var rating = extractDoubanRating(item);
      if (rating >= 5.0) fallbackLow.push(item);
      continue;
    }
    primary.push(item);
  }
  // 优质池不足 5 部时，才用 5.0~5.9 分候选降权兜底，确保大屏不空白
  if (primary.length < 5 && fallbackLow.length > 0) {
    fallbackLow.sort(function(a, b) {
      return extractDoubanRating(b) - extractDoubanRating(a);
    });
    return primary.concat(fallbackLow);
  }
  return primary;
}

// 0. 每日全球飙升大屏（优先云端现货策展 JSON，否则回退升级版客户端双源引擎）
async function loadDailyFreshHero(params) {
  var curatedUrl = params && params.curatedJsonUrl;
  if (curatedUrl) {
    var curated = await fetchCuratedHeroList(curatedUrl, "daily_fresh_hero", 16);
    if (curated && curated.length > 0) return curated;
  }

  var lang = (params && params.language) || "zh-CN";
  var includeVariety = String((params && params.includeVariety) || "no") === "yes";
  var minYear = new Date().getFullYear() - 1;
  var todayStr = todayIsoDate();

  var results = await Promise.all([
    fetchDoubanRexxar("tv_real_time_hotest", 1, 14).catch(function() { return []; }),
    Widget.tmdb.get("/trending/all/day", { params: { language: lang, page: 1 } }).catch(function() { return { results: [] }; }),
    fetchDoubanRexxar("movie_hot_gaia", 1, 12).catch(function() { return []; }),
    fetchDoubanRexxar("tv_animation", 1, 10).catch(function() { return []; })
  ]);

  var doubanTv = splitHeroQualityBuckets(results[0], minYear, includeVariety).slice(0, 8);
  var doubanMovie = splitHeroQualityBuckets(results[2], minYear, includeVariety).slice(0, 8);
  var doubanAnime = splitHeroQualityBuckets(results[3], minYear, includeVariety).slice(0, 6);

  var tmdbRaw = (results[1] && Array.isArray(results[1].results)) ? results[1].results : [];
  var tmdbDirectEntries = [];
  for (var t = 0; t < tmdbRaw.length; t++) {
    var cand = tmdbRaw[t];
    if (!cand || !cand.id) continue;
    var mType = String(cand.media_type || "").toLowerCase();
    if (mType !== "movie" && mType !== "tv") continue;
    if (!cand.backdrop_path) continue;
    if (isTmdbExcludedHeroGenre(cand, includeVariety)) continue;
    if (isLowQualityTmdbHeroCandidate(cand)) continue;
    var formatted = formatTmdbEntry(cand, mType);
    if (!formatted) continue;
    var relDate = String(formatted.releaseDate || "").trim();
    var relYear = extractReleaseYear(relDate);
    if (relYear > 0 && relYear < minYear) continue;
    if (/^\d{4}-\d{2}-\d{2}$/.test(relDate) && relDate > todayStr) continue;
    tmdbDirectEntries.push(formatted);
    if (tmdbDirectEntries.length >= 10) break;
  }

  var doubanInterleaved = [];
  var dMax = Math.max(doubanTv.length, doubanMovie.length, doubanAnime.length);
  for (var i = 0; i < dMax; i++) {
    if (i < doubanTv.length) doubanInterleaved.push(Object.assign({}, doubanTv[i], { type: "tv" }));
    if (i < doubanMovie.length) doubanInterleaved.push(Object.assign({}, doubanMovie[i], { type: "movie" }));
    if (i < doubanAnime.length) doubanInterleaved.push(Object.assign({}, doubanAnime[i], { type: "tv" }));
  }

  var doubanMapped = await mapDoubanListToTmdb(doubanInterleaved, "tv", lang, {
    requireBackdrop: true,
    onlyReleased: true,
    minYear: minYear,
    maxItems: 18,
    concurrency: TMDB_CONCURRENCY
  });

  // 交替合并豆瓣国内热点与 TMDB 今日全球飙升，保留最多 24 条候选再做 Top 2 置顶 + 6h 动态轮转
  var seen = new Set();
  var merged = [];
  var maxLen = Math.max(doubanMapped.length, tmdbDirectEntries.length);
  for (var k = 0; k < maxLen; k++) {
    var pair = [];
    if (k < doubanMapped.length) pair.push(doubanMapped[k]);
    if (k < tmdbDirectEntries.length) pair.push(tmdbDirectEntries[k]);
    for (var p = 0; p < pair.length; p++) {
      var entry = pair[p];
      if (!entry || !entry.id) continue;
      var uKey = entry.mediaType + ":" + entry.id;
      if (seen.has(uKey)) continue;
      seen.add(uKey);
      merged.push(entry);
      if (merged.length >= 24) break;
    }
    if (merged.length >= 24) break;
  }

  return rotateHeroEntries(merged, "daily_fresh_hero", HERO_PIN_COUNT, 16);
}

// 1. 首页大屏轮播（优先云端现货策展 JSON，否则回退升级版豆瓣交错精选）
async function loadHeroBanner(params) {
  var curatedUrl = params && params.curatedJsonUrl;
  if (curatedUrl) {
    var curated = await fetchCuratedHeroList(curatedUrl, "hero_banner", 15);
    if (curated && curated.length > 0) return curated;
  }

  var lang = (params && params.language) || "zh-CN";
  var includeVariety = String((params && params.includeVariety) || "no") === "yes";
  var minYear = new Date().getFullYear() - 1;

  var lists = await Promise.all([
    fetchDoubanRexxar("tv_real_time_hotest", 1, 14),
    fetchDoubanRexxar("movie_hot_gaia", 1, 12),
    fetchDoubanRexxar("movie_real_time_hotest", 1, 8),
    fetchDoubanRexxar("tv_animation", 1, 10)
  ]);

  var tvList = splitHeroQualityBuckets(lists[0], minYear, includeVariety);
  var moviePoolRaw = lists[1].concat(lists[2]);
  var movieFiltered = splitHeroQualityBuckets(moviePoolRaw, minYear, includeVariety);
  var movieSeen = new Set();
  var movieList = [];
  for (var m = 0; m < movieFiltered.length; m++) {
    var mv = movieFiltered[m];
    var mk = normalizeTitle(mv.title);
    if (!mk || movieSeen.has(mk)) continue;
    movieSeen.add(mk);
    movieList.push(mv);
  }
  var animeList = splitHeroQualityBuckets(lists[3], minYear, includeVariety);

  var interleaved = [];
  var maxLen = Math.max(tvList.length, movieList.length, animeList.length);
  for (var i = 0; i < maxLen; i++) {
    if (i < tvList.length) interleaved.push(Object.assign({}, tvList[i], { type: "tv" }));
    if (i < movieList.length) interleaved.push(Object.assign({}, movieList[i], { type: "movie" }));
    if (i < animeList.length) interleaved.push(Object.assign({}, animeList[i], { type: "tv" }));
  }

  var mapped = await mapDoubanListToTmdb(interleaved.slice(0, 28), "tv", lang, {
    requireBackdrop: true,
    onlyReleased: true,
    minYear: minYear,
    maxItems: 22,
    concurrency: TMDB_CONCURRENCY
  });

  return rotateHeroEntries(mapped, "hero_banner", HERO_PIN_COUNT, 15);
}

// 2. 全网实时爆火总榜（影+剧）
async function loadRealtimeAll(params) {
  var lang = (params && params.language) || "zh-CN";
  var page = Number((params && params.page) || 1);
  var items = await fetchDoubanRexxar("subject_real_time_hotest", page, PAGE_SIZE);
  return await mapDoubanListToTmdb(items, "tv", lang);
}

// 3. 实时爆火剧集榜
async function loadRealtimeTv(params) {
  var lang = (params && params.language) || "zh-CN";
  var page = Number((params && params.page) || 1);
  var items = await fetchDoubanRexxar("tv_real_time_hotest", page, PAGE_SIZE);
  return await mapDoubanListToTmdb(items, "tv", lang);
}

// 4. 实时爆火电影榜
async function loadRealtimeMovie(params) {
  var lang = (params && params.language) || "zh-CN";
  var page = Number((params && params.page) || 1);
  var items = await fetchDoubanRexxar("movie_real_time_hotest", page, PAGE_SIZE);
  return await mapDoubanListToTmdb(items, "movie", lang);
}

// 5. 本周热门国剧（支持 近期热度 / 最新上线 / 高分好评）
async function loadDomesticTv(params) {
  var lang = (params && params.language) || "zh-CN";
  var sortBy = String((params && params.sortBy) || "hot");
  var page = Number((params && params.page) || 1);
  var items = sortBy === "hot"
    ? await fetchDoubanRexxar("tv_domestic", page, PAGE_SIZE)
    : await fetchDoubanTagSubjects("tv", "国产剧", sortBy, page, PAGE_SIZE, ["CN"]);
  return await mapDoubanListToTmdb(items, "tv", lang);
}

// 6. 本周热门美剧（支持 近期热度 / 最新上线 / 高分好评）
async function loadAmericanTv(params) {
  var lang = (params && params.language) || "zh-CN";
  var sortBy = String((params && params.sortBy) || "hot");
  var page = Number((params && params.page) || 1);
  var items = sortBy === "hot"
    ? await fetchDoubanRexxar("tv_american", page, PAGE_SIZE)
    : await fetchDoubanTagSubjects("tv", "美剧", sortBy, page, PAGE_SIZE, ["US", "GB", "CA"]);
  return await mapDoubanListToTmdb(items, "tv", lang);
}

// 7. 本周热门动漫（支持 近期热度 / 最新上线 / 高分好评）
async function loadAnime(params) {
  var lang = (params && params.language) || "zh-CN";
  var sortBy = String((params && params.sortBy) || "hot");
  var page = Number((params && params.page) || 1);
  var items = sortBy === "hot"
    ? await fetchDoubanRexxar("tv_animation", page, PAGE_SIZE)
    : await fetchDoubanTagSubjects("tv", "日本动画", sortBy, page, PAGE_SIZE, ["JP"]);
  return await mapDoubanListToTmdb(items, "tv", lang);
}

// 8. 热门流媒体电影（支持 流媒体热播 / 一周口碑 / 最新上线 / 院线热映）
async function loadStreamingMovies(params) {
  var lang = (params && params.language) || "zh-CN";
  var listType = String((params && params.listType) || "gaia");
  var page = Number((params && params.page) || 1);
  var items;
  if (listType === "weekly") {
    items = await fetchDoubanRexxar("movie_weekly_best", page, PAGE_SIZE);
  } else if (listType === "showing") {
    items = await fetchDoubanRexxar("movie_showing", page, PAGE_SIZE);
  } else if (listType === "latest") {
    items = await fetchDoubanTagSubjects("movie", "最新", "time", page, PAGE_SIZE);
  } else {
    items = await fetchDoubanRexxar("movie_hot_gaia", page, PAGE_SIZE);
  }
  return await mapDoubanListToTmdb(items, "movie", lang);
}

// 9. 国际流媒体热门新片/新剧（直连 TMDB Discover：Netflix / Apple TV+ / Disney+ / HBO / Prime Video）
async function loadStreamingOriginals(params) {
  var lang = (params && params.language) || "zh-CN";
  var platform = String((params && params.platform) || "all");
  var mediaKind = String((params && params.mediaKind) || "tv") === "movie" ? "movie" : "tv";
  var sortBy = String((params && params.sortBy) || "hot");
  var page = Math.max(1, Number((params && params.page) || 1));
  var todayStr = todayIsoDate();

  var data;
  if (mediaKind === "movie") {
    data = await Widget.tmdb.get("/discover/movie", {
      params: {
        language: lang,
        page: page,
        watch_region: "US",
        with_watch_providers: STREAMING_PROVIDERS[platform] || STREAMING_PROVIDERS.all,
        sort_by: sortBy === "latest" ? "primary_release_date.desc" : "popularity.desc",
        "primary_release_date.lte": todayStr,
        "vote_count.gte": sortBy === "latest" ? 10 : 30
      }
    });
  } else {
    data = await Widget.tmdb.get("/discover/tv", {
      params: {
        language: lang,
        page: page,
        with_networks: STREAMING_NETWORKS[platform] || STREAMING_NETWORKS.all,
        sort_by: sortBy === "latest" ? "first_air_date.desc" : "popularity.desc",
        "first_air_date.lte": todayStr,
        "vote_count.gte": sortBy === "latest" ? 5 : 20
      }
    });
  }

  var results = (data && Array.isArray(data.results)) ? data.results : [];
  var output = [];
  for (var i = 0; i < results.length; i++) {
    var entry = formatTmdbEntry(results[i], mediaKind);
    if (entry) output.push(entry);
  }
  return output;
}
