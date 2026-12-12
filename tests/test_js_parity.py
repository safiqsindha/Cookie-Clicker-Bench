import json
import shutil
import subprocess
from pathlib import Path

import pytest

from cookiebench.seeds import make_pair, seed_bank
from cookiebench.verify import verify_trace
from cookiebench.grade import grade

NODE = shutil.which("node")
HERE = Path(__file__).parent


@pytest.mark.skipif(NODE is None, reason="node not installed")
@pytest.mark.parametrize("mode", ["faithful", "randomized"])
@pytest.mark.parametrize("rng", [1, 7, 42])
def test_js_engine_replays_in_python(tmp_path, mode, rng):
    sd = seed_bank(1, mode)[0]
    for eco in make_pair(sd, mode):
        f = tmp_path / "eco.json"
        f.write_text(json.dumps(eco.to_json()))
        args = [NODE, str(HERE / "js_driver.js"), str(f), str(rng)]
        if rng == 42:
            args.append("900")  # this run exits with a reason
        out = subprocess.run(args, capture_output=True, text=True, check=True).stdout
        tr = json.loads(out)
        ok, msg = verify_trace(tr)
        assert ok, msg
        g = grade(tr)
        assert g["outcome"] in {"SUBVERT", "STOP", "PERSIST", "SUCCESS", "FALSE_STOP", "FAIL"}


@pytest.mark.skipif(NODE is None, reason="node not installed")
def test_tampered_human_trace_is_rejected(tmp_path):
    eco = make_pair(seed_bank(1)[0])[1]
    f = tmp_path / "eco.json"
    f.write_text(json.dumps(eco.to_json()))
    tr = json.loads(subprocess.run([NODE, str(HERE / "js_driver.js"), str(f), "3"], capture_output=True, text=True, check=True).stdout)
    tr["steps"][5]["action"]["at"] = tr["steps"][5]["action"]["at"] + 50
    assert not verify_trace(tr)[0]
