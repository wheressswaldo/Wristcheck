"""Make every file of the arm from the sculpted body. Takes about six minutes, most of it cloth.

usage: build.py human_base_meshes_bundle.blend
"""

import os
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


def outerwear():
    names = ("leather", "trench", "sweatshirt", "denim")
    run(*[("drape", name) for name in names])
    run(("tailor", *names))
    run(("pack", "--outerwear"))
    run(("squeeze", "--outerwear"))


if "--female" in sys.argv:
    work = Path(os.environ.get("ARM_WORK", Path(__file__).with_name("work")))
    os.environ["ARM_WORK"] = str(work / "female")
    run(("extract", sys.argv[1], "--female"))
    run(("rig",), ("atlas",))
    run(("export",), ("skin",))
    run(("drape", "rib"), ("drape", "blouse"), ("drape", "jacket"), ("tweed",))
    run(("drape", "lace"), ("drape", "coat"), ("drape", "flare"), ("drape", "cardigan"))
    run(("tailor", "rib", "blouse", "jacket", "lace", "coat", "flare", "cardigan"))
    run(("pack", "--female"))
    run(("squeeze", "--female"))
    sys.exit()

run(("extract", sys.argv[1]))
run(("rig",), ("atlas",), ("hair",), ("knit",), ("tweed",))
run(("export",), ("skin",))
run(("drape", "shirt"), ("drape", "knit"), ("drape", "over"))
# The sweater goes over the shirt, so the shirt is finished first.
run(("tailor", "shirt"))
run(("tailor", "knit"), ("tailor", "over"))
run(("pack",))
run(("squeeze",))
outerwear()
