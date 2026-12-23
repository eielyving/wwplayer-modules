#!/usr/bin/env python3
"""WWPlayer 大屏轮播现货策展器 (v3.0.0)

零常驻、纯 Python 3 标准库实现（无第三方 pip 依赖、无 LLM/AI 依赖）。
供部署在 ssh aws 上经 cron 每日 06:00（Asia/Shanghai）执行一次并退出：
  1. 拉取豆瓣实时热榜 + TMDB 每日飙升/五大国际流媒体新片，合并候选池；
  2. 调用主力 Emby 服务器批量核验 AnyProviderIdEquals=tmdb.<id>，仅保留真有现货且未标记 Played=true 的影片，并对 4K/HDR/杜比片源加权；
  3. 调用 TMDB /images?include_image_language=null,zh,en 优先选取 iso_639_1 == null 的无字 16:9 高清剧照；
  4. 原子写入标准 WWPlayer 契约 7 兼容静态 JSON（以及可选策展质检报告 JSON）。

安全约定：
  - 所有凭证均从 /etc/emby-curator.env（chmod 600）或环境变量读取，严禁入仓与打印密钥。
  - 若最终有效条目为空（例如 Emby 临时维护），不会覆盖已有有效输出文件。
"""

from __future__ import annotations

import argparse
import concurrent.futures
import datetime as dt
import json
import os
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable

GENERATOR_VERSION = "wwplayer-emby-curator/3.0.0"
MOBILE_UA = (
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) "
    "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"
)
TMDB_API_BASE = "https://api.themoviedb.org/3"
STREAMING_NETWORKS = "213|2552|2739|49|3186|1024"
STREAMING_PROVIDERS = "8|350|337|1899|119"
EXCLUDED_HERO_GENRES = {99, 10764, 10767, 10763}
GREATER_CHINA_CODES = {"CN", "HK", "TW", "MO"}

DOUBAN_REGION_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"中国香港|香港"), "HK"),
    (re.compile(r"中国台湾|台湾"), "TW"),
    (re.compile(r"中国澳门|澳门"), "MO"),
    (re.compile(r"中国大陆|中国内地|内地|大陆|中国"), "CN"),
    (re.compile(r"美国"), "US"),
    (re.compile(r"英国"), "GB"),
    (re.compile(r"日本"), "JP"),
    (re.compile(r"韩国"), "KR"),
    (re.compile(r"法国"), "FR"),
    (re.compile(r"德国"), "DE"),
    (re.compile(r"西班牙"), "ES"),
    (re.compile(r"意大利"), "IT"),
    (re.compile(r"加拿大"), "CA"),
    (re.compile(r"澳大利亚|澳洲"), "AU"),
    (re.compile(r"新西兰"), "NZ"),
    (re.compile(r"爱尔兰"), "IE"),
    (re.compile(r"俄罗斯|苏联"), "RU"),
    (re.compile(r"印度尼西亚|印尼"), "ID"),
    (re.compile(r"印度"), "IN"),
    (re.compile(r"泰国"), "TH"),
    (re.compile(r"新加坡"), "SG"),
    (re.compile(r"马来西亚"), "MY"),
    (re.compile(r"菲律宾"), "PH"),
    (re.compile(r"越南"), "VN"),
    (re.compile(r"瑞典"), "SE"),
    (re.compile(r"丹麦"), "DK"),
    (re.compile(r"挪威"), "NO"),
    (re.compile(r"芬兰"), "FI"),
    (re.compile(r"比利时"), "BE"),
    (re.compile(r"荷兰"), "NL"),
    (re.compile(r"瑞士"), "CH"),
    (re.compile(r"奥地利"), "AT"),
    (re.compile(r"波兰"), "PL"),
    (re.compile(r"墨西哥"), "MX"),
    (re.compile(r"巴西"), "BR"),
    (re.compile(r"阿根廷"), "AR"),
    (re.compile(r"土耳其"), "TR"),
    (re.compile(r"伊朗"), "IR"),
    (re.compile(r"以色列"), "IL"),
]

REGION_TO_LANGS: dict[str, set[str]] = {
    "CN": {"zh", "cn"},
    "HK": {"zh", "cn", "yue", "en"},
    "TW": {"zh", "cn"},
    "MO": {"zh", "cn", "yue", "pt"},
    "US": {"en"},
    "GB": {"en"},
    "CA": {"en", "fr"},
    "AU": {"en"},
    "NZ": {"en"},
    "IE": {"en", "ga"},
    "JP": {"ja"},
    "KR": {"ko"},
    "FR": {"fr"},
    "DE": {"de"},
    "ES": {"es"},
    "MX": {"es"},
    "AR": {"es"},
    "IT": {"it"},
    "RU": {"ru"},
    "IN": {"hi", "ta", "te", "ml", "bn", "kn", "en"},
    "TH": {"th"},
    "SG": {"zh", "en", "ms"},
    "MY": {"ms", "zh", "en"},
    "PH": {"tl", "en"},
    "ID": {"id"},
    "VN": {"vi"},
    "SE": {"sv"},
    "DK": {"da"},
    "NO": {"no", "nb"},
    "FI": {"fi"},
    "BE": {"fr", "nl"},
    "NL": {"nl"},
    "CH": {"de", "fr", "it"},
    "AT": {"de"},
    "PL": {"pl"},
    "BR": {"pt"},
    "TR": {"tr"},
    "IR": {"fa"},
    "IL": {"he"},
}

CST_TZ = dt.timezone(dt.timedelta(hours=8))


def log(msg: str) -> None:
    ts = dt.datetime.now(CST_TZ).strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{ts}] {msg}", file=sys.stderr, flush=True)


def load_env_file(path: str | None) -> dict[str, str]:
    loaded: dict[str, str] = {}
    if not path:
        return loaded
    env_path = pathlib.Path(path)
    if not env_path.is_file():
        return loaded
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        if key:
            loaded[key] = value
    return loaded


