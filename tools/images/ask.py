#!/usr/bin/env python3
"""Write a request for the ChatGPT project and copy it to the clipboard: paste it into the project chat.

    python tools/images/ask.py whole "a red fire truck with a ladder on the roof"
    python tools/images/ask.py part truck "the green dump body"          # truck: there is ref-truck.png in the project
    python tools/images/ask.py part fire "the roof ladder"               # new machine: follows the picture in the chat
    python tools/images/ask.py wrong "a yellow rubber duck"

Attach the picture it names to the same message (the folder opens with it selected): ChatGPT follows an attached
sample far better than the project's files. The style is repeated in every request for the same reason.
The last request is remembered for take.py (it goes into the picture's .json, then into CREDITS.md).
"""
import argparse, datetime, json, os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LAST = os.path.join(ROOT, 'art-inbox', '.last-ask.json')

# repeated in every request: the project's instructions alone were not enough (the first try came out realistic)
STYLE = ('Style: flat 2D cartoon for a toddler game, exactly like {sample}: thick dark navy outlines, '
         'bright saturated colours, simple soft shading. NOT realistic, NOT 3D, NOT a photo. '
         'Transparent background, no text.')
STYLE_SAMPLE = 'truck'   # the style sample attached to requests for new things

def ref_file(machine):
    """art-inbox/refs/ref-<machine>.png (made from the game's picture if missing), or None for a machine not in the game yet"""
    src = os.path.join(ROOT, 'assets', 'machines', machine, 'img', 'final_1.png')
    if not os.path.exists(src): return None
    dst = os.path.join(ROOT, 'art-inbox', 'refs', f'ref-{machine}.png')
    if not os.path.exists(dst): os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy(src, dst)
    return dst

def request(kind, what, machine=None):
    """(the text, the picture to attach to the message or None)"""
    if kind == 'part':
        ref = machine and ref_file(machine)
        if ref:
            return (f'Part of the attached vehicle: {what}. Draw ONLY this part, separately, in exactly the same position, '
                    f'angle and orientation as it has on the attached vehicle (the vehicle faces right), with the same colours. '
                    + STYLE.format(sample='the attached vehicle'), ref)
        return (f'Part of the vehicle drawn earlier in this chat: {what}. Draw ONLY this part, separately, in the same '
                f'position and orientation as on that vehicle (it faces right). ' + STYLE.format(sample='that vehicle'), None)
    sample = ref_file(STYLE_SAMPLE)
    note = ' The attached picture is only a style sample: do not copy its shape.'
    if kind == 'whole':
        return (f'Whole vehicle: {what}. Side view, facing right, friendly face with big round eyes on the front. '
                + STYLE.format(sample='the attached picture') + note, sample)
    return (f'Wrong part: {what}. One object. ' + STYLE.format(sample='the attached picture') + note, sample)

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
    ap.add_argument('--no-open', action='store_true', help='do not open the folder with the picture to attach')
    a = ap.parse_args()
    if a.kind == 'part':
        if len(a.args) != 2: sys.exit('part: <machine> "what to draw"')
        machine, what = a.args
    else:
        machine, what = None, ' '.join(a.args)
    text, attach = request(a.kind, what.rstrip('. '), machine)
    os.makedirs(os.path.dirname(LAST), exist_ok=True)
    with open(LAST, 'w', encoding='utf-8') as f:
        json.dump({'request': text, 'time': datetime.datetime.now().isoformat(timespec='seconds')}, f, ensure_ascii=False)
    sys.stdout.reconfigure(encoding='utf-8')
    print(text)
    print('-> copied: paste into the ChatGPT project chat' if to_clipboard(text) else '-> copy the line above into the ChatGPT project chat')
    if attach:
        print(f'-> and ATTACH this picture to the same message: {attach}')
        if sys.platform == 'win32' and not a.no_open: subprocess.Popen(['explorer', '/select,', attach])   # the folder opens with it selected

if __name__ == '__main__':
    main()
