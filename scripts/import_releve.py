#!/usr/bin/env python3
"""Importe dans wemby_data.json un relevé manuel des contres d'une saison (voir scripts/releve_2026-27.txt).

    python scripts/import_releve.py scripts/releve_2026-27.txt [--essai]

Sert tant que update_wemby_data.py n'a pas lu la saison sur NBA.com : son prochain passage remplace tout par les
positions officielles. Rien n'est écrit si un match n'a pas exactement le nombre de contres de la feuille de match.
"""

import argparse
import copy
import json
from datetime import datetime, timezone
from pathlib import Path

import update_wemby_data as u


def read(text: str) -> dict[tuple[str, str], list[dict]]:
    games: dict[tuple[str, str], list[dict]] = {}
    for line in text.splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        if not line.startswith(" "):
            date, opponent = line.split()
            blocks = games.setdefault((date, opponent), [])
            continue
        when, name, value, where, *rest = (x.strip() for x in line.split("|"))
        quarter, clock = when.split()
        minutes, secs = map(int, clock.split(":"))
        blocks.append({"period": int(quarter), "secs": 60 * minutes + secs, "name": name, "three": value == "3", "feet": int(where) if where.isdigit() else None, "dunk": where == "dunk", "clutch": int(rest == ["clutch"])})
    return games


def apply(data: dict, games: dict[tuple[str, str], list[dict]]) -> None:
    season = data["meta"]["saison"]
    line, meta = copy.deepcopy(data["seasons"][-1]), copy.deepcopy(data["meta"])
    names: dict[int, str] = {}
    ids: dict[str, int] = {}
    places, log, detail = u.real_places(data), [], {}
    for date, opponent, blk, year in data["games"]:
        if year != season:
            continue
        # merge() recalcule les moyennes : celles déjà publiées sont remises ensuite.
        log.append({"gameId": date, "date": date, "opponent": opponent, "blk": blk, **dict.fromkeys(("pts", "reb", "ast", "stl", "fgm", "fg3m", "fg3a"), 0), "fga": 1})
        detail[date] = []
        for b in games.get((date, opponent), []):
            pid = ids.setdefault(b["name"], len(ids) + 1)
            names[pid] = b["name"]
            where = u.estimate(places, b["three"], b["feet"], f"{date} {b['period']} {b['secs']}", 25 if b["dunk"] else 40)
            detail[date].append({"eventId": None, "period": b["period"], "secs": b["secs"], "victimId": pid, "clutch": b["clutch"], **where})
    unknown = set(games) - {(g["date"], g["opponent"]) for g in log}
    if unknown:
        raise ValueError(f"matchs inconnus : {sorted(unknown)}")
    u.merge(data, season, log, detail, names)
    data["seasons"][-1], data["meta"] = line, meta
    for c in data["clips"]:
        if c["eventId"] is None:
            c["gameId"] = c["nbaPlayByPlayUrl"] = None


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("releve", type=Path)
    ap.add_argument("--essai", action="store_true", help="n'écrit pas le fichier")
    args = ap.parse_args()
    data = json.loads(u.FILE.read_text(encoding="utf-8"))
    for c in data["clips"]:
        c.setdefault("season", None)
    apply(data, read(args.releve.read_text(encoding="utf-8")))
    data["clips"] = [u.make_clip(data, i, c) for i, c in enumerate(data["clips"])]
    u.derive(data)
    u.apply_videos(data, json.loads(u.TIMECODES.read_text(encoding="utf-8")) if u.TIMECODES.exists() else {})
    u.derive(data)
    data["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if not args.essai:
        u.FILE.write_text(u.dumps(data), encoding="utf-8")
    print(f"{len(data['clips'])} contres détaillés, dont {sum('estimated' in c for c in data['clips'])} à la position estimée. Lancez npm run videos:sync puis npm run check:data.")


if __name__ == "__main__":
    main()
