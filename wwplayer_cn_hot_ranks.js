// WWPlayer 契约 7 模块：国内实时热榜与追新大屏
// 数据来源：豆瓣实时热榜 & 分类热榜 -> 自动映射 WWPlayer 内置 TMDB 原生元数据（联动 Emby 跨服聚合播放）

var WidgetMetadata = {
  id: "wwplayer.cn.hot.ranks",
  title: "国内实时热榜与追新大屏",
  description: "聚合每日全网飙升大屏、豆瓣实时爆火总榜、本周国剧/美剧/动漫/流媒体电影，以及 Netflix/Apple TV+/Disney+/HBO/Prime 国际流媒体热榜（保持 TMDB 原生评分与简介，自动联动 Emby 跨服播放）。",
  version: "2.0.0",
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
      description: "融合 TMDB 今日全球飙升、豆瓣实时热播剧集、已出源流媒体电影与本季热门动漫，每日滚动换新，剔除老片/纪录片/未上映画饼，专为大屏轮播防审美疲劳设计。",
      type: "media_list",
      functionName: "loadDailyFreshHero",
      cacheDuration: 600,
      params: [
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
      description: "交错抽取国内豆瓣近期最火的剧集、已出源流媒体电影与动漫 Top 15，强制过滤高清横版背景图，专为首页顶部背景轮播设计。",
      type: "media_list",
      functionName: "loadHeroBanner",
      cacheDuration: 900,
      params: [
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
var CACHE_NS = "wwp_cn_hot_tmdb_v1";
var CACHE_TTL_MS = 12 * 3600 * 1000;
var PAGE_SIZE = 16;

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

function getSharedCacheItem(key) {
  try {
    if (Widget.sharedCache && typeof Widget.sharedCache.get === "function") {
      var entry = Widget.sharedCache.get(CACHE_NS, key);
      if (entry && entry.expiresAt > Date.now() && entry.data) {
        return entry.data;
      }
    }
  } catch (_e) {}
  return null;
}

function setSharedCacheItem(key, data) {
  try {
    if (Widget.sharedCache && typeof Widget.sharedCache.set === "function") {
      Widget.sharedCache.set(CACHE_NS, key, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: data
      });
    }
  } catch (_e) {}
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

async function fetchDoubanTagSubjects(mediaType, tag, sort, page, count) {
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
      card_subtitle: ""
    };
  }).filter(function(item) {
    return Boolean(item.title);
  });
}

function pickBestTmdbCandidate(results, rawTitle, baseTitle, targetYear) {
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
  var lang = String(language || "zh-CN");
  var cacheKey = mediaType + ":" + lang + ":" + normalizeTitle(baseTitle) + ":" + (year || 0);

  var cached = getSharedCacheItem(cacheKey);
  if (cached) return cached;

  var endpoint = mediaType === "movie" ? "/search/movie" : "/search/tv";
  var searchData = null;
  try {
    searchData = await Widget.tmdb.get(endpoint, {
      params: { query: baseTitle, language: lang, page: 1 }
    });
  } catch (_err) {
    return null;
  }

  var results = (searchData && Array.isArray(searchData.results)) ? searchData.results : [];
  if (!results.length && baseTitle !== rawTitle) {
    try {
      var fallbackData = await Widget.tmdb.get(endpoint, {
        params: { query: rawTitle, language: lang, page: 1 }
      });
      results = (fallbackData && Array.isArray(fallbackData.results)) ? fallbackData.results : [];
    } catch (_err2) {}
  }

  var best = pickBestTmdbCandidate(results, rawTitle, baseTitle, year);
  if (!best) return null;

  var formatted = formatTmdbEntry(best, mediaType);
  if (formatted) {
    setSharedCacheItem(cacheKey, formatted);
  }
  return formatted;
}

