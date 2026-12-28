#!/usr/bin/env python3
"""Ajoute à wemby_data.json le détail des contres tiré de NBA.com.

    pip install -r scripts/requirements.txt
    python scripts/update_wemby_data.py                    # contres, duels, courbes, puis les vidéos de 15 matchs
    python scripts/update_wemby_data.py --videos-seules    # seulement les vidéos YouTube et timecodes.json
    python scripts/update_wemby_data.py --max-videos 0     # sans YouTube

À lancer depuis votre ordinateur : stats.nba.com ne répond pas aux serveurs de GitHub, AWS ou Google.
yt-dlp ne lit que la fiche des vidéos (titre, chaîne, chapitres) : rien n'est téléchargé.
Les données restent soumises aux conditions d'utilisation de NBA.com et de YouTube (voir README.md).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import re
import subprocess
import time
import unicodedata
from datetime import date as Day, datetime, timezone
from pathlib import Path
from urllib.parse import quote_plus

FILE = Path(__file__).resolve().parent.parent / "public" / "data" / "wemby_data.json"
WEMBY = 1641705
RIVALS = {"Chet Holmgren": 1631096, "Nikola Jokić": 203999, "Alperen Sengun": 1630578, "Joel Embiid": 203954, "Rudy Gobert": 203497}
# Comparateur historique : identifiant NBA.com et première saison
LEGENDS = {"Hakeem Olajuwon": (165, 1984), "Dikembe Mutombo": (87, 1991), "Manute Bol": (76195, 1985), "Rudy Gobert": (203497, 2013)}
RACE = 250
MILESTONES = (1, 100, 250, 500, 700)
TIMECODES = Path(__file__).resolve().parent / "timecodes.json"
LEAD = 5  # secondes avant le contre
NBA_CHANNEL = "UCWJ2lWNubArHWmf3FIHbfcQ"
SPURS_CHANNEL = "UCEZHE-0CoHqeL1LGFa2EmQw"
# Sources vidéo, dans l'ordre d'enregistrement : chaînes officielles acceptées (la première est préférée) et recherches.
# Seules ces chaînes sont retenues : les reprises de particuliers sont souvent retirées et non autorisées.
REGIONS = {
    "europe": (["UCbOixsLe8WLQXiIHTUTMAeQ", SPURS_CHANNEL], ["San Antonio Spurs vs {team} NBA Europe {day}", "San Antonio Spurs highlights {team} {day}"]),
    "fr": (["UCAbK-X3uoh2v9ytK4K0J3_Q", "UCcMGbm0EYWh1SZZ8MsM75tw"], ["Victor Wembanyama Prime Video Sport France {team}", "San Antonio Spurs vs {team} beIN SPORTS France"]),
    "es": (["UCaAliIxQQlrKfrkYucaScYw", "UCBz61I_nJpOPmPVhVQqtyMQ", "UC08mnbiC4FykqpHqbEWgFcg"], ["Victor Wembanyama NBA en Español {team}"]),
    "br": (["UCsiCOcr5SZAWlJMfcw9P__w"], ["Victor Wembanyama NBA Brasil {team}"]),
    "jp": (["UCPVpbXIiIDwDKVvu68-Vb-A"], ["ビクター・ウェンバンヤマ NBA Japan {ja}"]),
    "asia": ([SPURS_CHANNEL], ["Victor Wembanyama 盖帽 {team}", "San Antonio Spurs highlights {team} {day}"]),
}
JA = {
    "ATL": "ホークス", "BOS": "セルティックス", "BKN": "ネッツ", "CHA": "ホーネッツ", "CHI": "ブルズ", "CLE": "キャバリアーズ", "DAL": "マーベリックス", "DEN": "ナゲッツ",
    "DET": "ピストンズ", "GSW": "ウォリアーズ", "HOU": "ロケッツ", "IND": "ペイサーズ", "LAC": "クリッパーズ", "LAL": "レイカーズ", "MEM": "グリズリーズ", "MIA": "ヒート",
    "MIL": "バックス", "MIN": "ティンバーウルブズ", "NOP": "ペリカンズ", "NYK": "ニックス", "OKC": "サンダー", "ORL": "マジック", "PHI": "シクサーズ", "PHX": "サンズ",
    "POR": "ブレイザーズ", "SAC": "キングス", "TOR": "ラプターズ", "UTA": "ジャズ", "WAS": "ウィザーズ",
}
SHORTEST, LONGEST = 90, 1300  # secondes : ni formats courts, ni podcasts
NICKS = {"POR": ["blazers"], "PHI": ["76ers", "sixers"], "CLE": ["cavaliers", "cavs"], "DAL": ["mavericks", "mavs"], "MIN": ["timberwolves", "wolves"], "OKC": ["thunder", "okc"]}
MONTHS = "January February March April May June July August September October November December".split()
ALIASES = {
    "mowagner": "moritzwagner", "herbjones": "herbertjones", "stephcurry": "stephencurry", "ronholland": "ronaldholland",
    "alexandresarr": "alexsarr", "nicolasclaxton": "nicclaxton", "carltoncarrington": "bubcarrington",
    "gregoryjackson": "ggjackson", "kenyonmartin": "kjmartin", "hansenyang": "yanghansen", "camjohnson": "cameronjohnson",
    "cameronthomas": "camthomas", "cameronwhitmore": "camwhitmore", "egordmin": "egordemin",
}
ONE_PER_LINE = {"schedule", "seasons", "victims", "untouchables", "games", "blocks", "leagueProfiles", "clips", "careerHighGames", "rivals", "milestones"}


# --- fonctions pures, testées dans tests/test_update_wemby_data.py ---------------------------------


def key(name: str) -> str:
    name = re.sub(r"\s+(Jr\.?|Sr\.?|II|III|IV)$", "", name.strip())
    k = re.sub("[^a-z]", "", unicodedata.normalize("NFD", name).encode("ascii", "ignore").decode().lower())
    return ALIASES.get(k, k)


def seconds(clock: str) -> int:
    """« PT08M30.00S » → 510"""
    m = re.match(r"PT(\d+)M([\d.]+)S", clock)
    if not m:
        raise ValueError(f"chrono illisible : {clock!r}")
    return int(m[1]) * 60 + int(float(m[2]))


def zone(x: int, y: int, three: bool) -> int:
    if three:
        return 3
    if math.hypot(x, y) <= 44:
        return 0
    return 1 if abs(x) <= 80 and y <= 138 else 2


def season_name(year: int) -> str:
    return f"{year}-{(year + 1) % 100:02d}"


def real_places(data: dict) -> list[tuple[int, int, bool]]:
    """Positions enregistrées par la NBA : (x, y, 3 points)."""
    return [(c["x"], c["y"], c["shotType"] == "3PT") for c in data["clips"] if c["x"] is not None and not c.get("estimated")]


def estimate(places: list[tuple[int, int, bool]], three: bool, feet: int | None, seed: str, close: int = 40) -> dict:
    """Position plausible d'un contre dont la NBA ne donne pas les coordonnées, toujours la même pour un `seed` donné.

    L'angle vient d'un vrai contre du même type, tiré à une distance voisine. La distance publiée (`feet`) est respectée ;
    sans elle, le point reprend un vrai tir pris à moins de `close` dixièmes de pied. `estimated` le signale au site :
    « angle » si la distance est connue, « place » si rien ne l'est.
    """
    n = int(hashlib.sha256(seed.encode()).hexdigest(), 16)
    pick = lambda pool: pool[n % len(pool)]  # noqa: E731
    pool = [p for p in places if p[2] == three and p[1] < 290]
    if feet is None:
        x, y, _ = pick(pool if three else [p for p in pool if math.hypot(p[0], p[1]) <= close - 6])
        if not three:  # léger décalage : deux contres ne se superposent pas
            x, y = x + (n >> 32) % 9 - 4, y + (n >> 64) % 9 - 4
        return {"x": x, "y": y, "zone": zone(x, y, three), "estimated": "place"}
    r = 10 * feet
    near_by = sorted(pool, key=lambda p: (abs(math.hypot(p[0], p[1]) - r), p))[:12 if three else 25]
    x, y, _ = pick(near_by)
    far = math.hypot(x, y) or 1
    x, y = round(x * r / far), round(y * r / far)
    if three and r < 238 and abs(x) < 220:  # sous 7,24 m, un tir à 3 points part forcément d'un coin
        x = (-1 if x < 0 else 1) * min(r, 222)
        y = round(math.sqrt(r * r - x * x))
    return {"x": x, "y": y, "zone": zone(x, y, three), "estimated": "angle"}


def number(v) -> int:
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return 0


def parse_blocks(rows: list[dict], zones: dict[int, str] | None = None) -> list[dict]:
    """Contres de Wembanyama dans un PlayByPlayV3 (liste de lignes, dans l'ordre du match).

    Le contre et le tir manqué partagent le même actionNumber. `zones` vient de ShotChartDetail
    (actionNumber → SHOT_ZONE_BASIC) et décide des tirs à 3 points : « Above the Break 3 », « Left Corner 3 »…
    """
    shots = {number(r["actionNumber"]): r for r in rows if number(r.get("isFieldGoal")) == 1}
    home = away = 0
    out = []
    for r in rows:
        if str(r.get("scoreHome") or "").strip() not in ("", "nan"):
            home, away = number(r["scoreHome"]), number(r["scoreAway"])
        if number(r.get("personId")) != WEMBY or "BLOCK" not in str(r.get("description")):
            continue
        shot = shots.get(number(r["actionNumber"]))
        if shot is None:
            raise ValueError(f"contre sans tir associé, action {r['actionNumber']}")
        # shotValue n'existe pas dans les anciens fichiers : la description le dit aussi.
        value = shot.get("shotValue")
        three = number(value) == 3 if value not in (None, "") else "3PT" in str(shot["description"])
        area = (zones or {}).get(number(r["actionNumber"]), "")
        if area and area != "Backcourt":  # un tir de son propre camp vaut 3 points sans porter de « 3 »
            three = "3" in area
        x, y, period, secs = number(shot["xLegacy"]), number(shot["yLegacy"]), number(r["period"]), seconds(r["clock"])
        # 0,0 signifie « position non enregistrée » (claquettes, rebonds offensifs)
        place = {"x": None, "y": None, "zone": 3 if three else None} if x == y == 0 else {"x": x, "y": y, "zone": zone(x, y, three)}
        out.append({
            "eventId": number(r["actionNumber"]), "period": period, "secs": secs, **place,
            "victimId": number(shot["personId"]), "clutch": int(period >= 4 and secs <= 300 and abs(home - away) <= 5),
        })
    return out


def blocked_by(rows: list[dict], player_id: int) -> int:
    """Contres de ce joueur sur un tir de Wembanyama."""
    mine = {number(r["actionNumber"]) for r in rows if number(r.get("isFieldGoal")) == 1 and number(r.get("personId")) == WEMBY}
    return sum(number(r.get("personId")) == player_id and "BLOCK" in str(r.get("description")) and number(r["actionNumber"]) in mine for r in rows)


def us_date(iso: str) -> str:
    y, m, d = map(int, iso.split("-"))
    return f"{MONTHS[m - 1]} {d}, {y}"


def urls(clip: dict) -> dict:
    query = f"Victor Wembanyama block {clip['victimName']} {us_date(clip['date'])}"
    return {
        "fallbackSearchUrl": f"https://www.youtube.com/results?search_query={quote_plus(query)}",
        "nbaPlayByPlayUrl": f"https://www.nba.com/game/{clip['gameId']}/play-by-play" if clip["gameId"] else None,
    }


def make_clip(data: dict, i: int, old: dict | None = None) -> dict:
    b = data["blocks"][i]
    g = data["games"][b[0]]
    clip = {
        "gameId": None, "eventId": None, "date": g[0], "opponent": g[1], "season": season_name(g[3]), "quarter": b[1], "clock": f"{b[2] // 60}:{b[2] % 60:02d}",
        "victimName": data["victims"][b[6]]["nom"], "shotType": "3PT" if b[5] == 3 else "2PT", "x": b[3], "y": b[4], "youtubeId": None, "startTime": None,
    }
    for k in ("gameId", "eventId", "youtubeId", "startTime"):
        if old and old.get(k) is not None:
            clip[k] = old[k]
    if old and old.get("estimated") and (old["x"], old["y"]) == (b[3], b[4]):
        clip["estimated"] = old["estimated"]
    return {**clip, **urls(clip)}


# --- YouTube ---


def pick_videos(results: list[dict], date: str) -> list[dict]:
    """Résumés de la chaîne officielle NBA pour ce jour précis, le format court d'abord."""
    ok = [
        v for v in results
        if v and (v.get("channel_id") == NBA_CHANNEL or v.get("uploader_id") == "@NBA")
        and us_date(date).lower() in str(v.get("title")).lower() and "full game highlights" in str(v.get("title")).lower() and "spurs" in str(v.get("title")).lower()
    ]
    return sorted(ok, key=lambda v: str(v["title"]).upper().startswith("EXTENDED"))


def named_teams(title: str, teams: dict[str, str]) -> set[str]:
    """Adversaires des Spurs cités dans un titre, en alphabet latin ou en japonais."""
    text = unicodedata.normalize("NFKC", title).lower()
    words = lambda c: [*NICKS.get(c, [teams[c].split()[-1].lower()]), JA[c]]  # noqa: E731
    return {c for c in teams if c in JA and any(re.search(rf"\b{re.escape(w)}\b", text) if w.isascii() else w in text for w in words(c))}


def about(title: str, opponent: str, teams: dict[str, str]) -> bool:
    """Titre qui cite les Spurs ou Wembanyama, et aucun autre adversaire que celui du match."""
    text = unicodedata.normalize("NFKC", title).lower()
    named = named_teams(title, teams)
    return bool(re.search(r"spurs|san antonio|wemb|ウェンバン|ウェンビ|スパーズ|文班|马刺|馬刺", text)) and (not named or opponent in named)


def near(stamp: float | None, date: str, today: Day) -> bool:
    """Date approchée des listes YouTube (« il y a 2 mois ») : la vidéo peut-elle dater des trois jours qui suivent le match ?"""
    if not stamp:
        return True
    approx, game = datetime.fromtimestamp(stamp, timezone.utc).date(), Day.fromisoformat(date)
    slack = 370 if (today - approx).days >= 360 else 32
    return (game - approx).days <= 3 and (approx - game).days <= slack + 3


def fits(title: str, opponent: str, uploaded: str, date: str, teams: dict[str, str], alone: bool) -> bool:
    """La vidéo parle-t-elle de ce match ? Date de mise en ligne, puis équipes citées dans le titre.

    `alone` : aucun autre match des Spurs la veille ni le lendemain. Sans adversaire cité, il faut que ce soit le cas.
    """
    days = (datetime.strptime(uploaded, "%Y%m%d").date() - Day.fromisoformat(date)).days
    if not 0 <= days <= 3 or not about(title, opponent, teams):
        return False
    return bool(named_teams(title, teams)) or (alone and days <= 1)


def source_of(video: dict | None, name: str) -> dict | None:
    return next((s for s in (video or {}).get("videoSources", []) if s["source"] == name), None)


def clip_key(c: dict) -> str:
    """Identifiant NBA du contre ; à défaut, son instant dans le match."""
    return f"{c['gameId']}-{c['eventId']}" if c["eventId"] is not None else f"q{c['quarter']}-{c['clock']}"


def plain(text: str) -> str:
    return re.sub("[^a-z0-9 ]", " ", unicodedata.normalize("NFD", text).encode("ascii", "ignore").decode().lower())


def match_chapters(chapters: list[dict] | None, clips: list[dict]) -> dict[int, int]:
    """Position du clip dans `clips` → début du chapitre, en secondes.

    Un chapitre compte s'il parle d'un contre de Wembanyama. La victime nommée fait foi ; sans aucun nom,
    l'ordre du match sert seulement quand il y a autant de chapitres que de contres.
    """
    found = [c for c in chapters or [] if re.search(r"\b(block|blocks|blocked|blk|rejects?|rejection|swats?|tapon|tapones|tocos?)\b", plain(c["title"])) and re.search(r"\b(wemby|wembanyama)\b", plain(c["title"]))]
    surname = lambda c: plain(re.sub(r"\s+(Jr\.?|Sr\.?|II|III|IV)$", "", c["victimName"])).split()[-1]  # noqa: E731
    out: dict[int, int] = {}
    named = False
    for ch in found:
        words = plain(ch["title"]).split()
        if any(surname(c) in words for c in clips):
            named = True
            i = next((i for i, c in enumerate(clips) if i not in out and surname(c) in words), None)
            if i is not None:
                out[i] = int(ch["start_time"])
    if not named and len(found) == len(clips):
        out = {i: int(ch["start_time"]) for i, ch in enumerate(found)}
    return out


def apply_videos(data: dict, codes: dict) -> None:
    """Reporte sur chaque clip la vidéo us_global du match et, dans chaque source, le départ des contres repérés.

    timecodes.json complète : « contre » vaut pour us_global, « sources » pour les autres, ex. {"contre": 42, "sources": {"fr": 51}}.
    """
    by_date: dict[str, list[dict]] = {}
    for c in data["clips"]:
        by_date.setdefault(c["date"], []).append(c)
    for date, clips in by_date.items():
        clips.sort(key=lambda c: (c["quarter"], -int(c["clock"].split(":")[0]) * 60 - int(c["clock"].split(":")[1])))
        v = data["videos"].get(date) or {}
        for s in v.get("videoSources", []):
            starts = {clip_key(clips[i]): max(0, start - LEAD) for i, start in match_chapters(s.get("chapters"), clips).items()}
            for c in clips:
                by_hand = (codes.get(clip_key(c)) or {}).get("sources", {}).get(s["source"])
                if by_hand is not None:
                    starts[clip_key(c)] = max(0, int(by_hand) - LEAD)
            s.pop("starts", None)
            if starts:
                s["starts"] = starts
        main = source_of(v, "us_global") or {}
        for c in clips:
            c["youtubeId"], c["startTime"] = main.get("youtubeId"), main.get("starts", {}).get(clip_key(c))
            code = codes.get(clip_key(c)) or {}
            if "contre" in code:
                c["youtubeId"], c["startTime"] = code.get("youtubeId") or c["youtubeId"], max(0, int(code["contre"]) - LEAD)


def derive(data: dict) -> None:
    """Compteurs et listes tirés de blocks et de games."""
    games, blocks = data["games"], data["blocks"]
    by_season: dict[str, int] = {}
    for b in blocks:
        s = str(games[b[0]][3])
        by_season[s] = by_season.get(s, 0) + (b[5] == 3)
    data["threePointBlocks"] = {"total": sum(by_season.values()), "parSaison": by_season, "jusquAu": max(games[b[0]][0] for b in blocks)}
    top = sorted(range(len(games)), key=lambda i: (-games[i][2], games[i][0]))[:5]
    data["careerHighGames"] = [
        {"date": games[i][0], "opponent": games[i][1], "blocks": games[i][2], "season": games[i][3], "clips": [k for k, b in enumerate(blocks) if b[0] == i]}
        for i in top
    ]
    data["milestones"] = milestones(data)


def milestones(data: dict) -> list[dict]:
    out, before = [], 0
    for gi, g in enumerate(data["games"]):
        for n in MILESTONES:
            if before < n <= before + g[2]:
                order = sorted((k for k, b in enumerate(data["blocks"]) if b[0] == gi), key=lambda k: (data["blocks"][k][1], -data["blocks"][k][2]))
                k = order[n - before - 1] if order else None
                c = data["clips"][k] if order else {}
                video = source_of((data.get("videos") or {}).get(g[0]), "us_global") or {}
                out.append({
                    "n": n, "date": g[0], "opponent": g[1], "victimName": c.get("victimName"), "clip": k,
                    "youtubeId": c.get("youtubeId") or video.get("youtubeId"), "startTime": c.get("startTime"),
                })
        before += g[2]
    return out


def race_line(name: str, logs: list[list[dict]], limit: int = RACE) -> dict:
    """Contres de chacun des premiers matchs de carrière."""
    games = [g["blk"] for season in logs for g in sorted(season, key=lambda g: (g["date"], g["gameId"]))]
    if len(games) < limit:
        raise ValueError(f"{name} : {len(games)} matchs reçus au lieu de {limit}")
    return {"nom": name, "parMatch": games[:limit]}


def merge(data: dict, season: int, log: list[dict], detail: dict[str, list[dict]], names: dict[int, str]) -> None:
    """Remplace la saison en cours par le détail complet. Lève une erreur au moindre écart, sans rien modifier à moitié."""
    log = sorted(log, key=lambda g: (g["date"], g["gameId"]))
    for g in log:
        found = len(detail.get(g["gameId"], []))
        if found != g["blk"]:
            raise ValueError(f"{g['date']} {g['opponent']} : {found} contres dans le play-by-play, {g['blk']} dans la feuille de match")
    before = next((s for s in data["seasons"] if s["annee"] == season), None)
    total = sum(g["blk"] for g in log)
    if before and (len(log) < before["matchs"] or total < before["contres"]):
        raise ValueError(f"régression : {len(log)} matchs et {total} contres reçus, {before['matchs']} et {before['contres']} déjà publiés")

    kept_games = [g for g in data["games"] if g[3] != season]
    kept = [i for i, b in enumerate(data["blocks"]) if data["games"][b[0]][3] != season]
    data.setdefault("videos", {})
    old = {(c["date"], c["quarter"], c["clock"], key(c["victimName"])): c for c in data["clips"]}
    blocks, clips = [data["blocks"][i] for i in kept], [data["clips"][i] for i in kept]
    index = {key(v["nom"]): i for i, v in enumerate(data["victims"])}
    known = {key(u["nom"]): u for u in data["untouchables"]}
    teams = {key(p["name"]): p for p in data["leagueProfiles"]}
    east = set("ATL BOS BKN CHA CHI CLE DET IND MIA MIL NYK ORL PHI TOR WAS".split())
    data["games"] = kept_games + [[g["date"], g["opponent"], g["blk"], season] for g in log]
    data["blocks"], data["clips"] = blocks, clips
    ids, places = [], real_places(data)
    for n, g in enumerate(log):
        for b in detail.get(g["gameId"], []):
            name = names.get(b["victimId"])
            if not name:
                raise ValueError(f"joueur inconnu : {b['victimId']}")
            if b["x"] is None:
                b = {**b, **estimate(places, b["zone"] == 3, None, f"{g['date']} {b['period']} {b['secs']}")}
            k = key(name)
            if k not in index:
                p, u = teams.get(k, {}), known.get(k, {})
                team = p.get("team") or u.get("equipe") or g["opponent"]
                pos = {"PG": "G", "SG": "G", "SF": "F", "PF": "F", "C": "C"}.get(p.get("pos") or u.get("poste"), "F")
                index[k] = len(data["victims"])
                data["victims"].append({"id": index[k], "nom": u.get("nom") or p.get("name") or name, "poste": pos, "equipe": team, "conf": "Est" if team in east else "Ouest", "total": 0, "c2026": 0})
            blocks.append([len(kept_games) + n, b["period"], b["secs"], b["x"], b["y"], b["zone"], index[k], b["clutch"]])
            ids.append((g["gameId"], b["eventId"], b.get("estimated")))
    for i in range(len(clips), len(blocks)):
        clip = make_clip(data, i)
        clip = make_clip(data, i, old.get((clip["date"], clip["quarter"], clip["clock"], key(clip["victimName"]))))
        clip["gameId"], clip["eventId"], estimated = ids[i - len(kept)]
        clip.pop("estimated", None)
        if estimated:
            clip["estimated"] = estimated
        clip.update(urls(clip))
        clips.append(clip)

    for v in data["victims"]:
        v["total"] = v["c2026"] = 0
    for b in blocks:
        data["victims"][b[6]]["total"] += 1
    totals = {key(v["nom"]): v["total"] for v in data["victims"] if v["total"]}
    data["untouchables"] = [u for u in data["untouchables"] if key(u["nom"]) not in totals]
    for p in data["leagueProfiles"]:
        p["h2hBlocks"] = totals.get(key(p["name"]), 0)
    data["quarters2026"] = [0, 0, 0, 0]
    data["affrontes"] = len(totals) + sum(u["statut"] != "J" for u in data["untouchables"])

    s = lambda k: sum(g[k] for g in log)  # noqa: E731
    line = {
        "season": season_name(season), "annee": season, "matchs": len(log), "contres": total, "pts": round(s("pts") / len(log), 1), "reb": round(s("reb") / len(log), 1),
        "ast": round(s("ast") / len(log), 1), "int": round(s("stl") / len(log), 1), "fg": round(100 * s("fgm") / s("fga"), 1), "tp": round(100 * s("fg3m") / max(1, s("fg3a")), 1),
    }
    data["seasons"] = [x for x in data["seasons"] if x["annee"] != season] + [line]
    last = log[-1]["date"]
    data["meta"].update({"currentSeasonBPG": round(total / len(log), 2), "dernierMatch": last, "victimesAu": last, "statsAu": max(last, data["meta"]["statsAu"])})


def rival_season(mine: list[dict], his: list[dict], season: int, against: dict[str, int] | None = None) -> dict | None:
    """Matchs de la saison joués par les deux, l'un contre l'autre."""
    other = {g["gameId"]: g for g in his}
    common = [(g, other[g["gameId"]]) for g in mine if g["gameId"] in other]
    if not common:
        return None
    line = lambda k: [sum(p[k][f] for p in common) for f in ("pts", "reb", "blk")]  # noqa: E731
    return {"annee": season, "matchs": len(common), "victoires": sum(g["win"] for g, _ in common), "wemby": line(0), "rival": line(1), "contresSubis": sum((against or {}).get(g["gameId"], 0) for g, _ in common)}


def dumps(data: dict) -> str:
    j = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))  # noqa: E731
    parts = [f"{j(k)}:[\n" + ",\n".join(map(j, v)) + "\n]" if k in ONE_PER_LINE else f"{j(k)}:{j(v)}" for k, v in data.items()]
    return "{\n" + ",\n".join(parts) + "\n}\n"