def get_cfg(env_map: dict[str, str], key: str, default: str = "") -> str:
    val = os.environ.get(key)
    if val is not None and val.strip() != "":
        return val.strip()
    val2 = env_map.get(key)
    if val2 is not None and val2.strip() != "":
        return val2.strip()
    return default.strip()


def normalize_title(text: str) -> str:
    return re.sub(r"[\s·・:：,，.。!！?？'’\"“”()（）\[\]【】\-_/]+", "", str(text or "").lower()).strip()


def strip_season_suffix(raw_title: str) -> str:
    title = str(raw_title or "").strip()
    if not title:
        return ""
    cleaned = re.sub(r"\s*第[一二三四五六七八九十百零\d]+[季部篇章期]\s*$", "", title, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*season\s*\d+\s*$", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*s\d{1,2}\s*$", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*part\s*\d+\s*$", "", cleaned, flags=re.IGNORECASE).strip()
    return cleaned or title


def extract_year(item: dict[str, Any]) -> int:
    year_raw = str(item.get("year") or "").strip()
    if re.fullmatch(r"\d{4}", year_raw):
        return int(year_raw)
    sub = str(item.get("card_subtitle") or item.get("info") or "")
    match = re.search(r"\b(19\d{2}|20\d{2})\b", sub)
    return int(match.group(1)) if match else 0


def extract_release_year(date_str: str) -> int:
    text = str(date_str or "").strip()
    return int(text[:4]) if re.match(r"^\d{4}", text) else 0


def extract_regions_from_subtitle(subtitle: str) -> list[str]:
    text = str(subtitle or "").strip()
    if not text:
        return []
    parts = text.split("/")
    if len(parts) >= 2:
        first, second = parts[0].strip(), parts[1].strip()
        region_seg = second if re.search(r"\b(19\d{2}|20\d{2})\b", first) else f"{first} {second}"
    else:
        region_seg = text

    working = region_seg
    found: list[str] = []
    seen: set[str] = set()
    for pattern, code in DOUBAN_REGION_PATTERNS:
        if pattern.search(working):
            if code not in seen:
                seen.add(code)
                found.append(code)
            working = pattern.sub(" ", working)
    return found


def extract_douban_rating(item: dict[str, Any]) -> float:
    rating = item.get("rating")
    raw: Any = None
    if isinstance(rating, dict) and rating.get("value") is not None:
        raw = rating.get("value")
    elif isinstance(rating, (int, float, str)):
        raw = rating
    elif item.get("rate") is not None:
        raw = item.get("rate")
    if raw is None or raw == "":
        return 0.0
    try:
        val = float(raw)
    except (TypeError, ValueError):
        return 0.0
    return val if val > 0 else 0.0


def is_pure_variety_show(item: dict[str, Any]) -> bool:
    sub = str(item.get("card_subtitle") or item.get("info") or "")
    return bool(re.search(r"真人秀|脱口秀", sub)) and not bool(
        re.search(r"剧情|动画|动作|科幻|悬疑|古装|爱情|犯罪", sub)
    )


def is_documentary(item: dict[str, Any]) -> bool:
    sub = str(item.get("card_subtitle") or item.get("info") or "")
    return "纪录片" in sub


def score_region_match(candidate: dict[str, Any], target_regions: list[str]) -> int:
    if not target_regions:
        return 0
    origin = [
        str(code or "").upper().strip()
        for code in (candidate.get("origin_country") or [])
        if str(code or "").strip()
    ]
    if origin:
        if any(code in origin for code in target_regions):
            return 25
        if any(c in GREATER_CHINA_CODES for c in target_regions) and any(
            c in GREATER_CHINA_CODES for c in origin
        ):
            return -5
        return -20

    orig_lang = str(candidate.get("original_language") or "").lower().strip()
    if not orig_lang or orig_lang == "xx":
        return 0
    allowed: set[str] = set()
    for code in target_regions:
        allowed |= REGION_TO_LANGS.get(code, set())
    if not allowed:
        return 0
    return 12 if orig_lang in allowed else -15


def pick_best_tmdb_candidate(
    results: list[dict[str, Any]],
    raw_title: str,
    base_title: str,
    target_year: int,
    target_regions: list[str],
) -> dict[str, Any] | None:
    if not results:
        return None
    norm_raw = normalize_title(raw_title)
    norm_base = normalize_title(base_title)
    best: dict[str, Any] | None = None
    best_score = -9999.0

    for idx, cand in enumerate(results):
        if not cand or not cand.get("id"):
            continue
        cand_title = str(cand.get("title") or cand.get("name") or "")
        cand_orig = str(cand.get("original_title") or cand.get("original_name") or "")
        if not cand_title and not cand_orig:
            continue

        norm_cand = normalize_title(cand_title)
        norm_orig = normalize_title(cand_orig)
        score = 0.0
        if norm_cand and (norm_cand == norm_base or norm_cand == norm_raw):
            score += 100
        elif norm_orig and (norm_orig == norm_base or norm_orig == norm_raw):
            score += 90
        elif norm_cand and norm_base and (norm_base in norm_cand or norm_cand in norm_base):
            score += 55
        elif norm_orig and norm_base and (norm_base in norm_orig or norm_orig in norm_base):
            score += 45
        else:
            score -= 10

        cand_year = extract_release_year(str(cand.get("release_date") or cand.get("first_air_date") or ""))
        if target_year > 0 and cand_year > 0:
            diff = abs(target_year - cand_year)
            if diff == 0:
                score += 35
            elif diff == 1:
                score += 15
            elif diff >= 3 and raw_title == base_title:
                score -= 25

        score += score_region_match(cand, target_regions)
        if cand.get("backdrop_path"):
            score += 12
        if cand.get("poster_path"):
            score += 8
        if cand.get("overview"):
            score += 5
        score += min(10.0, float(cand.get("popularity") or 0.0) / 20.0)
        score -= idx * 2

        if score > best_score:
            best_score = score
            best = cand
    return best if best_score >= 20 else None


def format_tmdb_entry(candidate: dict[str, Any], media_type: str) -> dict[str, Any] | None:
    final_type = "movie" if media_type == "movie" else "tv"
    tmdb_id = str(candidate.get("id") or "").strip()
    title = str(
        candidate.get("title")
        or candidate.get("name")
        or candidate.get("original_title")
        or candidate.get("original_name")
        or ""
    ).strip()
    if not tmdb_id or not title:
        return None
    return {
        "id": tmdb_id,
        "tmdbId": tmdb_id,
        "type": "tmdb",
        "mediaType": final_type,
        "title": title,
        "posterPath": str(candidate.get("poster_path") or ""),
        "backdropPath": str(candidate.get("backdrop_path") or ""),
        "releaseDate": str(candidate.get("release_date") or candidate.get("first_air_date") or ""),
        "description": str(candidate.get("overview") or ""),
        "rating": float(candidate.get("vote_average") or 0.0),
    }


def select_best_backdrop(images_payload: dict[str, Any] | None, fallback_path: str) -> tuple[str, str]:
    """从 TMDB /images 响应中优先选取 iso_639_1 == None 的纯无字 16:9 高清剧照。

    返回: (backdrop_path, lang_label) 其中 lang_label in {'textless', 'zh', 'en', 'other', 'fallback'}
    """
    backdrops = (images_payload or {}).get("backdrops") or []
    scored: list[tuple[tuple[int, int, float, float, int], str, str]] = []

    for img in backdrops:
        if not isinstance(img, dict):
            continue
        file_path = str(img.get("file_path") or "").strip()
        if not file_path:
            continue
        width = int(img.get("width") or 0)
        height = int(img.get("height") or 0)
        ratio = float(img.get("aspect_ratio") or ((width / height) if height > 0 else 0.0))
        if ratio < 1.65 or ratio > 1.90:
            continue
        if width > 0 and width < 1280:
            continue

        iso_lang = img.get("iso_639_1")
        if iso_lang is None or str(iso_lang).strip() == "":
            lang_rank = 3
            label = "textless"
        elif str(iso_lang).lower() in {"zh", "cn", "zh-cn"}:
            lang_rank = 2
            label = "zh"
        elif str(iso_lang).lower() == "en":
            lang_rank = 1
            label = "en"
        else:
            lang_rank = 0
            label = "other"

        is_1080p_plus = 1 if width >= 1920 else 0
        ratio_closeness = -abs(ratio - (16.0 / 9.0))
        vote_avg = float(img.get("vote_average") or 0.0)
        vote_cnt = int(img.get("vote_count") or 0)
        key = (lang_rank, is_1080p_plus, ratio_closeness, vote_avg, vote_cnt)
        scored.append((key, file_path, label))

    if not scored:
        return fallback_path, "fallback"
    scored.sort(key=lambda x: x[0], reverse=True)
    return scored[0][1], scored[0][2]


def analyze_emby_quality(emby_item: dict[str, Any], sample_episode: dict[str, Any] | None = None) -> tuple[int, list[str]]:
    """分析 Emby 片源清晰度/HDR/杜比规格，返回 (加权分, 标签列表)。"""
    sources: list[dict[str, Any]] = []
    for target in (emby_item, sample_episode):
        if not target:
            continue
        sources.extend(target.get("MediaSources") or [])
        if target.get("MediaStreams"):
            sources.append({"MediaStreams": target.get("MediaStreams")})

    has_4k = False
    has_dv = False
    has_hdr = False
    has_dolby_audio = False

    for src in sources:
        src_text = " ".join(str(src.get(k) or "") for k in ("Name", "Path")).upper()
        if re.search(r"\b(4K|2160P|UHD)\b", src_text):
            has_4k = True
        if re.search(r"\b(DOLBY[\s._-]*VISION|DOVI|\bDV\b)\b", src_text):
            has_dv = True
        if re.search(r"\b(HDR10\+?|HDR|HLG)\b", src_text):
            has_hdr = True
        if re.search(r"\b(ATMOS|TRUEHD)\b", src_text):
            has_dolby_audio = True

        for stream in src.get("MediaStreams") or []:
            if not isinstance(stream, dict):
                continue
            s_type = str(stream.get("Type") or "").lower()
            display = str(stream.get("DisplayTitle") or "").upper()
            v_range = str(stream.get("VideoRange") or "").upper()
            v_range_type = str(stream.get("VideoRangeType") or "").upper()
            color_transfer = str(stream.get("ColorTransfer") or "").upper()
            profile = str(stream.get("Profile") or "").upper()
            codec = str(stream.get("Codec") or "").upper()

            if s_type == "video":
                width = int(stream.get("Width") or 0)
                height = int(stream.get("Height") or 0)
                if width >= 3800 or height >= 2000 or re.search(r"\b(4K|2160P|UHD)\b", display):
                    has_4k = True
                if "DOVI" in v_range_type or "DOLBY VISION" in display or "DOVI" in profile:
                    has_dv = True
                if (
                    "HDR" in v_range
                    or "HDR" in v_range_type
                    or "HLG" in v_range_type
                    or "SMPTE2084" in color_transfer
                    or "ARIB-STD-B67" in color_transfer
                    or "HDR" in display
                ):
                    has_hdr = True
            elif s_type == "audio":
                if (
                    "ATMOS" in display
                    or "ATMOS" in profile
                    or codec in {"TRUEHD", "DTS-HD"}
                    or "TRUEHD" in display
                    or "DOLBY DIGITAL PLUS" in display
                    or "EAC3" == codec
                ):
                    has_dolby_audio = True

    bonus = 0
    tags: list[str] = []
    if has_4k:
        bonus += 18
        tags.append("4K")
    if has_dv:
        bonus += 14
        tags.append("DV")
    elif has_hdr:
        bonus += 10
        tags.append("HDR")
    if has_dolby_audio:
        bonus += 6
        tags.append("DolbyAudio")
    return bonus, tags


def http_get_json(url: str, headers: dict[str, str] | None = None, timeout: int = 12) -> Any:
    req = urllib.request.Request(url, headers=headers or {}, method="GET")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return json.loads(raw)


class TmdbClient:
    def __init__(self, api_key: str, bearer_token: str, language: str, timeout: int) -> None:
        self.api_key = api_key
        self.bearer_token = bearer_token
        self.language = language
        self.timeout = timeout

    def enabled(self) -> bool:
        return bool(self.api_key or self.bearer_token)

    def get(self, path: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
        query = dict(params or {})
        headers = {"Accept": "application/json"}
        if self.bearer_token:
            headers["Authorization"] = f"Bearer {self.bearer_token}"
        elif self.api_key:
            query["api_key"] = self.api_key
        else:
            raise RuntimeError("未配置 TMDB_API_KEY 或 TMDB_BEARER_TOKEN")
        qs = urllib.parse.urlencode({k: v for k, v in query.items() if v is not None})
        url = f"{TMDB_API_BASE}{path}?{qs}"
        return http_get_json(url, headers=headers, timeout=self.timeout)


class EmbyClient:
    def __init__(
        self,
        server_url: str,
        api_key: str,
        user_id: str,
        timeout: int,
        batch_size: int = 20,
        name: str = "primary",
        username: str = "",
        password: str = "",
    ) -> None:
        cleaned = server_url.strip().rstrip("/")
        if cleaned.lower().endswith("/emby"):
            cleaned = cleaned[:-5]
        self.server_url = cleaned
        self.api_key = api_key
        self.user_id = user_id
        self.timeout = timeout
        self.batch_size = max(1, batch_size)
        self.name = name
        self.username = username.strip()
        self.password = password

    def _auth_header(self) -> str:
        return (
            'MediaBrowser Client="WWPlayer", Device="Curator", '
            'DeviceId="wwplayer-emby-curator-v3", Version="3.0.0"'
        )

    def _headers(self) -> dict[str, str]:
        headers = {
            "Accept": "application/json",
            "X-Emby-Authorization": self._auth_header(),
            "User-Agent": "WWPlayer/3.0.0 (Linux; EmbyCurator)",
        }
        if self.api_key:
            headers["X-Emby-Token"] = self.api_key
        return headers

    def authenticate(self) -> bool:
        """使用账号密码（支持空密码）向 /emby/Users/AuthenticateByName 换取有效 AccessToken 与 UserId。"""
        if not self.username:
            return False
        url = f"{self.server_url}/emby/Users/AuthenticateByName"
        body = json.dumps({"Username": self.username, "Pw": self.password}).encode("utf-8")
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-Emby-Authorization": self._auth_header(),
            "User-Agent": "WWPlayer/3.0.0 (Linux; EmbyCurator)",
        }
        req = urllib.request.Request(url, data=body, headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="replace"))
        token = str((data or {}).get("AccessToken") or "").strip()
        uid = str(((data or {}).get("User") or {}).get("Id") or "").strip()
        if not token:
            return False
        self.api_key = token
        if uid:
            self.user_id = uid
        log(f"Emby [{self.name}] 已自动签发/刷新 AccessToken（支持空密码自愈）")
        return True

    def ensure_authenticated(self) -> None:
        if not self.api_key and self.username:
            self.authenticate()

    def _items_base_path(self) -> str:
        if self.user_id:
            return f"/emby/Users/{urllib.parse.quote(self.user_id)}/Items"
        return "/emby/Items"

    def _query_provider_ids(self, provider_ids: list[str], allow_reauth: bool = True) -> list[dict[str, Any]]:
        self.ensure_authenticated()
        params: dict[str, Any] = {
            "AnyProviderIdEquals": ",".join(provider_ids),
            "IncludeItemTypes": "Movie,Series",
            "Recursive": "true",
            "Fields": "ProviderIds,MediaStreams,MediaSources,UserData,ProductionYear,Path",
            "EnableUserData": "true",
            "Limit": str(max(50, len(provider_ids) * 4)),
        }
        url = f"{self.server_url}{self._items_base_path()}?{urllib.parse.urlencode(params)}"
        try:
            data = http_get_json(url, headers=self._headers(), timeout=self.timeout)
        except urllib.error.HTTPError as exc:
            if exc.code == 401 and allow_reauth and self.username and self.authenticate():
                return self._query_provider_ids(provider_ids, allow_reauth=False)
            raise
        return list((data or {}).get("Items") or [])

    def fetch_first_episode_sample(self, series_id: str) -> dict[str, Any] | None:
        if not series_id:
            return None
        params = {
            "ParentId": series_id,
            "IncludeItemTypes": "Episode",
            "Recursive": "true",
            "Limit": "1",
            "Fields": "MediaStreams,MediaSources,Path",
        }
        url = f"{self.server_url}{self._items_base_path()}?{urllib.parse.urlencode(params)}"
        try:
            data = http_get_json(url, headers=self._headers(), timeout=self.timeout)
            items = (data or {}).get("Items") or []
            return items[0] if items else None
        except Exception:
            return None

    def lookup_by_tmdb_ids(self, tmdb_keys: list[tuple[str, str]]) -> dict[tuple[str, str], dict[str, Any]]:
        """批量按 AnyProviderIdEquals=tmdb.<id> 核验在库状态。

        返回 {(media_type, tmdb_id): emby_item}；若存在多个同 ID 项，优先未看且规格更高者。
        """
        unique_ids = sorted({tid for _, tid in tmdb_keys if tid})
        if not unique_ids:
            return {}

        collected: list[dict[str, Any]] = []
        for start in range(0, len(unique_ids), self.batch_size):
            batch = unique_ids[start : start + self.batch_size]
            provider_tokens = [f"tmdb.{tid}" for tid in batch]
            try:
                collected.extend(self._query_provider_ids(provider_tokens))
            except urllib.error.HTTPError as exc:
                if exc.code == 400 and len(batch) > 1:
                    log("Emby 批量 AnyProviderIdEquals 返回 400，自动降级为单 ID 核验")
                    for tid in batch:
                        try:
                            collected.extend(self._query_provider_ids([f"tmdb.{tid}"]))
                        except Exception as inner_exc:
                            log(f"Emby 单项核验失败 (tmdb.{tid})：{type(inner_exc).__name__}")
                else:
                    raise

        matched: dict[tuple[str, str], dict[str, Any]] = {}
        for item in collected:
            if not isinstance(item, dict):
                continue
            item_type = str(item.get("Type") or "").lower()
            media_type = "movie" if item_type == "movie" else ("tv" if item_type == "series" else "")
            if not media_type:
                continue
            provider_map = {str(k).lower(): str(v).strip() for k, v in (item.get("ProviderIds") or {}).items()}
            tmdb_id = provider_map.get("tmdb") or ""
            if not tmdb_id:
                continue
            key = (media_type, tmdb_id)
            existing = matched.get(key)
            if existing is None:
                matched[key] = item
                continue
            # 同库存在多版本时，优先保留未看完且规格更高的条目
            ex_played = bool((existing.get("UserData") or {}).get("Played"))
            cur_played = bool((item.get("UserData") or {}).get("Played"))
            if ex_played and not cur_played:
                matched[key] = item
            elif ex_played == cur_played:
                ex_bonus, _ = analyze_emby_quality(existing)
                cur_bonus, _ = analyze_emby_quality(item)
                if cur_bonus > ex_bonus:
                    matched[key] = item
        return matched


