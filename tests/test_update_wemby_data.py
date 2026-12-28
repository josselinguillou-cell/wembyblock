"""python -m unittest discover -s tests   (sans réseau ni nba_api)"""

import copy
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import update_wemby_data as u  # noqa: E402

DATA = json.loads((ROOT / "public/data/wemby_data.json").read_text(encoding="utf-8"))
PBP = json.loads((ROOT / "tests/pbp_v3_0022501180.json").read_text(encoding="utf-8"))  # Dallas à San Antonio, 10 avril 2026
SEASON = DATA["meta"]["saison"]


def fake_season():
    """Une saison entière au même format que NBA.com, plus un match à 3 contres."""
    games = [g for g in DATA["games"] if g[3] == SEASON] + [["2027-04-01", "MEM", 3, SEASON]]
    line = dict(pts=30, reb=12, stl=1, fgm=11, fga=22, fg3m=2, fg3a=6, win=1)
    log = [dict(gameId=f"00226{n:05d}", date=g[0], opponent=g[1], blk=g[2], **line) for n, g in enumerate(games)]
    detail = {
        g["gameId"]: [dict(eventId=100 + k, period=k % 4 + 1, secs=300 - k, x=0, y=250 if k == 0 else 10, zone=3 if k == 0 else 0, victimId=1 + k % 2, clutch=0) for k in range(g["blk"])]
        for g in log
    }
    return log, detail, {1: "Nikola Jokić", 2: DATA["untouchables"][0]["nom"]}


