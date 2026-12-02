#!/usr/bin/env python3
"""Turn a downloaded/recorded sound effect into a game sound.

    python3 tools/audio/prep_sfx.py <file> <name> [--start S] [--end E] [--fade F] [--lufs L] [--loop]

Cuts [start, end] seconds, fades the end out over F s (default 0.2), sets loudness (default -20 LUFS;
loud hits like crashes ~ -16, quiet background loops ~ -24), mono 80 kbit/s mp3.
Result: assets/audio/sfx/<name>.mp3 — play it in the code with sfx('<name>') or sfxLoop('<name>').
Add the source and its licence to CREDITS.md. Needs ffmpeg.
"""
import argparse, os, re, subprocess, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def loudness(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])

def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('file'); a.add_argument('name')
    a.add_argument('--start', type=float, default=0); a.add_argument('--end', type=float, required=True)
    a.add_argument('--fade', type=float, default=.2); a.add_argument('--lufs', type=float, default=-20)
    a.add_argument('--loop', action='store_true', help='very short fades at both ends, for sounds that repeat')
    o = a.parse_args()
    fi, fo = (.02, .02) if o.loop else (.005, o.fade)
    out = os.path.join(ROOT, 'assets', 'audio', 'sfx', o.name + '.mp3')
    with tempfile.TemporaryDirectory() as tmp:
        w = os.path.join(tmp, 'x.wav'); d = o.end - o.start
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', o.file, '-af', f'atrim=start={o.start}:end={o.end},asetpts=PTS-STARTPTS,'
                        f'afade=t=in:d={fi},afade=t=out:st={d - fo}:d={fo}', '-ac', '1', '-ar', '44100', w], check=True)
        g = o.lufs - loudness(w)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'volume={g:.2f}dB,alimiter=limit=0.89:level=false', '-ac', '1', '-b:a', '80k', out], check=True)
    print(f'{out}  ({loudness(out):.1f} LUFS)')

if __name__ == '__main__': main()
