"""Read the public DFLD daily statistics for Leipzig."""
from datetime import date
from html import unescape
import re

DEFAULT = ["055", "053"]
STATIONS = {
    "055": "Lindenthal", "053": "Gundorf", "044": "Böhlitz-Ehrenberg",
    "031": "Stahmeln 1", "045": "Stahmeln 2", "025": "Bad Lauchstädt 1",
}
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
    name = ("" if station == "025" else "Leipzig/") + STATIONS[station]
    header = rf"{re.escape(name)}[^<]*\([^<]*,\s*{re.escape(day.strftime('%d.%m.%Y'))}\)"
    if not re.search(header, unescape(html)):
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
            for stamp in re.findall(r"\b(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d\b", time):
                events.append((stamp, level(peak)))
    if len(periods) != 5:
        raise ValueError("Missing daily statistics")
    total = periods["Σ"]
    count = int(total[13])
    if count != sum(int(row[13]) for key, row in periods.items() if key != "Σ"):
        raise ValueError("Inconsistent DFLD totals")
    if level(total[17]) is None and not count:
        raise ValueError("No measurement data")
    events.sort(key=lambda event: event[0])
    complete = len(events) == count
    last = events[-1] if complete and events else (None, None)
    distinct = complete and (len(events) < 2 or events[-2][0][:2] != last[0][:2])
    return {
        "date": day,
        "count": count,
        "peak": level(total[14]),
        "aircraft_lden": level(total[16]),
        "ambient_leq": level(total[17]),
        "last_time": last[0],
        "last_peak": last[1] if distinct else None,
        "events": events if complete else None,
        "night": int(periods["Nacht"][13]) + int(periods["Kernnacht"][13]),
    }


def flagged_hours(events, day_db=70, night_db=60):
    """Deduplicate events because DFLD publishes maxima per clock hour."""
    alerts = {}
    for stamp, peak in events or []:
        hour = int(stamp[:2])
        threshold = day_db if 6 <= hour < 22 else night_db
        if peak is not None and peak > threshold:
            alerts[hour] = (peak, threshold)
    return alerts