# --- accès à NBA.com et à YouTube -----------------------------------------------------------------------


class Nba:
    def __init__(self, pause: float):
        self.pause = pause

    def call(self, factory):
        for attempt in range(1, 5):
            time.sleep(self.pause * attempt)
            try:
                return factory()
            except Exception as e:  # nba_api laisse remonter des erreurs réseau et JSON variées
                if attempt == 4:
                    raise RuntimeError(f"NBA.com ne répond pas : {e}") from e
                print(f"  nouvelle tentative ({type(e).__name__})")

    def log(self, player_id: int, season: str) -> list[dict]:
        from nba_api.stats.endpoints import playergamelog

        df = self.call(lambda: playergamelog.PlayerGameLog(player_id=player_id, season=season, season_type_all_star="Regular Season", timeout=60)).get_data_frames()[0]
        rows = []
        for r in df.to_dict("records"):
            rows.append({
                "gameId": str(r["Game_ID"]), "date": datetime.strptime(r["GAME_DATE"].title(), "%b %d, %Y").strftime("%Y-%m-%d"),
                "opponent": r["MATCHUP"].split()[-1], "win": int(r["WL"] == "W"),
                **{k: number(r[k.upper()]) for k in ("pts", "reb", "ast", "stl", "blk", "fgm", "fga", "fg3m", "fg3a")},
            })
        return rows

    def plays(self, game_id: str) -> list[dict]:
        from nba_api.stats.endpoints import playbyplayv3

        df = self.call(lambda: playbyplayv3.PlayByPlayV3(game_id=game_id, timeout=60)).play_by_play.get_data_frame()
        return df.sort_values("actionId").to_dict("records")

    def zones(self, game_id: str, season: str) -> dict[int, str]:
        from nba_api.stats.endpoints import shotchartdetail

        df = self.call(lambda: shotchartdetail.ShotChartDetail(
            team_id=0, player_id=0, game_id_nullable=game_id, season_nullable=season, context_measure_simple="FGA", timeout=60,
        )).get_data_frames()[0]
        return {number(r["GAME_EVENT_ID"]): r["SHOT_ZONE_BASIC"] for r in df.to_dict("records")}


