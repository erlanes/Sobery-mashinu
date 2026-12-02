#!/usr/bin/env python3
"""Draw picture variants with OpenAI's image model (the one ChatGPT uses) into art-inbox/<machine>/.

    python tools/images/generate.py fire whole "a red fire truck with a ladder on the roof" -n 3
    python tools/images/generate.py fire ladder "only the ladder of this fire truck" --ref assets/machines/fire/img/final_1.png
    python tools/images/generate.py fire bg "a town street with houses, wide" --opaque --size 1536x1024 --no-style

The common style (tools/images/style.txt) goes before the prompt. --ref pictures are shown to the model as the
sample to follow (colours, outlines), e.g. the finished machine when drawing one of its parts.
Every picture gets a .json next to it: prompt, model, date (for CREDITS.md).

Needs: pip install openai, and the key in the OPENAI_API_KEY environment variable (never in the repository).
The model: OPENAI_IMAGE_MODEL or --model (default chatgpt-image-latest). Each picture is a paid request.
"""
import argparse, base64, datetime, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
INBOX = os.path.join(ROOT, 'art-inbox')
STYLE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'style.txt')

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('machine', help='machine folder name, e.g. fire')
    ap.add_argument('role', help='what the picture is, e.g. whole, ladder, wheel, bg')
    ap.add_argument('prompt', help='what to draw (English works best)')
    ap.add_argument('--ref', action='append', default=[], help='a picture to follow in style (can repeat)')
    ap.add_argument('-n', type=int, default=1, help='variants, 1-4')
    ap.add_argument('--size', default='1024x1024', choices=['1024x1024', '1536x1024', '1024x1536', 'auto'])
    ap.add_argument('--quality', default='high', choices=['low', 'medium', 'high'])
    ap.add_argument('--opaque', action='store_true', help='keep a background (for scene backgrounds)')
    ap.add_argument('--no-style', action='store_true', help='do not add tools/images/style.txt')
    ap.add_argument('--model', default=os.environ.get('OPENAI_IMAGE_MODEL', 'chatgpt-image-latest'))
    a = ap.parse_args()
    if not 1 <= a.n <= 4: sys.exit('-n: 1 to 4 variants')
    for r in a.ref:
        if not os.path.exists(r): sys.exit(f'--ref: no such file {r}')
    if not os.environ.get('OPENAI_API_KEY'): sys.exit('OPENAI_API_KEY is not set (docs/images.md: how to get and set the key)')
    try:
        import openai
    except ImportError: sys.exit('pip install openai')

    style = '' if a.no_style else open(STYLE, encoding='utf-8').read().strip()
    if a.opaque: style = style.replace('Transparent background, no ground, no shadow under it.', '')
    prompt = (style + '\n\n' + a.prompt).strip()
    kw = dict(model=a.model, prompt=prompt, n=a.n, size=a.size, quality=a.quality, background='opaque' if a.opaque else 'transparent')

    client = openai.OpenAI()
    def call(**kw):
        if not a.ref: return client.images.generate(**kw)
        files = [open(r, 'rb') for r in a.ref]
        try: return client.images.edit(image=files, **kw)
        finally: [f.close() for f in files]
    try:
        res = call(**kw)
    except openai.BadRequestError as e:
        if 'background' not in str(e): raise
        print(f'note: {a.model} has no transparent background; drawing on plain white (prep.py --key-bg removes it)')
        kw.pop('background'); kw['prompt'] = prompt.replace('Transparent background', 'Plain flat white background')
        res = call(**kw)

    out = os.path.join(INBOX, a.machine); os.makedirs(out, exist_ok=True)
    stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    meta = {'model': a.model, 'prompt': a.prompt, 'style': not a.no_style, 'ref': a.ref, 'size': a.size,
            'date': datetime.date.today().isoformat()}
    for i, d in enumerate(res.data, 1):
        f = os.path.join(out, f'{a.role}-{stamp}-{i}.png')
        with open(f, 'wb') as fh: fh.write(base64.b64decode(d.b64_json))
        with open(f[:-4] + '.json', 'w', encoding='utf-8') as fh: json.dump(meta, fh, ensure_ascii=False, indent=1)
        print(os.path.relpath(f, ROOT))

if __name__ == '__main__':
    main()
