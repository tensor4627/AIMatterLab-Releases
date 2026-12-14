"""Summarize one column of finite energy values. Python 3.9+."""
import json
import math
import statistics
import sys
from pathlib import Path

source, target, skip_arg = sys.argv[1:]
skip = int(skip_arg)
if skip < 0:
    raise ValueError("skip must be non-negative")
values = []
with Path(source).open(encoding="utf-8-sig") as data:
    for line in data:
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        value = float(line)
        if not math.isfinite(value):
            raise ValueError("Non-finite input")
        if skip:
            skip -= 1
        else:
            values.append(value)
if not values:
    raise ValueError("No values remain")
result = {"count": len(values), "mean": statistics.mean(values),
          "population_std": statistics.pstdev(values)}
with Path(target).open("x", encoding="utf-8") as output:
    json.dump(result, output, allow_nan=False)
    output.write("\n")
