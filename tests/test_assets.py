"""Static checks of src/ and assets/ (no browser)."""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'assets')
MACHINES = json.load(open(os.path.join(A, 'machines', 'machines.json'), encoding='utf-8'))
VOICE = {f[:-4] for f in os.listdir(os.path.join(A, 'audio', 'voice'))}
KID_VOICE = {f[:-4] for f in os.listdir(os.path.join(A, 'audio', 'voice-kid'))}

def test_every_machine_has_its_files():
    for m in MACHINES:
        for f in ('art.json', 'bg.svg', 'level.json'):
            assert os.path.exists(os.path.join(A, 'machines', m, f)), f'{m}/{f}'

def test_level_parts_fit_slots_and_finale_exists():
    finales = open(os.path.join(ROOT, 'src', 'js', 'finales', 'index.js'), encoding='utf-8').read()
    for m in MACHINES:
        lv = json.load(open(os.path.join(A, 'machines', m, 'level.json'), encoding='utf-8'))
        art = json.load(open(os.path.join(A, 'machines', m, 'art.json'), encoding='utf-8'))
        for p in lv['parts']:
            assert p['scene'] in lv['slots'], f"{m}: part {p['id']} goes to unknown slot {p['scene']}"
        for s in lv['slots']:
            assert s in art['slots'], f'{m}: slot {s} has no picture in art.json'
        assert re.search(rf"\b{lv['act']}:", finales), f"{m}: no finale '{lv['act']}' in ACTS"

def test_phrases_are_recorded():
    for m in MACHINES:
        lv = json.load(open(os.path.join(A, 'machines', m, 'level.json'), encoding='utf-8'))
        for kind, clips in lv['phrases'].items():
            for c in clips: assert c in VOICE or c in KID_VOICE, f'{m}: phrase {kind} -> {c}.mp3 missing in assets/audio/voice and voice-kid'

def test_embedded_files_exist():
    for dirpath, _, files in os.walk(A):
        for f in files:
            if f.endswith('.json'):
                for ref in re.findall(r'@file:([\w./-]+)', open(os.path.join(dirpath, f), encoding='utf-8').read()):
                    base = ROOT if ref.startswith('assets/') else dirpath
                    assert os.path.exists(os.path.join(base, ref)), f'{f}: {ref}'