class Refused(Exception):
    """YouTube demande de prouver qu'on n'est pas un robot, ou limite le débit : on s'arrête, sans insister."""


class Silent:
    def debug(self, _): pass
    def warning(self, _): pass
    def error(self, _): pass


class YouTube:
    """Fiches des vidéos seulement (yt-dlp, download=False)."""

    def __init__(self, pause: float):
        import yt_dlp

        self.error, self.pause = (yt_dlp.utils.DownloadError, Refused), pause
        base = {"quiet": True, "no_warnings": True, "skip_download": True, "noprogress": True, "logger": Silent()}
        self.flat = yt_dlp.YoutubeDL({**base, "extract_flat": "in_playlist", "playlistend": 40, "extractor_args": {"youtubetab": {"approximate_date": [""]}}})
        self.full = yt_dlp.YoutubeDL(base)

        self.seen: dict[str, dict | None] = {}
        self.pages: dict[tuple[str, str], list[dict]] = {}

    def search(self, query: str) -> list[dict]:
        time.sleep(self.pause)
        return [v for v in self.flat.extract_info(f"ytsearch12:{query}", download=False).get("entries") or [] if v]

    def channel(self, channel_id: str, words: str) -> list[dict]:
        if (channel_id, words) not in self.pages:
            time.sleep(self.pause)
            page = self.flat.extract_info(f"https://www.youtube.com/channel/{channel_id}/search?query={quote_plus(words)}", download=False)
            self.pages[channel_id, words] = [v for v in page.get("entries") or [] if v]
        return self.pages[channel_id, words]

    def info(self, video_id: str) -> dict | None:
        """Fiche complète ; None si la vidéo est illisible ou interdite hors de YouTube."""
        if video_id not in self.seen:
            time.sleep(self.pause)
            try:
                i = self.full.extract_info(f"https://www.youtube.com/watch?v={video_id}", download=False)
                self.seen[video_id] = None if i.get("playable_in_embed") is False else i
            except self.error as e:
                if re.search(r"not a bot|429|too many requests|rate.limit", str(e), re.I):
                    raise Refused("YouTube refuse les demandes automatiques pour le moment") from e
                print(f"  {video_id} illisible ({str(e)[:90]})")
                self.seen[video_id] = None
        return self.seen[video_id]

    @staticmethod
    def entry(source: str, info: dict) -> dict:
        chapters = [{"title": c["title"], "start_time": c["start_time"]} for c in info.get("chapters") or []]
        return {"source": source, "youtubeId": info["id"], "channel": info.get("channel") or "", "title": info["title"], **({"chapters": chapters} if chapters else {})}

    def highlights(self, team: str, date: str) -> dict | None:
        """us_global : résumé complet de la chaîne NBA, daté dans son titre."""
        for v in pick_videos(self.search(f"San Antonio Spurs vs {team} Full Game Highlights {us_date(date)} NBA"), date):
            info = self.info(v["id"])
            if info:
                return self.entry("us_global", info)
        return None

    def regional(self, source: str, opponent: str, date: str, teams: dict[str, str], alone: bool) -> dict | None:
        """D'abord la recherche interne de chaque chaîne, plus complète, puis la recherche générale de YouTube."""
        channels, queries = REGIONS[source]
        today = datetime.now(timezone.utc).date()
        words = f"スパーズ {JA[opponent]}" if source == "jp" else f"Spurs {NICKS.get(opponent, [teams[opponent].split()[-1]])[0]}"
        searches = [lambda c=c: self.channel(c, words) for c in channels]
        searches += [lambda q=q: self.search(q.format(team=teams[opponent], day=us_date(date), ja=JA[opponent])) for q in queries]
        for search in searches:
            found = [v for v in search() if v.get("channel_id") in channels and SHORTEST <= (v.get("duration") or 0) <= LONGEST and about(v.get("title") or "", opponent, teams) and near(v.get("timestamp"), date, today)]
            found.sort(key=lambda v: (not named_teams(v["title"], teams), channels.index(v["channel_id"])))
            for v in found[:6]:
                info = self.info(v["id"])
                # Le titre de la recherche peut être traduit par YouTube : on lit les deux.
                if info and info.get("upload_date") and fits(f"{info['title']} {v.get('title')}", opponent, info["upload_date"], date, teams, alone):
                    return self.entry(source, info)
        return None


