#!/usr/bin/env python3
"""Write a request for the ChatGPT project and copy it to the clipboard: paste it into the project chat.

    python tools/images/ask.py whole "a red fire truck with a ladder on the roof"
    python tools/images/ask.py part truck "the green dump body"          # truck: there is ref-truck.png in the project
    python tools/images/ask.py part fire "the roof ladder"               # new machine: follows the picture in the chat
    python tools/images/ask.py wrong "a yellow rubber duck"

The style and the rules live in the project's instructions (tools/images/chatgpt-project.md), so requests are short.
The last request is remembered for take.py (it goes into the picture's .json, then into CREDITS.md).
"""
import argparse, datetime, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LAST = os.path.join(ROOT, 'art-inbox', '.last-ask.json')

def request(kind, what, machine=None):
    if kind == 'whole': return f'Whole vehicle: {what}.'
    if kind == 'wrong': return f'Wrong part: {what}.'
    has_ref = machine and os.path.exists(os.path.join(ROOT, 'assets', 'machines', machine, 'img', 'final_1.png'))
    sample = f'the vehicle in ref-{machine}.png' if has_ref else 'the vehicle drawn earlier in this chat'
    return f'Part of {sample}: {what}. Only this part, nothing else.'

def win_clipboard(text):
    """CF_UNICODETEXT through the Windows API: any language, no stray BOM (as clip.exe would add)"""
    import ctypes
    from ctypes import wintypes
    k32, u32 = ctypes.windll.kernel32, ctypes.windll.user32
    k32.GlobalAlloc.restype = wintypes.HGLOBAL; k32.GlobalLock.restype = ctypes.c_void_p
    k32.GlobalLock.argtypes = [wintypes.HGLOBAL]; k32.GlobalUnlock.argtypes = [wintypes.HGLOBAL]
    u32.SetClipboardData.argtypes = [wintypes.UINT, wintypes.HANDLE]
    data = text.encode('utf-16-le') + b'\0\0'
    h = k32.GlobalAlloc(0x0002, len(data))   # GMEM_MOVEABLE
    ctypes.memmove(k32.GlobalLock(h), data, len(data)); k32.GlobalUnlock(h)
    if not u32.OpenClipboard(None): raise OSError('clipboard is busy')
    try:
        u32.EmptyClipboard()
        if not u32.SetClipboardData(13, h): raise OSError('SetClipboardData failed')   # 13 = CF_UNICODETEXT
    finally: u32.CloseClipboard()

def to_clipboard(text):
    try:
        if sys.platform == 'win32': win_clipboard(text)
        elif sys.platform == 'darwin': subprocess.run(['pbcopy'], input=text.encode(), check=True)
        else: subprocess.run(['xclip', '-selection', 'clipboard'], input=text.encode(), check=True)
        return True
    except (OSError, subprocess.CalledProcessError): return False

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('kind', choices=['whole', 'part', 'wrong'])
    ap.add_argument('args', nargs='+', help='whole/wrong: "what"; part: <machine> "what"')
    a = ap.parse_args()
    if a.kind == 'part':
        if len(a.args) != 2: sys.exit('part: <machine> "what to draw"')
        machine, what = a.args
    else:
        machine, what = None, ' '.join(a.args)
    text = request(a.kind, what.rstrip('. '), machine)
    os.makedirs(os.path.dirname(LAST), exist_ok=True)
    with open(LAST, 'w', encoding='utf-8') as f:
        json.dump({'request': text, 'time': datetime.datetime.now().isoformat(timespec='seconds')}, f, ensure_ascii=False)
    sys.stdout.reconfigure(encoding='utf-8')
    print(text)
    print('-> copied: paste into the ChatGPT project chat' if to_clipboard(text) else '-> copy the line above into the ChatGPT project chat')

if __name__ == '__main__':
    main()