def fetch_douban_rexxar(collection_id: str, count: int, timeout: int) -> list[dict[str, Any]]:
    qs = urllib.parse.urlencode({"start": 0, "count": count})
    url = f"https://m.douban.com/rexxar/api/v2/subject_collection/{urllib.parse.quote(collection_id)}/items?{qs}"
    headers = {
        "Accept": "application/json",
        "Referer": "https://m.douban.com/",
        "User-Agent": MOBILE_UA,
    }
    data = http_get_json(url, headers=headers, timeout=timeout)
    items = (data or {}).get("subject_collection_items") or []
    return [
        it for it in items
        if isinstance(it, dict)
        and it.get("title")
        and str(it.get("type") or "").lower() in {"movie", "tv", ""}
    ]


def collect_candidates(
    tmdb: TmdbClient | None,
    min_year: int,
    min_rating: float,
    include_variety: bool,
    language: str,
    timeout: int,
    max_concurrency: int,
    mock_data: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """合并豆瓣实时热榜 + TMDB 每日飙升/流媒体新片候选池（含去重、低分与老片过滤）。"""
    if mock_data is not None:
        return list(mock_data.get("candidates") or [])

    today_str = dt.datetime.now(CST_TZ).strftime("%Y-%m-%d")
    merged: dict[tuple[str, str], dict[str, Any]] = {}

    def upsert_candidate(
        entry: dict[str, Any],
        source_tag: str,
        base_rank_score: float,
        douban_rating: float = 0.0,
    ) -> None:
        key = (entry["mediaType"], entry["tmdbId"])
        rel_date = entry.get("releaseDate") or ""
        rel_year = extract_release_year(rel_date)
        if rel_year > 0 and rel_year < min_year:
            return
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", rel_date) and rel_date > today_str:
            return
        existing = merged.get(key)
        if existing is None:
            merged[key] = {
                "entry": entry,
                "sources": {source_tag},
                "baseScore": base_rank_score,
                "doubanRating": douban_rating,
            }
        else:
            existing["sources"].add(source_tag)
            existing["baseScore"] = max(existing["baseScore"], base_rank_score)
            if douban_rating > existing["doubanRating"]:
                existing["doubanRating"] = douban_rating
            if not existing["entry"].get("backdropPath") and entry.get("backdropPath"):
                existing["entry"]["backdropPath"] = entry["backdropPath"]
            if not existing["entry"].get("description") and entry.get("description"):
                existing["entry"]["description"] = entry["description"]

    # 1. 拉取豆瓣实时榜单
    douban_collections = [
        ("tv_real_time_hotest", "tv", 18, "douban_tv_hot"),
        ("movie_hot_gaia", "movie", 16, "douban_movie_gaia"),
        ("movie_real_time_hotest", "movie", 12, "douban_movie_hot"),
        ("tv_animation", "tv", 12, "douban_anime"),
    ]
    douban_tasks: list[tuple[dict[str, Any], str, str, float]] = []
    for coll_id, default_type, count, source_tag in douban_collections:
        try:
            items = fetch_douban_rexxar(coll_id, count, timeout)
            log(f"豆瓣 {coll_id} 拉取 {len(items)} 条")
        except Exception as exc:
            log(f"豆瓣 {coll_id} 拉取失败（已降级跳过）：{type(exc).__name__}: {exc}")
            continue
        for idx, it in enumerate(items):
            year = extract_year(it)
            if year > 0 and year < min_year:
                continue
            if not include_variety and (is_pure_variety_show(it) or is_documentary(it)):
                continue
            d_rating = extract_douban_rating(it)
            if d_rating > 0 and d_rating < min_rating:
                continue
            rank_score = max(10.0, 50.0 - idx * 2.0)
            douban_tasks.append((it, default_type, source_tag, rank_score))

    # 2. 若 TMDB 可用，并发映射豆瓣条目并拉取 TMDB 飙升 + 流媒体新片
    if tmdb and tmdb.enabled():
        neg_cache: set[str] = set()

        def resolve_one(task: tuple[dict[str, Any], str, str, float]) -> tuple[dict[str, Any], str, float, float] | None:
            it, default_type, source_tag, rank_score = task
            raw_title = str(it.get("title") or "").strip()
            media_type = "movie" if str(it.get("type") or default_type).lower() == "movie" else "tv"
            base_title = strip_season_suffix(raw_title) if media_type == "tv" else raw_title
            year = extract_year(it)
            regions = extract_regions_from_subtitle(str(it.get("card_subtitle") or it.get("info") or ""))
            neg_key = f"{media_type}:{normalize_title(base_title)}:{year}:{','.join(sorted(regions))}"
            if neg_key in neg_cache:
                return None

            endpoint = "/search/movie" if media_type == "movie" else "/search/tv"
            try:
                resp = tmdb.get(endpoint, {"query": base_title, "language": language, "page": 1})
                results = list((resp or {}).get("results") or [])
                if not results and base_title != raw_title:
                    resp2 = tmdb.get(endpoint, {"query": raw_title, "language": language, "page": 1})
                    results = list((resp2 or {}).get("results") or [])
            except Exception as exc:
                log(f"TMDB 搜索失败 ({raw_title})：{type(exc).__name__}")
                return None

            best = pick_best_tmdb_candidate(results, raw_title, base_title, year, regions)
            if not best:
                neg_cache.add(neg_key)
                return None
            entry = format_tmdb_entry(best, media_type)
            if not entry:
                return None
            return entry, source_tag, rank_score, extract_douban_rating(it)

        with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, max_concurrency)) as pool:
            for result in pool.map(resolve_one, douban_tasks):
                if result:
                    upsert_candidate(*result)

        # TMDB 每日飙升 + 五大平台热门新剧/新片
        tmdb_feeds: list[tuple[str, dict[str, Any], str, str]] = [
            ("/trending/all/day", {"language": language, "page": 1}, "all", "tmdb_trending"),
            (
                "/discover/tv",
                {
                    "language": language,
                    "page": 1,
                    "with_networks": STREAMING_NETWORKS,
                    "sort_by": "popularity.desc",
                    "first_air_date.lte": today_str,
                    "vote_count.gte": 20,
                },
                "tv",
                "tmdb_streaming_tv",
            ),
            (
                "/discover/movie",
                {
                    "language": language,
                    "page": 1,
                    "watch_region": "US",
                    "with_watch_providers": STREAMING_PROVIDERS,
                    "sort_by": "popularity.desc",
                    "primary_release_date.lte": today_str,
                    "vote_count.gte": 30,
                },
                "movie",
                "tmdb_streaming_movie",
            ),
        ]
        for path, qparams, kind, source_tag in tmdb_feeds:
            try:
                data = tmdb.get(path, qparams)
                rows = list((data or {}).get("results") or [])
                log(f"TMDB {path} 拉取 {len(rows)} 条")
            except Exception as exc:
                log(f"TMDB {path} 拉取失败（已降级跳过）：{type(exc).__name__}: {exc}")
                continue
            for idx, cand in enumerate(rows[:20]):
                if not isinstance(cand, dict) or not cand.get("id"):
                    continue
                m_type = str(cand.get("media_type") or kind).lower() if kind == "all" else kind
                if m_type not in {"movie", "tv"}:
                    continue
                if not include_variety:
                    gids = set(cand.get("genre_ids") or [])
                    if gids & EXCLUDED_HERO_GENRES:
                        continue
                votes = int(cand.get("vote_count") or 0)
                avg = float(cand.get("vote_average") or 0.0)
                if votes >= 20 and avg > 0 and avg < min_rating:
                    continue
                entry = format_tmdb_entry(cand, m_type)
                if not entry:
                    continue
                rank_score = max(8.0, 48.0 - idx * 1.8)
                upsert_candidate(entry, source_tag, rank_score)
    else:
        log("未配置 TMDB 凭证，跳过 TMDB 飙升与映射步骤")

    return list(merged.values())


