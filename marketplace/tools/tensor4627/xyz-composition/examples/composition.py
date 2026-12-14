"""Count element labels in a single XYZ frame. Python 3.9+."""
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path

source, target = sys.argv[1:]
counts = Counter()
with Path(source).open(encoding="utf-8-sig") as data:
    total = int(data.readline())
    if total <= 0 or not data.readline():
        raise ValueError("Expected an atom count and a comment line")
    for row in range(total):
        fields = data.readline().split()
        if len(fields) < 4 or not re.fullmatch("[A-Z][a-z]?", fields[0]):
            raise ValueError(f"Invalid atom row {row + 1}")
        if not all(math.isfinite(float(x)) for x in fields[1:4]):
            raise ValueError("Non-finite coordinates")
        counts[fields[0]] += 1
    if any(line.strip() for line in data):
        raise ValueError("Only one frame is supported")
with Path(target).open("x", encoding="utf-8") as output:
    json.dump({"atoms": total, "counts": counts}, output, sort_keys=True)
    output.write("\n")