def find_videos(data: dict, yt, limit: int) -> None:
    """Toutes les sources des matchs jamais cherchés, les paliers, puis ceux dont les contres sont détaillés, puis les plus récents.

    Un match cherché dans les trois jours qui l'ont suivi est repris une fois : les chaînes régionales publient plus tard.
    """
    today = datetime.now(timezone.utc).date()
    first = [m["date"] for m in data.get("milestones", [])]
    dates = {Day.fromisoformat(g[0]).toordinal() for g in data["games"]}

    def due(date: str) -> bool:
        seen = (data["videos"].get(date) or {}).get("vu")
        return not seen or ((Day.fromisoformat(seen) - Day.fromisoformat(date)).days <= 3 and (today - Day.fromisoformat(date)).days > 3)

    todo = [g for g in data["games"] if g[2] and due(g[0])]
    detailed = {c["date"] for c in data["clips"]}
    todo.sort(key=lambda g: (g[0] in first, g[0] in detailed, g[0]), reverse=True)
    for g in todo[:limit]:
        old = (data["videos"].get(g[0]) or {}).get("videoSources", [])
        n = Day.fromisoformat(g[0]).toordinal()
        alone = n - 1 not in dates and n + 1 not in dates
        try:
            got = {"us_global": yt.highlights(data["teams"][g[1]], g[0]), **{s: yt.regional(s, g[1], g[0], data["teams"], alone) for s in REGIONS}}
        except yt.error as e:
            print(f"YouTube ne répond plus, reprise au prochain passage ({str(e)[:90]})")
            break
        kept = {s["source"]: s for s in old}
        sources = [got.get(name) or kept.get(name) for name in ("us_global", *REGIONS)]
        data["videos"][g[0]] = {"vu": today.isoformat(), "videoSources": [s for s in sources if s]}
        print(f"  {g[0]} {g[1]} : {', '.join(s['source'] for s in sources if s) or 'aucune vidéo'}", flush=True)
    print(f"YouTube : {len(todo[:limit])} matchs cherchés, {max(0, len(todo) - limit)} restants")


