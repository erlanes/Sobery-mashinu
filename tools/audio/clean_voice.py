#!/usr/bin/env python3
"""Clean up a voice recording and save it as a game clip.

    python3 tools/audio/clean_voice.py <recording> <clip-name> [--start S] [--end E]

  <recording>  any audio file (m4a, wav, mp3...). Cut out one phrase with --start/--end (seconds); keep a little air
               before and after the words so nothing is clipped.
  <clip-name>  the role of the clip, e.g. introDog, winBull, horns (never the file's original name).
Result: assets/audio/voice/<clip-name>.mp3 — noise removed (RNNoise), gentle EQ and compression,
loudness -16 LUFS, mono 64 kbit/s. Needs ffmpeg.
"""
import argparse, os, re, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
MODEL = os.path.join(HERE, 'models', 'sh.rnnn')
CHAIN = ("aresample=48000,highpass=f=80,arnndn=m={m}:mix=0.9,afftdn=nr=8:nf=-40:tn=1,deesser=i=0.35:m=0.5:f=0.5,"
         "equalizer=f=180:t=q:w=0.8:g=2,equalizer=f=450:t=q:w=1.2:g=-2,equalizer=f=3800:t=q:w=1.0:g=2.5,highshelf=f=9000:g=1.5,"
         "acompressor=threshold=-22dB:ratio=2.5:attack=6:release=90:makeup=4")

def loudness(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])

def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('recording'); a.add_argument('name'); a.add_argument('--start', type=float); a.add_argument('--end', type=float)
    o = a.parse_args()
    out = os.path.join(ROOT, 'assets', 'audio', 'voice', o.name + '.mp3')
    trim = ''
    if o.start is not None or o.end is not None:   # atrim, not -ss: -ss together with afade gave silent clips
        trim = f"atrim={'start=%s' % o.start if o.start is not None else ''}{':' if o.start is not None and o.end is not None else ''}{'end=%s' % o.end if o.end is not None else ''},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,"
    with tempfile.TemporaryDirectory() as tmp:
        w = os.path.join(tmp, 'x.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', o.recording, '-af', trim + CHAIN.format(m=MODEL), w], check=True)
        g = -16 - loudness(w)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'volume={g:.2f}dB,alimiter=limit=0.84:attack=3:release=50:level=false,'
                        'agate=threshold=0.005:ratio=3:range=0.08:attack=4:release=180:knee=4,aresample=44100', '-ac', '1', '-b:a', '64k', out], check=True)
    print(f'{out}  ({loudness(out):.1f} LUFS)')

if __name__ == '__main__': main()
