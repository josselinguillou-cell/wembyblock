#!/usr/bin/env python3
"""Ajoute à wemby_data.json le détail des contres tiré de NBA.com.

    pip install -r scripts/requirements.txt
    python scripts/update_wemby_data.py                    # contres, duels, courbes, puis 40 vidéos au plus
    python scripts/update_wemby_data.py --videos-seules    # seulement les vidéos YouTube et timecodes.json
    python scripts/update_wemby_data.py --max-videos 0     # sans YouTube

À lancer depuis votre ordinateur : stats.nba.com ne répond pas aux serveurs de GitHub, AWS ou Google.
yt-dlp ne lit que la fiche des vidéos (titre, chaîne, chapitres) : rien n'est téléchargé.
Les données restent soumises aux conditions d'utilisation de NBA.com et de YouTube (voir README.md).
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import time
import unicodedata
from datetime import datetime, timezone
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
        "gameId": None, "eventId": None, "date": g[0], "opponent": g[1], "quarter": b[1], "clock": f"{b[2] // 60}:{b[2] % 60:02d}",
        "victimName": data["victims"][b[6]]["nom"], "shotType": "3PT" if b[5] == 3 else "2PT", "x": b[3], "y": b[4], "youtubeId": None, "startTime": None,
    }
    for k in ("gameId", "eventId", "youtubeId", "startTime"):
        if old and old.get(k) is not None:
            clip[k] = old[k]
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


def plain(text: str) -> str:
    return re.sub("[^a-z0-9 ]", " ", unicodedata.normalize("NFD", text).encode("ascii", "ignore").decode().lower())


def match_chapters(chapters: list[dict] | None, clips: list[dict]) -> dict[int, int]:
    """Position du clip dans `clips` → début du chapitre, en secondes.

    Un chapitre compte s'il parle d'un contre de Wembanyama. La victime nommée fait foi ; sans aucun nom,
    l'ordre du match sert seulement quand il y a autant de chapitres que de contres.
    """
    found = [c for c in chapters or [] if re.search(r"\b(block|blocks|blocked|blk|rejects?|rejection|swats?)\b", plain(c["title"])) and re.search(r"\b(wemby|wembanyama)\b", plain(c["title"]))]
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
    """Reporte sur chaque clip la vidéo du match, puis les moments relevés à la main dans timecodes.json."""
    by_date: dict[str, list[dict]] = {}
    for c in data["clips"]:
        by_date.setdefault(c["date"], []).append(c)
    for date, clips in by_date.items():
        v = data["videos"].get(date) or {}
        clips.sort(key=lambda c: (c["quarter"], -int(c["clock"].split(":")[0]) * 60 - int(c["clock"].split(":")[1])))
        for c in clips:
            c["youtubeId"], c["startTime"] = v.get("id"), None
        for i, start in match_chapters(v.get("chapters"), clips).items():
            clips[i]["startTime"] = max(0, start - LEAD)
    for c in data["clips"]:
        code = codes.get(f"{c['gameId']}-{c['eventId']}")
        if code:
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
                video = (data.get("videos") or {}).get(g[0]) or {}
                out.append({
                    "n": n, "date": g[0], "opponent": g[1], "victimName": c.get("victimName"), "clip": k,
                    "youtubeId": c.get("youtubeId") or video.get("id"), "startTime": c.get("startTime"),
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
    ids = []
    for n, g in enumerate(log):
        for b in detail.get(g["gameId"], []):
            name = names.get(b["victimId"])
            if not name:
                raise ValueError(f"joueur inconnu : {b['victimId']}")
            k = key(name)
            if k not in index:
                p, u = teams.get(k, {}), known.get(k, {})
                team = p.get("team") or u.get("equipe") or g["opponent"]
                pos = {"PG": "G", "SG": "G", "SF": "F", "PF": "F", "C": "C"}.get(p.get("pos") or u.get("poste"), "F")
                index[k] = len(data["victims"])
                data["victims"].append({"id": index[k], "nom": u.get("nom") or p.get("name") or name, "poste": pos, "equipe": team, "conf": "Est" if team in east else "Ouest", "total": 0, "c2026": 0})
            blocks.append([len(kept_games) + n, b["period"], b["secs"], b["x"], b["y"], b["zone"], index[k], b["clutch"]])
            ids.append((g["gameId"], b["eventId"]))
    for i in range(len(clips), len(blocks)):
        clip = make_clip(data, i)
        clip = make_clip(data, i, old.get((clip["date"], clip["quarter"], clip["clock"], key(clip["victimName"]))))
        clip["gameId"], clip["eventId"] = ids[i - len(kept)]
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
    data["affrontes"] = len(totals) + sum(u["statut"] == "S" for u in data["untouchables"])

    s = lambda k: sum(g[k] for g in log)  # noqa: E731
    line = {
        "annee": season, "matchs": len(log), "contres": total, "pts": round(s("pts") / len(log), 1), "reb": round(s("reb") / len(log), 1),
        "int": round(s("stl") / len(log), 1), "fg": round(100 * s("fgm") / s("fga"), 1), "tp": round(100 * s("fg3m") / max(1, s("fg3a")), 1),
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
                **{k: number(r[k.upper()]) for k in ("pts", "reb", "stl", "blk", "fgm", "fga", "fg3m", "fg3a")},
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


class YouTube:
    """Fiches des vidéos seulement (yt-dlp, download=False)."""

    def __init__(self, pause: float):
        import yt_dlp

        self.error, self.pause = yt_dlp.utils.DownloadError, pause
        base = {"quiet": True, "no_warnings": True, "skip_download": True, "noprogress": True}
        self.flat = yt_dlp.YoutubeDL({**base, "extract_flat": "in_playlist"})
        self.full = yt_dlp.YoutubeDL(base)

    def highlights(self, team: str, date: str) -> dict:
        """{} si rien d'utilisable : absente, bloquée dans votre pays, ou lecture interdite hors de YouTube."""
        time.sleep(self.pause)
        found = self.flat.extract_info(f"ytsearch10:San Antonio Spurs vs {team} Full Game Highlights {us_date(date)} NBA", download=False)
        for v in pick_videos(found.get("entries") or [], date):
            time.sleep(self.pause)
            try:
                info = self.full.extract_info(f"https://www.youtube.com/watch?v={v['id']}", download=False)
            except self.error as e:
                print(f"  {date} : {v['id']} illisible ({str(e)[:90]})")
                continue
            if info.get("playable_in_embed") is False:
                continue
            chapters = [{"title": c["title"], "start_time": c["start_time"]} for c in info.get("chapters") or []]
            return {"id": v["id"], "titre": info["title"], **({"chapters": chapters} if chapters else {})}
        return {}


