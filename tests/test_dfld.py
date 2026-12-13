from datetime import date
import unittest

from custom_components.leipzig_fluglaerm.dfld import parse_daily


class DailyTest(unittest.TestCase):
    def setUp(self):
        self.day = date(2026, 12, 13)
        self.html = "<b>Leipzig/Lindenthal &bull; (Sonntag, 13.12.2026)</b>"
        for name in ("Tag", "Tagesrand", "Nacht", "Kernnacht", "Σ"):
            count = int(name in ("Σ", "Kernnacht"))
            cells = [name, 0, 0, count] + [0]*9 + [count, "58" if count else "----",
                                                      "----", "33.7", "47.5", "49.2"]
            self.html += "<tr>" + "".join(f"<td>{v}</td>" for v in cells) + "</tr>"

    def test_metrics(self):
        data = parse_daily(self.html + "<tr><td>01:10:00</td><td>58</td></tr>", "055", self.day)
        self.assertEqual((data["count"], data["night"], data["last_peak"]), (1, 1, 58))
        self.assertEqual((data["aircraft_lden"], data["ambient_leq"]), (33.7, 47.5))

    def test_reject_bad_data(self):
        for html in ("", self.html.replace("13.12", "12.12"), self.html.replace("Lindenthal","Gundorf"),
                     self.html.replace("<td>58</td>", ""), self.html.replace("Σ", "Summe")):
            with self.assertRaises(ValueError):
                parse_daily(html, "055", self.day)

    def test_strict_thresholds_and_shared_maximum(self):
        from custom_components.leipzig_fluglaerm.dfld import flagged_hours
        events = [("05:59:59", 60), ("06:00:00", 70), ("21:59:59", 71),
                  ("22:00:00", 61), ("22:30:00", 61), ("23:00:00", None)]
        self.assertEqual(flagged_hours(events), {21: (71,70), 22: (61,60)})
        self.assertEqual(flagged_hours([], 40, 40), {})
