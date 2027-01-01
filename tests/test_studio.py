"""Fighter Studio's page is fresh, and its GML matches the Python builder."""
import base64
import io
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / ".claude/skills/build-roa-fighter"
sys.path[:0] = [str(SKILL / "scripts"), str(ROOT / "tools")]
import forge
import build_studio

CAST = json.loads((SKILL / "studio/cast.json").read_text())
PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGP4DwQACfsD/fteaysAAAAASUVORK5CYII="
MAKE = """
import * as c from %s
import { readFileSync } from 'node:fs'
const cast = JSON.parse(readFileSync(%s)), d = c.blankProject('Fixture', 'Test only')
for (const s of c.SLOTS) for (const who of Object.keys(cast.records)) { if (d.moves[s].mode === 'grid') break
  for (const v of cast.records[who][s] || []) { try { Object.assign(d.moves[s], { grid: c.fromReference(s, v), mode: 'grid', action: 'fixture' }); break } catch {} } }
delete d.moves.dspecial.grid; d.moves.jab.grid.windows[0].AG_WINDOW_HAS_SFX = 1; d.moves.jab.grid.windows[0].AG_WINDOW_SFX = { asset: 'sfx_swipe_weak1' }; d.moves.jab.grid.chain = [1]; d.moves.jab.grid.boxes[0].HG_VISUAL_EFFECT = { effect: 'fx_hit' }; d.effects = { fx_hit: { length: 20 } }
Object.assign(d.moves.dspecial, { mode: 'simple', action: 'fixture', timing: [5, 4, 6], poses: [2, 1, 2], box: [30, -30, 40, 40], velocity: [2, 0], damage: 5, angle: 45, base: 6, growth: 0.5, pause: 5, landing: 0 })
console.log(JSON.stringify(d))
"""


class StudioTests(unittest.TestCase):
    def test_page_is_fresh(self):
        for path, text in build_studio.outputs().items():
            self.assertTrue(Path(path).read_text(encoding="utf-8") == text, f"{path} is stale. Run python tools/build_studio.py")

    def test_same_scripts_from_both_builders(self):
        if not shutil.which("node"):
            self.skipTest("Node is not installed")
        code = MAKE % (json.dumps((SKILL / "studio/core.mjs").as_uri()), json.dumps(str(SKILL / "studio/cast.json")))
        made = subprocess.run(["node", "--input-type=module", "-e", code], capture_output=True, text=True, check=True).stdout
        # Every line sets a different field, so order does not matter.
        plain = lambda p: sorted(x for x in p.read_text().splitlines() if x.strip() and not x.startswith("//"))
        with tempfile.TemporaryDirectory() as t, redirect_stdout(io.StringIO()):
            t = Path(t); (t / "p").mkdir(); (t / "p/fighter.json").write_text(made)
            (t / "p/art").mkdir()
            (t / "p/art/fx_hit_strip1.png").write_bytes(base64.b64decode(PIXEL))
            forge.build(t / "p", t / "a")
            subprocess.run(["node", str(SKILL / "scripts/studio.mjs"), "fighter", str(t / "p"), str(t / "b")], check=True, capture_output=True)
            scripts = list((t / "a/attacks").glob("*.gml"))
            self.assertGreaterEqual(len(scripts), 17)
            for p in scripts:
                self.assertEqual(plain(p), plain(t / "b/fixture/scripts/attacks" / p.name), p.name)
            self.assertIn("asset_get", (t / "a/attacks/jab.gml").read_text())
            check = subprocess.run([sys.executable, str(SKILL / "scripts/forge.py"), "check", str(t / "b/fixture"), "--project", str(t / "p"), "--strict"], capture_output=True, text=True)
            self.assertEqual(check.returncode, 0, check.stdout + check.stderr)


if __name__ == "__main__":
    unittest.main()