def update_nba(data: dict, api: Nba) -> None:
    from nba_api.stats.static import players

    season = data["meta"]["saison"]
    log = api.log(WEMBY, season_name(season))
    print(f"{season_name(season)} : {len(log)} matchs, {sum(g['blk'] for g in log)} contres")
    plays: dict[str, list[dict]] = {}

    def rows(game_id: str) -> list[dict]:
        if game_id not in plays:
            plays[game_id] = api.plays(game_id)
        return plays[game_id]

    detail = {g["gameId"]: parse_blocks(rows(g["gameId"]), api.zones(g["gameId"], season_name(season))) for g in log if g["blk"]}
    merge(data, season, log, detail, {p["id"]: p["full_name"] for p in players.get_players()})

    mine = {g["gameId"] for g in log}
    for r in data["rivals"]:
        pid = RIVALS[r["nom"]]
        his = api.log(pid, season_name(season))
        r["saison"] = rival_season(log, his, season, {g["gameId"]: blocked_by(rows(g["gameId"]), pid) for g in his if g["gameId"] in mine})

    # Les courbes historiques ne changent plus : elles ne sont demandées qu'une fois.
    for i, line in enumerate(data["blockRace"]):
        if "parMatch" in line:
            continue
        pid, year = LEGENDS[line["nom"]]
        logs: list[list[dict]] = []
        while sum(map(len, logs)) < RACE and len(logs) < 8:
            logs.append(api.log(pid, season_name(year + len(logs))))
        data["blockRace"][i] = race_line(line["nom"], logs)
        print(f"Courbe match par match : {line['nom']}")


