"""Turn OpenStreetMap opening hours into something a person reads."""

import re

DAYS = {"Mo": "Mon", "Tu": "Tue", "We": "Wed", "Th": "Thu", "Fr": "Fri", "Sa": "Sat", "Su": "Sun"}


def readable(raw):
    """'Tu-Su 10:00-18:00' becomes 'Tue to Sun, 10:00 to 18:00'."""
    if not raw:
        return None
    if raw.strip() == "24/7":
        return "Open all day, every day"
    lines = []
    for rule in raw.split(";"):
        rule = rule.strip()
        if not rule or rule.startswith("PH"):
            continue
        rule = re.sub(r"\bMo-Su\b", "Every day", rule)
        rule = re.sub(r"\b(Mo|Tu|We|Th|Fr|Sa|Su)\b", lambda m: DAYS[m[1]], rule)
        rule = re.sub(r"(?<=\w)-(?=\w)", " to ", rule)
        rule = re.sub(r"(?<=[a-z]) (?=\d)", ", ", rule)
        rule = re.sub(r",(?=\S)", ", ", rule)
        lines.append(re.sub(r"\b(off|closed)\b", "closed", rule))
    return "\n".join(lines) or None