async function mapDoubanListToTmdb(items, defaultMediaType, language, options) {
  var opts = options || {};
  var requireBackdrop = Boolean(opts.requireBackdrop);
  var onlyReleased = Boolean(opts.onlyReleased);
  var minYear = Number(opts.minYear || 0);
  var maxItems = Number(opts.maxItems || 0);
  var todayStr = onlyReleased ? todayIsoDate() : "";

  var resolved = await Promise.all(
    items.map(function(item) {
      return resolveDoubanItemToTmdb(item, defaultMediaType, language);
    })
  );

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

// 0. 每日全球飙升大屏（日更不重复：豆瓣热播剧 + TMDB今日全球飙升 + 流媒体新电影 + 本季新番）
async function loadDailyFreshHero(params) {
  var lang = (params && params.language) || "zh-CN";
  var includeVariety = String((params && params.includeVariety) || "no") === "yes";
  var minYear = new Date().getFullYear() - 1;
  var todayStr = todayIsoDate();

  var results = await Promise.all([
    fetchDoubanRexxar("tv_real_time_hotest", 1, 10).catch(function() { return []; }),
    Widget.tmdb.get("/trending/all/day", { params: { language: lang, page: 1 } }).catch(function() { return { results: [] }; }),
    fetchDoubanRexxar("movie_hot_gaia", 1, 10).catch(function() { return []; }),
    fetchDoubanRexxar("tv_animation", 1, 8).catch(function() { return []; })
  ]);

  function keepDoubanHero(item) {
    if (!item || !item.title) return false;
    var itemYear = extractYear(item);
    if (itemYear > 0 && itemYear < minYear) return false;
    if (!includeVariety && (isPureVarietyShow(item) || isDocumentary(item))) return false;
    return true;
  }

  var doubanTv = results[0].filter(keepDoubanHero).slice(0, 6);
  var doubanMovie = results[2].filter(keepDoubanHero).slice(0, 6);
  var doubanAnime = results[3].filter(keepDoubanHero).slice(0, 5);

  var tmdbRaw = (results[1] && Array.isArray(results[1].results)) ? results[1].results : [];
  var tmdbDirectEntries = [];
  for (var t = 0; t < tmdbRaw.length; t++) {
    var cand = tmdbRaw[t];
    if (!cand || !cand.id) continue;
    var mType = String(cand.media_type || "").toLowerCase();
    if (mType !== "movie" && mType !== "tv") continue;
    if (!cand.backdrop_path) continue;
    if (isTmdbExcludedHeroGenre(cand, includeVariety)) continue;
    var formatted = formatTmdbEntry(cand, mType);
    if (!formatted) continue;
    var relDate = String(formatted.releaseDate || "").trim();
    var relYear = extractReleaseYear(relDate);
    if (relYear > 0 && relYear < minYear) continue;
    if (/^\d{4}-\d{2}-\d{2}$/.test(relDate) && relDate > todayStr) continue;
    tmdbDirectEntries.push(formatted);
    if (tmdbDirectEntries.length >= 8) break;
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
    maxItems: 12
  });

  // 交替合并豆瓣国内热点与 TMDB 今日全球飙升，去重后输出 Top 16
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
      if (merged.length >= 16) return merged;
    }
  }
  return merged;
}

// 1. 首页大屏轮播（爆火精选：近期已出片源电影 + 热播剧集 + 热门动漫交错混排，过滤老片/纪录片/未上映大片）
async function loadHeroBanner(params) {
  var lang = (params && params.language) || "zh-CN";
  var includeVariety = String((params && params.includeVariety) || "no") === "yes";
  var minYear = new Date().getFullYear() - 1;

  var lists = await Promise.all([
    fetchDoubanRexxar("tv_real_time_hotest", 1, 14),
    fetchDoubanRexxar("movie_hot_gaia", 1, 12),
    fetchDoubanRexxar("movie_real_time_hotest", 1, 8),
    fetchDoubanRexxar("tv_animation", 1, 10)
  ]);

  function keepHeroCandidate(item) {
    if (!item || !item.title) return false;
    var itemYear = extractYear(item);
    if (itemYear > 0 && itemYear < minYear) return false;
    if (!includeVariety && (isPureVarietyShow(item) || isDocumentary(item))) return false;
    return true;
  }

  var tvList = lists[0].filter(keepHeroCandidate);
  var moviePoolRaw = lists[1].concat(lists[2]);
  var movieSeen = new Set();
  var movieList = [];
  for (var m = 0; m < moviePoolRaw.length; m++) {
    var mv = moviePoolRaw[m];
    if (!keepHeroCandidate(mv)) continue;
    var mk = normalizeTitle(mv.title);
    if (!mk || movieSeen.has(mk)) continue;
    movieSeen.add(mk);
    movieList.push(mv);
  }
  var animeList = lists[3].filter(keepHeroCandidate);

  var interleaved = [];
  var maxLen = Math.max(tvList.length, movieList.length, animeList.length);
  for (var i = 0; i < maxLen; i++) {
    if (i < tvList.length) interleaved.push(Object.assign({}, tvList[i], { type: "tv" }));
    if (i < movieList.length) interleaved.push(Object.assign({}, movieList[i], { type: "movie" }));
    if (i < animeList.length) interleaved.push(Object.assign({}, animeList[i], { type: "tv" }));
  }

  return await mapDoubanListToTmdb(interleaved.slice(0, 28), "tv", lang, {
    requireBackdrop: true,
    onlyReleased: true,
    minYear: minYear,
    maxItems: 15
  });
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
    : await fetchDoubanTagSubjects("tv", "国产剧", sortBy, page, PAGE_SIZE);
  return await mapDoubanListToTmdb(items, "tv", lang);
}

// 6. 本周热门美剧（支持 近期热度 / 最新上线 / 高分好评）
async function loadAmericanTv(params) {
  var lang = (params && params.language) || "zh-CN";
  var sortBy = String((params && params.sortBy) || "hot");
  var page = Number((params && params.page) || 1);
  var items = sortBy === "hot"
    ? await fetchDoubanRexxar("tv_american", page, PAGE_SIZE)
    : await fetchDoubanTagSubjects("tv", "美剧", sortBy, page, PAGE_SIZE);
  return await mapDoubanListToTmdb(items, "tv", lang);
}

// 7. 本周热门动漫（支持 近期热度 / 最新上线 / 高分好评）
async function loadAnime(params) {
  var lang = (params && params.language) || "zh-CN";
  var sortBy = String((params && params.sortBy) || "hot");
  var page = Number((params && params.page) || 1);
  var items = sortBy === "hot"
    ? await fetchDoubanRexxar("tv_animation", page, PAGE_SIZE)
    : await fetchDoubanTagSubjects("tv", "日本动画", sortBy, page, PAGE_SIZE);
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
