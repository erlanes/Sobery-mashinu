#!/usr/bin/env python3
"""Clean up a voice recording and save it as a game clip.

    python3 tools/audio/clean_voice.py <recording> <clip-name> [--start S] [--end E] [--auto] [--voice kid]

  <recording>  any audio file (m4a, wav, mp3...). Cut out one phrase with --start/--end (seconds); keep a little air
               before and after the words so nothing is clipped.
  <clip-name>  the role of the clip, e.g. introDog, winBull, horns (never the file's original name);
               a second take of the same phrase is <role>_2 (one of them is picked at random in the game).
  --auto       find the words by silence detection and keep 0.2 s of air around them (instead of --start/--end).
  --voice kid  the second voice (the son): saved to assets/audio/voice-kid/ under the same role names.
Result: assets/audio/voice/<clip-name>.mp3 (voice-kid/ with --voice kid) — noise removed (RNNoise), gentle EQ and compression,
loudness -16 LUFS, mono 64 kbit/s. Needs ffmpeg.
"""
import argparse, os, re, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
MODEL = os.path.join(HERE, 'models', 'sh.rnnn')
# a path inside an ffmpeg filter: forward slashes, the drive colon escaped, quoted (spaces) — or Windows paths break the filter
MODEL_ARG = "'" + MODEL.replace('\\', '/').replace(':', '\\:') + "'"
CHAIN = ("aresample=48000,highpass=f=80,arnndn=m={m}:mix=0.9,afftdn=nr=8:nf=-40:tn=1,deesser=i=0.35:m=0.5:f=0.5,"
         "equalizer=f=180:t=q:w=0.8:g=2,equalizer=f=450:t=q:w=1.2:g=-2,equalizer=f=3800:t=q:w=1.0:g=2.5,highshelf=f=9000:g=1.5,"
         "acompressor=threshold=-22dB:ratio=2.5:attack=6:release=90:makeup=4")

def loudness(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])

def duration(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    return float(r.stdout.strip())

def speech_bounds(path, floor=-38, gap=0.12):
    """(start, end) of the words in a recording: the first and the last moment above `floor` dB"""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', f'highpass=f=100,silencedetect=n={floor}dB:d={gap}', '-f', 'null', '-'],
                       capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    dur = float(re.search(r'Duration: (\d+):(\d+):([\d.]+)', r).group(3)) + 60 * float(re.search(r'Duration: (\d+):(\d+)', r).group(2))
    starts = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', r)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    begin = ends[0] if starts and starts[0] <= 0.05 and ends else 0.0          # leading silence
    finish = starts[-1] if starts and (len(ends) < len(starts)) else dur       # trailing silence (no end before EOF)
    return max(0.0, begin - 0.2), min(dur, finish + 0.25)

def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('recording'); a.add_argument('name'); a.add_argument('--start', type=float); a.add_argument('--end', type=float)
    a.add_argument('--auto', action='store_true'); a.add_argument('--voice', choices=['dad', 'kid'], default='dad')
    o = a.parse_args()
    if o.auto: o.start, o.end = speech_bounds(o.recording); print(f'words: {o.start:.2f}..{o.end:.2f} s')
    out = os.path.join(ROOT, 'assets', 'audio', 'voice' if o.voice == 'dad' else 'voice-kid', o.name + '.mp3')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    trim = ''
    if o.start is not None or o.end is not None:   # atrim, not -ss: -ss together with afade gave silent clips
        trim = f"atrim={'start=%s' % o.start if o.start is not None else ''}{':' if o.start is not None and o.end is not None else ''}{'end=%s' % o.end if o.end is not None else ''},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,"
    # the filters' flush at the end of the stream sometimes leaves ~10 ms of full-scale garbage (a click after every phrase):
    # pad with silence so it lands in the padding, cut the padding off and fade the end out
    n = (o.end if o.end is not None else duration(o.recording)) - (o.start or 0)
    tail = f',atrim=end={n:.3f},afade=t=out:st={max(0, n - 0.06):.3f}:d=0.06'
    with tempfile.TemporaryDirectory() as tmp:
        w = os.path.join(tmp, 'x.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', o.recording, '-af', trim + 'apad=pad_dur=0.4,' + CHAIN.format(m=MODEL_ARG) + tail, w], check=True)
        g = -16 - loudness(w)
        for _ in range(3):   # the limiter takes some loudness off peaky voices (the child's): add it back, up to 3 tries
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'volume={g:.2f}dB,alimiter=limit=0.84:attack=3:release=50:level=false,'
                            'agate=threshold=0.005:ratio=3:range=0.08:attack=4:release=180:knee=4,aresample=44100', '-ac', '1', '-b:a', '64k', out], check=True)
            miss = -16 - loudness(out)
            if abs(miss) < 0.6: break
            g += miss
    print(f'{out}  ({loudness(out):.1f} LUFS)')

if __name__ == '__main__': main()