def find_videos(data: dict, yt, limit: int) -> None:
    """Matchs sans vidéo, les paliers puis les plus récents d'abord."""
    first = [m["date"] for m in data.get("milestones", [])]
    todo = [g for g in data["games"] if g[2] and g[0] not in data["videos"]]
    todo.sort(key=lambda g: (g[0] in first, g[0]), reverse=True)
    found = 0
    for g in todo[:limit]:
        try:
            v = yt.highlights(data["teams"][g[1]], g[0])
        except yt.error as e:
            print(f"YouTube ne répond plus, reprise au prochain passage ({str(e)[:90]})")
            break
        data["videos"][g[0]], found = v, found + bool(v)
    print(f"YouTube : {found} vidéos trouvées, {max(0, len(todo) - limit)} matchs restants")


def update_nba(data: dict, api: Nba) -> None:
    from nba_api.stats.static import players

    season = data["meta"]["saison"]
    label = lambda y: f"{y}-{(y + 1) % 100:02d}"  # noqa: E731
    log = api.log(WEMBY, label(season))
    print(f"{label(season)} : {len(log)} matchs, {sum(g['blk'] for g in log)} contres")
    plays: dict[str, list[dict]] = {}

    def rows(game_id: str) -> list[dict]:
        if game_id not in plays:
            plays[game_id] = api.plays(game_id)
        return plays[game_id]

    detail = {g["gameId"]: parse_blocks(rows(g["gameId"]), api.zones(g["gameId"], label(season))) for g in log if g["blk"]}
    merge(data, season, log, detail, {p["id"]: p["full_name"] for p in players.get_players()})

    mine = {g["gameId"] for g in log}
    for r in data["rivals"]:
        pid = RIVALS[r["nom"]]
        his = api.log(pid, label(season))
        r["saison"] = rival_season(log, his, season, {g["gameId"]: blocked_by(rows(g["gameId"]), pid) for g in his if g["gameId"] in mine})

    # Les courbes historiques ne changent plus : elles ne sont demandées qu'une fois.
    for i, line in enumerate(data["blockRace"]):
        if "parMatch" in line:
            continue
        pid, year = LEGENDS[line["nom"]]
        logs: list[list[dict]] = []
        while sum(map(len, logs)) < RACE and len(logs) < 8:
            logs.append(api.log(pid, label(year + len(logs))))
        data["blockRace"][i] = race_line(line["nom"], logs)
        print(f"Courbe match par match : {line['nom']}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--videos-seules", action="store_true", help="n'interroge pas NBA.com")
    ap.add_argument("--max-videos", type=int, default=40, help="nombre de matchs cherchés sur YouTube par passage")
    ap.add_argument("--pause", type=float, default=1.0, help="secondes entre deux requêtes")
    ap.add_argument("--essai", action="store_true", help="n'écrit pas le fichier")
    args = ap.parse_args()

    data = json.loads(FILE.read_text(encoding="utf-8"))
    data.setdefault("videos", {})
    if not args.videos_seules:
        update_nba(data, Nba(args.pause))
    derive(data)
    if args.max_videos:
        find_videos(data, YouTube(max(2.0, args.pause)), args.max_videos)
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


if __name__ == "__main__":
    main()
