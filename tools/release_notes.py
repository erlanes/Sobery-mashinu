#!/usr/bin/env python3
"""Versions in CHANGELOG.md.

    python3 tools/release_notes.py 2.1.0     the section of one version (the text of its GitHub Release)
    python3 tools/release_notes.py --latest  the newest released version, e.g. 2.1.0 (CI tags it when it has no tag yet)

Fails when the version has no section: rename «Не выпущено» to «[2.1.0] — date» to release.
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def changelog():
    return open(os.path.join(ROOT, 'CHANGELOG.md'), encoding='utf-8').read()

def notes(version):
    m = re.search(rf'^## \[{re.escape(version)}\][^\n]*\n(.*?)(?=^## |\Z)', changelog(), re.S | re.M)
    if not m or not m.group(1).strip(): sys.exit(f'CHANGELOG.md has no section for {version}')
    return m.group(1).strip() + '\n'

def latest():
    """the first «## [X.Y.Z]» heading: sections go newest first, «Не выпущено» is skipped"""
    m = re.search(r'^## \[(\d+\.\d+\.\d+)\]', changelog(), re.M)
    if not m: sys.exit('CHANGELOG.md has no released version')
    return m.group(1)

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stdout.write(latest() + '\n' if sys.argv[1:] == ['--latest'] else notes(sys.argv[1]))