def prefill_overrides(dry: bool = False, days: int = 4) -> bool:
    """Vidéos des 6 régions pour les derniers matchs, dans video_overrides.json : même détection que le bouton de /admin-videos."""
    script = Path(__file__).resolve().parent / "prefill-videos.mjs"
    print("Pré-remplissage des vidéos régionales", flush=True)
    try:
        return subprocess.run(["node", "--env-file-if-exists=.env.local", str(script), "--jours", str(days), *(["--essai"] if dry else [])], cwd=script.parent.parent, timeout=480).returncode == 0
    except (OSError, subprocess.TimeoutExpired) as e:
        print(f"Pré-remplissage impossible : {e}")
        return False


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--videos-seules", action="store_true", help="n'interroge pas NBA.com")
    ap.add_argument("--max-videos", type=int, default=15, help="nombre de matchs cherchés sur YouTube par passage")
    ap.add_argument("--pause", type=float, default=3.0, help="secondes entre deux requêtes")
    ap.add_argument("--essai", action="store_true", help="n'écrit pas le fichier")
    ap.add_argument("--preremplir", action="store_true", help="seulement les vidéos des derniers matchs, sans NBA.com ni yt-dlp (tâche du matin)")
    ap.add_argument("--jours", type=int, default=4, help="avec --preremplir : ancienneté maximale des matchs")
    args = ap.parse_args()
    if args.preremplir:
        raise SystemExit(0 if prefill_overrides(args.essai, args.jours) else 1)

    data = json.loads(FILE.read_text(encoding="utf-8"))
    data.setdefault("videos", {})
    if not args.videos_seules:
        update_nba(data, Nba(args.pause))
    derive(data)
    if args.max_videos:
        find_videos(data, YouTube(max(1.0, args.pause)), args.max_videos)
    apply_videos(data, json.loads(TIMECODES.read_text(encoding="utf-8")) if TIMECODES.exists() else {})
    derive(data)
    data["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if args.essai:
        print("Essai : fichier non modifié")
        return
    tmp = FILE.with_suffix(".json.tmp")
    tmp.write_text(dumps(data), encoding="utf-8")
    os.replace(tmp, FILE)
    timed = sum(c["startTime"] is not None for c in data["clips"])
    print(f"Écrit : {len(data['clips'])} contres, {data['threePointBlocks']['total']} sur des tirs à 3 points, {timed} calés à -{LEAD} s. Lancez npm run check:data.")
    prefill_overrides()


if __name__ == "__main__":
    main()
