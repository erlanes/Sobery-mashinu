#!/usr/bin/env python3
"""Print the CHANGELOG.md section of one version (the text of its GitHub Release).

    python3 tools/release_notes.py 2.1.0

Fails when the version has no section: rename «Не выпущено» to «[2.1.0] — date» before tagging.
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def notes(version):
    text = open(os.path.join(ROOT, 'CHANGELOG.md'), encoding='utf-8').read()
    m = re.search(rf'^## \[{re.escape(version)}\][^\n]*\n(.*?)(?=^## |\Z)', text, re.S | re.M)
    if not m or not m.group(1).strip(): sys.exit(f'CHANGELOG.md has no section for {version}')
    return m.group(1).strip() + '\n'

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stdout.write(notes(sys.argv[1]))
