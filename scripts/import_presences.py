#!/usr/bin/env python3
"""Ajoute aux joueurs jamais contrés leurs minutes et leurs tirs de la saison en cours face à Wembanyama.

    python scripts/import_presences.py scripts/presences_2026-27.txt [--essai]

Remplit untouchables[].saison (matchs communs, minutes, tirs) ; matchs, minutes et tirs restent les totaux des saisons
précédentes. Rien n'est écrit si un match ne correspond pas à la liste des matchs joués ou si ses minutes ne tombent pas juste.
"""

import argparse
import json
from pathlib import Path

import update_wemby_data as u


def minutes(clock: str) -> float:
    m, s = clock.split(":")
    return int(m) + int(s) / 60


def read(text: str) -> list[dict]:
    games: list[dict] = []
    for line in text.splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        cells = [x.strip() for x in line.split("|")]
        if not line.startswith(" "):
            date, opponent = cells[0].split()
            games.append({"date": date, "opponent": opponent, "wemby": minutes(cells[1]), "length": 48 + 5 * int(cells[2]), "players": []})
            continue
        name, played, shots, *seen = cells
        games[-1]["players"].append({"name": name, "min": minutes(played), "shots": int(shots), "seen": (float(seen[0]), int(seen[1])) if seen else None})
    return games


def apply(data: dict, games: list[dict]) -> None:
    season = data["meta"]["saison"]
    expected = [(g[0], g[1]) for g in data["games"] if g[3] == season]
    if [(g["date"], g["opponent"]) for g in games] != expected:
        raise ValueError(f"les matchs du relevé ne sont pas les {len(expected)} matchs joués en {season}")
    seen: dict[str, dict] = {}
    for g in games:
        total = sum(p["min"] for p in g["players"])
        if abs(total - 5 * g["length"]) > 0.3:
            raise ValueError(f"{g['date']} {g['opponent']} : {total:.1f} minutes au lieu de {5 * g['length']}")
        for p in g["players"]:
            share = g["wemby"] / g["length"]
            time, shots = p["seen"] or (p["min"] * share, round(p["shots"] * share))
            if not time:
                continue
            line = seen.setdefault(u.key(p["name"]), {"matchs": 0, "minutes": 0, "tirs": 0})
            line["matchs"] += 1
            line["minutes"] = round(line["minutes"] + time, 1)
            line["tirs"] += shots
            if not p["seen"]:
                line["estime"] = True
    for x in data["untouchables"]:
        x.pop("saison", None)
        x.pop("m26", None)
        line = seen.get(u.key(x["nom"]))
        if line:
            x["saison"] = line
        if x["statut"] != "S":
            x["statut"] = "A" if line else "J"
    data["meta"]["presencesAu"] = games[-1]["date"]
    data["affrontes"] = sum(v["total"] > 0 for v in data["victims"]) + sum(x["statut"] != "J" for x in data["untouchables"])


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("releve", type=Path)
    args.add_argument("--essai", action="store_true", help="contrôle sans rien écrire")
    opt = args.parse_args()
    path = Path(__file__).resolve().parent.parent / "public/data/wemby_data.json"
    content = json.loads(path.read_text(encoding="utf-8"))
    apply(content, read(opt.releve.read_text(encoding="utf-8")))
    print(sum("saison" in x for x in content["untouchables"]), "joueurs jamais contrés croisés cette saison")
    if not opt.essai:
        path.write_text(u.dumps(content), encoding="utf-8")
