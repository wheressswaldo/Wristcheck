"""Make every file of the arm from the sculpted body. Takes about six minutes, most of it cloth.

usage: build.py human_base_meshes_bundle.blend
"""

import subprocess
import sys
from pathlib import Path


def start(step, *args):
    return subprocess.Popen([sys.executable, Path(__file__).with_name(step + ".py"), *args])


def run(*steps):
    """Run steps side by side and stop if one fails."""
    running = [start(*step) for step in steps]
    if any([p.wait() for p in running]):
        sys.exit("A step failed. Its message is above.")


run(("extract", sys.argv[1]))
run(("rig",), ("atlas",), ("hair",), ("knit",))
run(("export",), ("skin",))
run(("drape", "shirt"), ("drape", "knit"), ("drape", "over"))
# The sweater goes over the shirt, so the shirt is finished first.
run(("tailor", "shirt"))
run(("tailor", "knit"), ("tailor", "over"))
run(("pack",))
run(("squeeze",))
