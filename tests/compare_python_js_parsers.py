from pathlib import Path
import importlib.util
import json
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]
SERVER_PATH=ROOT/'app'/'server.py'
FIXTURE_ROOT=ROOT/'tests'/'fixtures'/'runelite'
LOG=FIXTURE_ROOT/'raid-data-tracker'/'cox'/'raid_tracker_data.log'

spec=importlib.util.spec_from_file_location('cox_server',SERVER_PATH)
server=importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)
server.CONFIG['runeliteRoot']=str(FIXTURE_ROOT)
server.CONFIG['account']=''
py=server.load_raids(skip_screenshot_attach=True)

completed=subprocess.run(
    ['node',str(ROOT/'tests'/'dump_js_parser.js'),str(LOG)],
    check=True,capture_output=True,text=True
)
js=json.loads(completed.stdout)

assert py['records']==js['records'], 'Python and browser parser records differ'
assert py['recordCount']==js['recordCount']
assert py['skippedLines']==js['skippedLines']
print('Python/JavaScript parser parity passed')
