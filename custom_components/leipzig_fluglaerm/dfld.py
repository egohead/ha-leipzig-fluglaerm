"""Read the public DFLD daily statistics for Leipzig."""
from datetime import date
from html import unescape
import re

STATIONS = {"053": "Gundorf", "055": "Lindenthal"}
URL = "https://www.dfld.de/Mess/StatTag.php"


def daily_url(station: str, day: date) -> str:
    return f"{URL}?L=G&E=D&D={day:%d.%m.%Y}&R=009&StatNr={station}"


def level(text: str) -> float | None:
    if text in ("----", "", "-"):
        return None
    if not re.fullmatch(r"[0-9]{1,3}([.,][0-9]+)?", text):
        raise ValueError("Unexpected sound level")
    return float(text.replace(",", "."))


def parse_daily(html: str, station: str, day: date) -> dict:
    header = rf"Leipzig/{STATIONS[station]}[^<]*\([^<]*,\s*{re.escape(day.strftime('%d.%m.%Y'))}\)"
    if not re.search(header, html):
        raise ValueError("Wrong DFLD station or date")
    periods = {}
    events = []
    for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", html, re.I | re.S):
        cells = [
            unescape(re.sub(r"<[^>]*>", "", cell)).strip()
            for cell in re.findall(r"<td\b[^>]*>(.*?)</td>", row, re.I | re.S)
        ]
        if cells and cells[0] in ("Tag", "Tagesrand", "Nacht", "Kernnacht", "Σ"):
            if len(cells) != 19 or sum(map(int, cells[1:13])) != int(cells[13]):
                raise ValueError("Unexpected DFLD statistics layout")
            periods[cells[0]] = cells
        for time, peak in zip(cells, cells[1:]):
            if re.fullmatch(r"[0-2]\d:[0-5]\d:[0-5]\d", time):
                events.append((time, level(peak)))
    if len(periods) != 5:
        raise ValueError("Missing daily statistics")
    total = periods["Σ"]
    count = int(total[13])
    if count != sum(int(row[13]) for key, row in periods.items() if key != "Σ"):
        raise ValueError("Inconsistent DFLD totals")
    if level(total[17]) is None and not count:
        raise ValueError("No measurement data")
    last = max(events, default=(None, None))
    return {
        "date": day,
        "count": count,
        "peak": level(total[14]),
        "aircraft_lden": level(total[16]),
        "ambient_leq": level(total[17]),
        "last_time": last[0],
        "last_peak": last[1],
        "night": int(periods["Nacht"][13]) + int(periods["Kernnacht"][13]),
    }