class Robot(unittest.TestCase):
    def test_lecture_du_play_by_play_reel(self):
        got = u.parse_blocks(PBP)
        want = [(c["eventId"], b[1], b[2], b[3], b[4], b[5], b[7]) for b, c in zip(DATA["blocks"], DATA["clips"]) if c["gameId"] == "0022501180"]
        self.assertEqual([(b["eventId"], b["period"], b["secs"], b["x"], b["y"], b["zone"], b["clutch"]) for b in got], want)
        self.assertGreater(len(got), 0)

    def test_fusion_complete(self):
        d = copy.deepcopy(DATA)
        log, detail, names = fake_season()
        u.merge(d, SEASON, log, detail, names)
        u.derive(d)
        self.assertEqual(len(d["blocks"]), len(d["clips"]))
        self.assertEqual(sum(v["total"] for v in d["victims"]), sum(g[2] for g in d["games"]))
        self.assertTrue(all(c["gameId"] for c in d["clips"]))
        self.assertNotIn(names[2], [x["nom"] for x in d["untouchables"]])
        self.assertEqual(d["threePointBlocks"]["parSaison"][str(SEASON)], sum(1 for g in log if g["blk"]))
        again = copy.deepcopy(d)
        u.merge(again, SEASON, log, detail, names)
        u.derive(again)
        self.assertEqual(u.dumps(again), u.dumps(d))
        out = ROOT / "tests" / ".fusion.json"  # contrôlé par npm test
        out.write_text(u.dumps(d), encoding="utf-8")

    def test_ecart_refuse(self):
        log, detail, names = fake_season()
        detail[log[0]["gameId"]].pop()
        with self.assertRaisesRegex(ValueError, "play-by-play"):
            u.merge(copy.deepcopy(DATA), SEASON, log, detail, names)
        log, detail, names = fake_season()
        with self.assertRaisesRegex(ValueError, "régression"):
            u.merge(copy.deepcopy(DATA), SEASON, log[:5], detail, names)

    def test_zones_officielles(self):
        ids = [b["eventId"] for b in u.parse_blocks(PBP)]
        got = u.parse_blocks(PBP, {ids[0]: "Left Corner 3", **{i: "Restricted Area" for i in ids[1:]}})
        self.assertEqual([b["zone"] == 3 for b in got], [n == 0 for n in range(len(ids))])

    def test_choix_de_la_video(self):
        v = lambda i, titre, **k: {"id": i, "title": titre, "channel_id": u.NBA_CHANNEL, **k}  # noqa: E731
        ok, day = "MAVERICKS at SPURS | FULL GAME HIGHLIGHTS | October 25, 2023", "2023-10-25"
        results = [v("ext", "EXTENDED: " + ok), v("autre", ok, channel_id="UCautre"), v("bon", ok), v("date", ok.replace("25", "26")), v("recap", "Final minutes Spurs | October 25, 2023"), None]
        self.assertEqual([x["id"] for x in u.pick_videos(results, day)], ["bon", "ext"])

    def test_chapitres(self):
        clips = [{"victimName": n} for n in ("Kyrie Irving", "Luka Dončić", "Tim Hardaway Jr.", "Luka Dončić")]
        ch = lambda *t: [{"title": x, "start_time": 10.6 * (n + 1)} for n, x in enumerate(t)]  # noqa: E731
        self.assertEqual(u.match_chapters(ch("Q1", "Wemby blocks Doncic", "Wembanyama BLOCK on Hardaway", "Lively blocks Collins", "Wemby denies Luka, blocks Dončić again"), clips), {1: 21, 2: 31, 3: 53})
        self.assertEqual(u.match_chapters(ch("Wemby block", "Wemby block #2"), clips), {})
        self.assertEqual(u.match_chapters(ch("Wemby block", "Wemby block #2"), clips[:2]), {0: 10, 1: 21})
        self.assertEqual(u.match_chapters(None, clips), {})

    def test_depart_cinq_secondes_avant(self):
        d = copy.deepcopy(DATA)
        d["videos"] = {"2023-10-25": {"id": "a" * 11, "chapters": [{"title": "Wembanyama blocks Irving", "start_time": 3}]}, "2023-10-27": {}}
        k = next(c for c in d["clips"] if c["date"] == "2023-10-27")
        u.apply_videos(d, {f"{k['gameId']}-{k['eventId']}": {"contre": 42, "youtubeId": "b" * 11}})
        u.derive(d)
        self.assertEqual((d["clips"][0]["youtubeId"], d["clips"][0]["startTime"]), ("a" * 11, 0))
        self.assertEqual((k["youtubeId"], k["startTime"]), ("b" * 11, 37))
        self.assertEqual(d["milestones"][0]["startTime"], 0)
        u.apply_videos(d, {})
        self.assertIsNone(k["startTime"])

    def test_paliers_et_courbes(self):
        self.assertEqual([(m["n"], m["victimName"]) for m in DATA["milestones"][:4]], [(1, "Kyrie Irving"), (100, "Jarrett Allen"), (250, "Brandon Clarke"), (500, "Chet Holmgren")])
        logs = [[dict(date="1985-01-02", gameId="2", blk=3), dict(date="1985-01-01", gameId="1", blk=1)], [dict(date="1986-01-01", gameId="3", blk=5)]]
        self.assertEqual(u.race_line("X", logs, 3), {"nom": "X", "parMatch": [1, 3, 5]})
        with self.assertRaises(ValueError):
            u.race_line("X", logs, 4)

    def test_duel(self):
        a = dict(gameId="1", pts=30, reb=10, blk=4, win=1)
        self.assertIsNone(u.rival_season([a], [dict(a, gameId="2")], 2026))
        self.assertEqual(u.rival_season([a], [dict(a, pts=20, blk=1)], 2026), {"annee": 2026, "matchs": 1, "victoires": 1, "wemby": [30, 10, 4], "rival": [20, 10, 1], "contresSubis": 0})
        self.assertEqual(u.rival_season([a], [a], 2026, {"1": 2})["contresSubis"], 2)
        shot = dict(actionNumber=5, isFieldGoal=1, personId=u.WEMBY, description="MISS Wembanyama Layup")
        self.assertEqual(u.blocked_by([shot, dict(actionNumber=5, isFieldGoal=0, personId=9, description="X BLOCK (1 BLK)")], 9), 1)


if __name__ == "__main__":
    unittest.main()
