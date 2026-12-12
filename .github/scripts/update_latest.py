#!/usr/bin/env python3
"""Автообновление «Последнего видео» и новых серий. Только stdlib, без ключей и секретов.

Источник — публичный RSS канала YouTube. Скрипт пишет в data/:
  latest.json      — самое новое НЕ-Shorts видео канала
  new-videos.json  — не-Shorts видео, которых нет в статической сборке сайта (baseline.json),
                     с привязкой к игре (поле "game" = slug страницы /games/<slug>/)
  heartbeat.json   — обновляется раз в ~2 недели, чтобы в репозитории были коммиты
                     (GitHub отключает cron в репозитории без активности 60 дней)
Файл перезаписывается только если содержимое изменилось.

Запуск: python3 .github/scripts/update_latest.py  (из корня репозитория)
Используется также build.py (функции compute / fetch_feed).
Shorts определяются по <link rel="alternate" href=".../shorts/ID"> прямо в RSS (HEAD-запросы не нужны).
"""
import json, re, sys, time, urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

CHANNEL = "UC6ebMnEPBQTW48zJXIQD8YQ"
FEED = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL}"
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015",
      "m": "http://search.yahoo.com/mrss/"}
MAX_NEW = 100


def norm(s, keep_hash=False):
    # keep_hash: «Portal #2» не должно совпасть с алиасом «Portal 2» (номер серии ≠ номер части игры)
    return re.sub(r"[^a-zа-я0-9#]+" if keep_hash else r"[^a-zа-я0-9]+", "", s.lower().replace("ё", "е"))


def fetch_feed(timeout=20, tries=3):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(FEED, headers={"User-Agent": "Mozilla/5.0 (hazumihate-site updater)"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as ex:  # noqa
            last = ex
            time.sleep(3 * (i + 1))
    raise RuntimeError(f"не удалось получить RSS: {last}")


def parse_feed(xml_bytes):
    root = ET.fromstring(xml_bytes)
    out = []
    for en in root.findall("a:entry", NS):
        vid = en.findtext("yt:videoId", namespaces=NS)
        link = en.find("a:link[@rel='alternate']", NS)
        href = link.get("href") if link is not None else f"https://www.youtube.com/watch?v={vid}"
        out.append({
            "id": vid,
            "title": (en.findtext("a:title", namespaces=NS) or "").strip(),
            "url": f"https://www.youtube.com/watch?v={vid}",
            "published": en.findtext("a:published", namespaces=NS),
            "short": "/shorts/" in href,
        })
    return out


def episode_no(title):
    m = re.search(r"#\s*(\d+)", title) or re.search(r"(?:Часть|Серия|Эпизод|Part|Episode)\s*(\d+)", title, re.I)
    return int(m.group(1)) if m else None


def match_game(title, games_index):
    """Самый длинный алиас, содержащийся в нормализованном названии. None — игра не найдена."""
    t = norm(title, keep_hash=True)
    best, blen = None, 0
    for g in games_index:
        for al in g["aliases"]:
            if al in t and len(al) > blen:
                best, blen = g, len(al)
    return best["slug"] if best else None


def compute(entries, baseline_ids, games_index, existing_new):
    """-> (latest | None, new_videos list). Не-Shorts, свежие первыми."""
    vids = sorted((x for x in entries if not x["short"]), key=lambda x: x["published"], reverse=True)
    latest = None
    if vids:
        v = vids[0]
        latest = {"id": v["id"], "title": v["title"], "url": v["url"], "published": v["published"],
                  "thumbnail": f"https://i.ytimg.com/vi/{v['id']}/hqdefault.jpg"}
    feed_ids = {x["id"] for x in entries}
    oldest = min((x["published"] for x in entries), default=None)
    merged = {}
    # прежние записи: оставляем, если ещё не вошли в статическую сборку и не пропали из ленты
    # (пропали из окна ленты в 15 штук — нормально; пропали внутри окна — удалены/скрыты)
    for x in existing_new:
        if x["id"] in baseline_ids: continue
        if x["id"] not in feed_ids and oldest and x["published"] >= oldest: continue
        merged[x["id"]] = x
    for x in vids:
        if x["id"] in baseline_ids: continue
        merged[x["id"]] = {"id": x["id"], "title": x["title"], "url": x["url"], "published": x["published"]}
    out = []
    for x in merged.values():
        x = dict(x)
        x["game"] = match_game(x["title"], games_index)
        x["episode"] = episode_no(x["title"])
        out.append(x)
    out.sort(key=lambda x: x["published"], reverse=True)
    return latest, out[:MAX_NEW]


def dumps(o):
    return json.dumps(o, ensure_ascii=False, indent=1) + "\n"


def write_if_changed(path, text):
    if path.exists() and path.read_text(encoding="utf-8") == text:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return True


def main():
    root = Path(__file__).resolve().parents[2]
    d = root / "data"
    baseline = set(json.loads((d / "baseline.json").read_text(encoding="utf-8"))["ids"])
    gi = json.loads((d / "games-index.json").read_text(encoding="utf-8"))["games"]
    nv = d / "new-videos.json"
    existing = json.loads(nv.read_text(encoding="utf-8")).get("videos", []) if nv.exists() else []
    entries = parse_feed(fetch_feed())
    if not entries:
        print("RSS пуст — ничего не меняю"); return 0
    latest, new = compute(entries, baseline, gi, existing)
    changed = []
    if latest and write_if_changed(d / "latest.json", dumps(latest)): changed.append("latest.json")
    if write_if_changed(nv, dumps({"videos": new})): changed.append("new-videos.json")
    hb = d / "heartbeat.json"
    now = datetime.now(timezone.utc)
    stale = True
    if hb.exists():
        try:
            prev = datetime.fromisoformat(json.loads(hb.read_text())["updated"])
            stale = (now - prev).days >= 14
        except Exception: pass
    if stale:
        hb.write_text(dumps({"updated": now.replace(microsecond=0).isoformat()}), encoding="utf-8")
        changed.append("heartbeat.json")
    nonshort = sum(1 for e in entries if not e["short"])
    print(f"RSS: {len(entries)} записей, не-Shorts {nonshort}; latest={latest and latest['id']}; новых вне сборки: {len(new)}; изменено: {changed or 'ничего'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