def score_verified_item(
    candidate: dict[str, Any],
    quality_bonus: int,
    backdrop_label: str,
    current_year: int,
) -> float:
    entry = candidate["entry"]
    score = float(candidate.get("baseScore") or 0.0)
    sources = candidate.get("sources") or set()
    has_douban = any(s.startswith("douban_") for s in sources)
    has_tmdb = any(s.startswith("tmdb_") for s in sources)
    if has_douban and has_tmdb:
        score += 15.0  # 双榜重合爆款加权
    d_rating = float(candidate.get("doubanRating") or 0.0)
    if d_rating >= 8.0:
        score += 10.0
    elif d_rating >= 7.0:
        score += 5.0
    rel_year = extract_release_year(entry.get("releaseDate") or "")
    if rel_year >= current_year:
        score += 8.0
    if backdrop_label == "textless":
        score += 8.0
    elif backdrop_label == "zh":
        score += 4.0
    score += float(quality_bonus)
    return round(score, 2)


def atomic_write_json(path_str: str, payload: Any) -> None:
    target = pathlib.Path(path_str)
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = target.with_name(target.name + ".tmp")
    content = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    tmp_path.write_text(content, encoding="utf-8")
    os.replace(tmp_path, target)


def run_curation(args: argparse.Namespace) -> int:
    env_map = load_env_file(args.env_file)
    emby_servers: list[dict[str, str]] = []
    primary_url = get_cfg(env_map, "EMBY_SERVER_URL")
    primary_key = get_cfg(env_map, "EMBY_API_KEY")
    primary_uid = get_cfg(env_map, "EMBY_USER_ID")
    primary_user = get_cfg(env_map, "EMBY_USERNAME")
    primary_pwd = os.environ.get("EMBY_PASSWORD", env_map.get("EMBY_PASSWORD", ""))
    if primary_url and (primary_key or primary_user):
        emby_servers.append({
            "name": get_cfg(env_map, "EMBY_SERVER_NAME", "primary"),
            "url": primary_url,
            "key": primary_key,
            "uid": primary_uid,
            "user": primary_user,
            "pwd": primary_pwd,
        })
    secondary_url = get_cfg(env_map, "EMBY_SECONDARY_SERVER_URL")
    secondary_key = get_cfg(env_map, "EMBY_SECONDARY_API_KEY")
    secondary_uid = get_cfg(env_map, "EMBY_SECONDARY_USER_ID")
    secondary_user = get_cfg(env_map, "EMBY_SECONDARY_USERNAME")
    secondary_pwd = os.environ.get("EMBY_SECONDARY_PASSWORD", env_map.get("EMBY_SECONDARY_PASSWORD", ""))
    if secondary_url and (secondary_key or secondary_user):
        emby_servers.append({
            "name": get_cfg(env_map, "EMBY_SECONDARY_SERVER_NAME", "secondary"),
            "url": secondary_url,
            "key": secondary_key,
            "uid": secondary_uid,
            "user": secondary_user,
            "pwd": secondary_pwd,
        })
    tmdb_key = get_cfg(env_map, "TMDB_API_KEY")
    tmdb_bearer = get_cfg(env_map, "TMDB_BEARER_TOKEN")
    language = get_cfg(env_map, "TMDB_LANGUAGE", "zh-CN")
    output_path = args.output or get_cfg(env_map, "OUTPUT_JSON_PATH", "./output/hero_curated.json")
    report_path = args.report or get_cfg(env_map, "REPORT_JSON_PATH", "")
    max_items = int(get_cfg(env_map, "HERO_MAX_ITEMS", "16"))
    current_year = dt.datetime.now(CST_TZ).year
    min_year = int(get_cfg(env_map, "HERO_MIN_YEAR", str(current_year - 1)))
    min_rating = float(get_cfg(env_map, "HERO_MIN_RATING", "6.0"))
    include_variety = get_cfg(env_map, "HERO_INCLUDE_VARIETY", "no").lower() == "yes"
    timeout = int(get_cfg(env_map, "REQUEST_TIMEOUT", "12"))
    max_concurrency = int(get_cfg(env_map, "MAX_CONCURRENCY", "5"))
    batch_size = int(get_cfg(env_map, "EMBY_BATCH_SIZE", "20"))

    mock_data: dict[str, Any] | None = None
    if args.mock_file:
        mock_data = json.loads(pathlib.Path(args.mock_file).read_text(encoding="utf-8"))
        # 统一 sources 为 set
        for cand in mock_data.get("candidates") or []:
            cand["sources"] = set(cand.get("sources") or [])

    tmdb = TmdbClient(tmdb_key, tmdb_bearer, language, timeout)
    candidates = collect_candidates(
        tmdb=tmdb,
        min_year=min_year,
        min_rating=min_rating,
        include_variety=include_variety,
        language=language,
        timeout=timeout,
        max_concurrency=max_concurrency,
        mock_data=mock_data,
    )
    log(f"合并去重候选池共 {len(candidates)} 部")
    if not candidates:
        log("候选池为空，跳过覆盖输出文件")
        return 1

    # 核验 Emby 现货（支持单服或主/备双服联合核验：任一服有货即入选，任一服已看即过滤，规格取高者）
    emby_matches: dict[tuple[str, str], dict[str, Any]] = {}
    played_keys: set[tuple[str, str]] = set()
    best_quality: dict[tuple[str, str], tuple[int, list[str]]] = {}
    if mock_data is not None:
        sample_episodes: dict[str, dict[str, Any] | None] = dict(mock_data.get("sampleEpisodes") or {})
        for row in mock_data.get("embyItems") or []:
            m_type = "movie" if str(row.get("Type") or "").lower() == "movie" else "tv"
            tid = str((row.get("ProviderIds") or {}).get("Tmdb") or (row.get("ProviderIds") or {}).get("tmdb") or "").strip()
            if not tid:
                continue
            key = (m_type, tid)
            emby_matches[key] = row
            if bool((row.get("UserData") or {}).get("Played")):
                played_keys.add(key)
            else:
                q_bonus, q_tags = analyze_emby_quality(row, sample_episodes.get(str(row.get("Id") or "")))
                if key not in best_quality or q_bonus > best_quality[key][0]:
                    best_quality[key] = (q_bonus, q_tags)
        log(f"[mock] 载入模拟 Emby 条目 {len(emby_matches)} 部")
    elif emby_servers:
        lookup_keys = [(c["entry"]["mediaType"], c["entry"]["tmdbId"]) for c in candidates]
        reachable_servers = 0
        for srv in emby_servers:
            client = EmbyClient(
                srv["url"],
                srv["key"],
                srv["uid"],
                timeout,
                batch_size=batch_size,
                name=srv["name"],
                username=srv.get("user", ""),
                password=srv.get("pwd", ""),
            )
            try:
                srv_matches = client.lookup_by_tmdb_ids(lookup_keys)
                reachable_servers += 1
                log(f"Emby [{srv['name']}] 现货命中 {len(srv_matches)} / {len(candidates)} 部")
            except Exception as exc:
                log(f"Emby [{srv['name']}] 查询失败（已跳过继续）：{type(exc).__name__}: {exc}")
                continue

            # 仅对命中的未看剧集补查首集视频流规格
            series_to_probe = [
                it for (m_type, _), it in srv_matches.items()
                if m_type == "tv" and not bool((it.get("UserData") or {}).get("Played")) and it.get("Id")
            ]
            srv_samples: dict[str, dict[str, Any] | None] = {}
            with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, max_concurrency)) as pool:
                futs = {pool.submit(client.fetch_first_episode_sample, str(s["Id"])): str(s["Id"]) for s in series_to_probe}
                for fut, sid in futs.items():
                    try:
                        srv_samples[sid] = fut.result()
                    except Exception:
                        srv_samples[sid] = None

            for key, item in srv_matches.items():
                emby_matches[key] = item
                if bool((item.get("UserData") or {}).get("Played")):
                    played_keys.add(key)
                    continue
                q_bonus, q_tags = analyze_emby_quality(item, srv_samples.get(str(item.get("Id") or "")))
                if key not in best_quality or q_bonus > best_quality[key][0]:
                    best_quality[key] = (q_bonus, q_tags)

        if reachable_servers == 0:
            log("所有配置的 Emby 服务器均不可达，终止并保留原输出文件")
            return 1
        log(f"Emby 联合去重总命中 {len(emby_matches)} / {len(candidates)} 部（覆盖 {reachable_servers}/{len(emby_servers)} 服）")
    elif args.dry_run:
        log("[dry-run] 未配置 EMBY_SERVER_URL/EMBY_API_KEY，跳过 Emby 现货过滤，仅预览候选池")
    else:
        log("缺少 EMBY_SERVER_URL 或 EMBY_API_KEY，终止执行（请检查 /etc/emby-curator.env）")
        return 2

    # 筛选真有现货且未看完的条目，并选取无字 16:9 剧照
    mock_images = (mock_data or {}).get("tmdbImages") or {}
    verified: list[dict[str, Any]] = []
    skipped_played = 0
    skipped_missing = 0

    for cand in candidates:
        entry = dict(cand["entry"])
        key = (entry["mediaType"], entry["tmdbId"])
        if mock_data is not None or emby_servers:
            if key not in emby_matches:
                skipped_missing += 1
                continue
            if key in played_keys:
                skipped_played += 1
                continue
            quality_bonus, quality_tags = best_quality.get(key, (0, []))
        else:
            quality_bonus, quality_tags = 0, []

        verified.append({
            "cand": cand,
            "entry": entry,
            "qualityBonus": quality_bonus,
            "qualityTags": quality_tags,
        })

    def fetch_and_score_backdrop(record: dict[str, Any]) -> dict[str, Any]:
        entry = record["entry"]
        img_key = f"{entry['mediaType']}:{entry['tmdbId']}"
        images_payload: dict[str, Any] | None = None
        if mock_data is not None:
            images_payload = mock_images.get(img_key)
        elif tmdb.enabled():
            try:
                images_payload = tmdb.get(
                    f"/{entry['mediaType']}/{entry['tmdbId']}/images",
                    {"include_image_language": "null,zh,en"},
                )
            except Exception as exc:
                log(f"TMDB /images 拉取失败 ({img_key})：{type(exc).__name__}")
        best_backdrop, label = select_best_backdrop(images_payload, entry.get("backdropPath") or "")
        entry["backdropPath"] = best_backdrop
        score = score_verified_item(record["cand"], record["qualityBonus"], label, current_year)
        return {
            "entry": entry,
            "score": score,
            "backdropLabel": label,
            "qualityTags": record["qualityTags"],
            "sources": sorted(record["cand"].get("sources") or []),
            "doubanRating": record["cand"].get("doubanRating") or 0.0,
        }

    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, max_concurrency)) as pool:
        enriched = list(pool.map(fetch_and_score_backdrop, verified))

    # 仅保留具备横版背景图的大屏条目
    enriched = [r for r in enriched if r["entry"].get("backdropPath")]
    enriched.sort(key=lambda r: (r["score"], float(r["entry"].get("rating") or 0.0)), reverse=True)
    selected = enriched[:max_items]

    log(
        f"过滤统计：现货未看={len(enriched)}，未入库跳过={skipped_missing}，已看完过滤={skipped_played}，输出精选={len(selected)}"
    )

    if not selected:
        log("过滤后无有效现货条目，保留原有效 JSON 文件不覆盖")
        return 1

    now_cst = dt.datetime.now(CST_TZ)
    # 严格输出 WWPlayer 契约 7 标准 10 字段
    payload = {
        "schemaVersion": 1,
        "generator": GENERATOR_VERSION,
        "generatedAt": now_cst.isoformat(timespec="seconds"),
        "expiresAt": (now_cst + dt.timedelta(hours=25)).isoformat(timespec="seconds"),
        "sourceCount": len(candidates),
        "verifiedInEmbyCount": len(enriched),
        "items": [r["entry"] for r in selected],
    }

    report = {
        "generatedAt": payload["generatedAt"],
        "dryRun": bool(args.dry_run),
        "sourceCount": len(candidates),
        "skippedMissing": skipped_missing,
        "skippedPlayed": skipped_played,
        "textlessCount": sum(1 for r in selected if r["backdropLabel"] == "textless"),
        "items": [
            {
                "mediaType": r["entry"]["mediaType"],
                "tmdbId": r["entry"]["tmdbId"],
                "title": r["entry"]["title"],
                "score": r["score"],
                "backdropLabel": r["backdropLabel"],
                "backdropPath": r["entry"]["backdropPath"],
                "qualityTags": r["qualityTags"],
                "sources": r["sources"],
                "doubanRating": r["doubanRating"],
                "tmdbRating": r["entry"]["rating"],
            }
            for r in selected
        ],
    }

    if args.dry_run and not args.write_in_dry_run:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        log("[dry-run] 预览完成（未写入正式文件）")
    else:
        atomic_write_json(output_path, payload)
        log(f"已原子写入策展 JSON：{output_path}（{len(selected)} 部）")
        if report_path:
            atomic_write_json(report_path, report)
            log(f"已原子写入策展报告：{report_path}")
    return 0


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="WWPlayer 大屏轮播 Emby 现货与无字剧照策展器 v3.0.0")
    parser.add_argument("--env-file", default="/etc/emby-curator.env", help="环境配置文件路径（默认 /etc/emby-curator.env）")
    parser.add_argument("--output", default="", help="输出 JSON 路径（覆盖 env 中 OUTPUT_JSON_PATH）")
    parser.add_argument("--report", default="", help="可选：输出质检报告 JSON 路径")
    parser.add_argument("--dry-run", action="store_true", help="试运行模式：打印预览 JSON，不覆盖正式输出文件")
    parser.add_argument("--write-in-dry-run", action="store_true", help="配合 --dry-run 将测试产物写入 --output 指定路径")
    parser.add_argument("--mock-file", default="", help="离线模拟测试输入 JSON（用于无凭证单元测试/dry-run）")
    return parser.parse_args(argv)


if __name__ == "__main__":
    raise SystemExit(run_curation(parse_args()))
