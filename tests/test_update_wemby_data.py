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
    line = dict(pts=30, reb=12, ast=3, stl=1, fgm=11, fga=22, fg3m=2, fg3a=6, win=1)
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

    def test_position_estimee(self):
        places = u.real_places(DATA)
        for feet, three in ((2, False), (9, False), (18, False), (23, True), (24, True), (26, True), (None, False), (None, True)):
            for n in range(40):
                p = u.estimate(places, three, feet, str(n))
                far = u.math.hypot(p["x"], p["y"])
                self.assertEqual(p, u.estimate(places, three, feet, str(n)))
                self.assertEqual(three, abs(p["x"]) >= 220 or far >= 237.5, p)
                self.assertTrue(abs(p["x"]) <= 250 and -52 <= p["y"] <= 298, p)
                if feet:
                    self.assertAlmostEqual(far, 10 * feet, delta=1.5)
        # Les vraies positions de la NBA remplacent les estimations.
        d = copy.deepcopy(DATA)
        log, detail, names = fake_season()
        u.merge(d, SEASON, log, detail, names)
        self.assertFalse(any("estimated" in c for c in d["clips"]))
        detail[log[0]["gameId"]][1].update(x=None, y=None, zone=None)
        u.merge(d, SEASON, log, detail, names)
        self.assertEqual([c["estimated"] for c in d["clips"] if "estimated" in c], ["place"])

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
        src = lambda name, c, *ch: {"source": name, "youtubeId": c * 11, "channel": name, "title": "", **({"chapters": [{"title": t, "start_time": s} for t, s in ch]} if ch else {})}  # noqa: E731
        d["videos"] = {"2023-10-25": {"videoSources": [src("us_global", "a", ("Wembanyama blocks Irving", 3)), src("fr", "f", ("Wembanyama blocks Irving", 90)), src("europe", "e")]}, "2023-10-27": {"videoSources": []}}
        first = d["clips"][0]
        k = next(c for c in d["clips"] if c["date"] == "2023-10-27")
        u.apply_videos(d, {u.clip_key(k): {"contre": 42, "youtubeId": "b" * 11}, u.clip_key(first): {"sources": {"europe": 61}}})
        u.derive(d)
        self.assertEqual((first["youtubeId"], first["startTime"]), ("a" * 11, 0))
        self.assertEqual((k["youtubeId"], k["startTime"]), ("b" * 11, 37))
        self.assertEqual([s.get("starts") for s in d["videos"]["2023-10-25"]["videoSources"]], [{u.clip_key(first): n} for n in (0, 85, 56)])
        self.assertEqual(d["milestones"][0]["startTime"], 0)
        u.apply_videos(d, {})
        self.assertIsNone(k["startTime"])
        self.assertNotIn("starts", d["videos"]["2023-10-25"]["videoSources"][2])

    def test_video_regionale_du_bon_match(self):
        ok = lambda titre, jour, seul=False, adversaire="NYK": u.fits(titre, adversaire, jour, "2026-12-25", DATA["teams"], seul)  # noqa: E731
        self.assertTrue(ok("🏀 SPURS @ KNICKS | Le choc de Noël", "20261226"))
        self.assertTrue(ok("ウェンバンヤマが41得点！ニックスに勝利", "20261226"))
        self.assertTrue(ok("Wembanyama Lights Up MSG on Christmas Day", "20261226", seul=True))
        self.assertFalse(ok("Wembanyama Lights Up MSG on Christmas Day", "20261226"))  # match la veille : ambigu
        self.assertFalse(ok("SPURS @ THUNDER | résumé", "20261226", seul=True))
        self.assertFalse(ok("SPURS @ KNICKS | résumé", "20261230"))
        self.assertFalse(ok("SPURS @ KNICKS | résumé", "20261224"))
        self.assertFalse(ok("LAKERS @ KNICKS | résumé", "20261226", seul=True))

    def test_date_approchee(self):
        stamp = lambda d: u.datetime.fromisoformat(d + "T00:00:00+00:00").timestamp()  # noqa: E731
        today = u.Day(2026, 12, 28)
        self.assertTrue(u.near(stamp("2026-10-28"), "2026-10-24", today))
        self.assertFalse(u.near(stamp("2026-10-28"), "2026-12-01", today))
        self.assertFalse(u.near(stamp("2026-10-28"), "2026-08-01", today))
        self.assertTrue(u.near(stamp("2024-12-28"), "2024-02-10", today))
        self.assertTrue(u.near(None, "2024-02-10", today))

    def test_preremplissage_du_matin(self):
        from unittest import mock
        with mock.patch.object(u.subprocess, "run", return_value=mock.Mock(returncode=0)) as run:
            self.assertTrue(u.prefill_overrides(dry=True))
        self.assertEqual(run.call_args.args[0][-1], "--essai")
        self.assertTrue(Path(run.call_args.args[0][-2]).exists())
        with mock.patch.object(u.subprocess, "run", side_effect=FileNotFoundError("node")):
            self.assertFalse(u.prefill_overrides())

    def test_recherche_de_toutes_les_sources(self):
        class Faux:
            error = OSError
            def highlights(self, team, date): return {"source": "us_global", "youtubeId": "u" * 11}
            def regional(self, source, *a): return {"source": source, "youtubeId": source[0] * 11} if source in ("fr", "br") else None
        d = copy.deepcopy(DATA)
        d["videos"] = {}
        u.find_videos(d, Faux(), 2)
        self.assertEqual({tuple(s["source"] for s in v["videoSources"]) for v in d["videos"].values()}, {("us_global", "fr", "br")})
        self.assertEqual(len(d["videos"]), 2)

        class Refus(Faux):
            error = (OSError, u.Refused)
            def regional(self, *a): raise u.Refused("robot")
        d["videos"] = {}
        u.find_videos(d, Refus(), 2)
        self.assertEqual(d["videos"], {})  # rien n'est marqué comme cherché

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
