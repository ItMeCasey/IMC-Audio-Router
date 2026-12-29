"""Generates Chrome Web Store and Firefox AMO promo art and screenshots into store-assets/.
Run: python tools/make_store_art.py"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(ROOT, 'store-assets')
os.makedirs(OUT, exist_ok=True)

IRON = '#222A2A'
IRON_D = '#1A2020'
IRON_DD = '#141919'
TEAL = '#4FBBBC'
ORANGE = '#F39120'
RUST = '#EC4624'
CREAM = '#E2DAC2'
CREAM_B = '#F6F0DF'
MUTED = '#9AA39F'
LINE = '#46504F'


def font(size, bold=False):
    candidates = [
        r'C:\Windows\Fonts\segoeuib.ttf' if bold else r'C:\Windows\Fonts\segoeui.ttf',
        r'C:\Windows\Fonts\arialbd.ttf' if bold else r'C:\Windows\Fonts\arial.ttf',
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def draw_icon(size):
    ss = 6
    s = size * ss
    u = s / 100.0
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([s * 0.02, s * 0.02, s * 0.98, s * 0.98], radius=s * 0.22, fill=IRON_D, outline=LINE, width=max(int(2 * u), 1))
    d.polygon([(18 * u, 38 * u), (34 * u, 38 * u), (52 * u, 22 * u), (52 * u, 78 * u), (34 * u, 62 * u), (18 * u, 62 * u)], fill=CREAM)
    w = max(int(5.2 * u), 1)
    d.arc([40 * u, 30 * u, 72 * u, 70 * u], -50, 50, fill=ORANGE, width=w)
    d.arc([40 * u, 14 * u, 92 * u, 86 * u], -48, 48, fill=TEAL, width=w)
    return im.resize((size, size), Image.LANCZOS)


def draw_bg_grid(im, spacing=40, color=(255, 255, 255, 8)):
    ov = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    w, h = im.size
    for x in range(0, w, spacing):
        d.line([(x, 0), (x, h)], fill=color, width=1)
    for y in range(0, h, spacing):
        d.line([(0, y), (w, y)], fill=color, width=1)
    return Image.alpha_composite(im.convert('RGBA'), ov)


def draw_popup_card(d, x, y, w=344):
    # Outer popup shadow + body
    d.rounded_rectangle([x + 8, y + 10, x + w + 8, y + 365 + 10], radius=8, fill=(0, 0, 0, 130))
    d.rectangle([x, y, x + w, y + 365], fill=IRON, outline=LINE, width=2)
    # Header
    d.rectangle([x, y, x + w, y + 38], fill=IRON_D)
    d.rectangle([x, y + 35, x + w, y + 39], fill=ORANGE)
    d.text((x + 14, y + 10), 'AUDIO ROUTER', font=font(13, True), fill=CREAM)
    d.text((x + w - 68, y + 11), '2 routed', font=font(11, True), fill=ORANGE)
    # State row
    cy = y + 52
    d.rectangle([x + 12, cy, x + w - 76, cy + 32], fill=IRON_D)
    d.rectangle([x + 12, cy, x + 16, cy + 32], fill=ORANGE)
    d.text((x + 24, cy + 8), 'Voicemeeter AUX Input', font=font(12), fill=CREAM)
    d.rectangle([x + w - 68, cy, x + w - 12, cy + 32], outline=LINE, width=2)
    d.text((x + w - 58, cy + 8), 'MUTE', font=font(11, True), fill=CREAM)
    # Dropdown
    cy += 42
    d.rectangle([x + 12, cy, x + w - 12, cy + 32], fill=IRON_D, outline=LINE, width=2)
    d.text((x + 22, cy + 8), 'Voicemeeter AUX Input (VB-Audio)', font=font(12), fill=CREAM)
    d.text((x + w - 28, cy + 6), 'v', font=font(12, True), fill=MUTED)
    # Saved bar
    cy += 42
    d.rectangle([x + 12, cy, x + w - 12, cy + 28], fill='#33281A', outline='#7F511A', width=1)
    d.text((x + 20, cy + 6), 'Saved: Voicemeeter AUX Input', font=font(11), fill=CREAM)
    # Divider + All tabs header
    cy += 40
    d.line([(x + 12, cy), (x + w - 12, cy)], fill='#354040', width=1)
    cy += 10
    d.text((x + 12, cy + 1), 'ALL TABS', font=font(11, True), fill='#B5BDB9')
    # Toggle switch ON
    d.rounded_rectangle([x + w - 126, cy, x + w - 96, cy + 16], radius=8, fill='#203C3C', outline=TEAL, width=1)
    d.ellipse([x + w - 110, cy + 3, x + w - 100, cy + 13], fill=TEAL)
    d.text((x + w - 90, cy + 1), 'HIDE DEFAULT', font=font(10, True), fill='#B5BDB9')
    # Tab rows
    rows = [
        ('YouTube - Lo-fi Mix', 'Voicemeeter AUX Input', ORANGE, False, True),
        ('Twitch - Stream', 'Speakers (USB Audio)', ORANGE, False, True),
        ('Discord Web', 'MUTED', RUST, True, False),
    ]
    cy += 26
    for title, sub, col, is_muted, is_routed in rows:
        d.rectangle([x + 12, cy, x + w - 12, cy + 44], fill=IRON_D)
        d.rectangle([x + 12, cy, x + 16, cy + 44], fill=col)
        d.text((x + 24, cy + 6), title, font=font(12, True), fill=CREAM)
        d.text((x + 24, cy + 23), sub, font=font(10), fill=col)
        if is_routed:
            d.rectangle([x + w - 82, cy + 11, x + w - 38, cy + 33], outline=LINE, width=1)
            d.text((x + w - 74, cy + 15), 'MUTE', font=font(10, True), fill=CREAM)
            d.rectangle([x + w - 34, cy + 11, x + w - 16, cy + 33], outline=LINE, width=1)
            d.text((x + w - 28, cy + 14), 'x', font=font(11, True), fill=CREAM)
        else:
            d.rectangle([x + w - 70, cy + 11, x + w - 16, cy + 33], fill=RUST)
            d.text((x + w - 63, cy + 15), 'UNMUTE', font=font(9, True), fill=IRON_D)
        cy += 50


def make_promo_small():
    W, H = 440, 280
    im = draw_bg_grid(Image.new('RGBA', (W, H), IRON_D))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 6], fill=ORANGE)
    d.rectangle([0, H - 6, W, H], fill=TEAL)
    icon = draw_icon(88)
    im.alpha_composite(icon, ((W - 88) // 2, 34))
    title = 'IMC AUDIO ROUTER'
    ft = font(26, True)
    tw = d.textlength(title, font=ft)
    d.text(((W - tw) / 2, 138), title, font=ft, fill=CREAM_B)
    sub = 'Route any tab to any audio device'
    fs = font(15)
    sw = d.textlength(sub, font=fs)
    d.text(((W - sw) / 2, 178), sub, font=fs, fill=TEAL)
    tag = 'PER-TAB MUTE  •  SAVED DEVICES  •  CHROME & FIREFOX'
    ftg = font(11, True)
    tgw = d.textlength(tag, font=ftg)
    d.text(((W - tgw) / 2, 224), tag, font=ftg, fill=MUTED)
    im.convert('RGB').save(os.path.join(OUT, 'promo-small-440x280.png'))


def make_promo_marquee():
    W, H = 1400, 560
    im = draw_bg_grid(Image.new('RGBA', (W, H), IRON_D), spacing=48)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 8], fill=ORANGE)
    d.rectangle([0, H - 8, W, H], fill=TEAL)
    # Left branding
    icon = draw_icon(112)
    im.alpha_composite(icon, (90, 96))
    d.text((90, 232), 'IMC AUDIO ROUTER', font=font(54, True), fill=CREAM_B)
    d.text((90, 304), 'Route individual browser tabs to any output device.', font=font(26), fill=TEAL)
    d.text((90, 348), 'Keep music & videos out of your stream VOD with Voicemeeter.', font=font(22), fill=MUTED)
    # Pills
    px = 90
    for txt, col in [('PER-TAB ROUTING', ORANGE), ('QUICK MUTE', RUST), ('SAVED DEVICES', TEAL)]:
        f = font(15, True)
        tw = d.textlength(txt, font=f)
        d.rounded_rectangle([px, 412, px + tw + 34, 452], radius=20, fill=IRON, outline=col, width=2)
        d.text((px + 17, 422), txt, font=f, fill=CREAM_B)
        px += int(tw) + 48
    # Right popup preview
    draw_popup_card(d, 956, 94, w=344)
    im.convert('RGB').save(os.path.join(OUT, 'promo-marquee-1400x560.png'))


def make_screenshot_1():
    W, H = 1280, 800
    im = draw_bg_grid(Image.new('RGBA', (W, H), IRON_D), spacing=44)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 8], fill=ORANGE)
    icon = draw_icon(72)
    im.alpha_composite(icon, (76, 72))
    d.text((168, 76), 'IMC AUDIO ROUTER', font=font(28, True), fill=TEAM if False else CREAM_B)
    d.text((168, 112), 'Chrome  •  Edge  •  Firefox', font=font(18), fill=TEAL)
    d.text((76, 200), 'Send any tab to', font=font(54, True), fill=CREAM_B)
    d.text((76, 266), 'its own audio device.', font=font(54, True), fill=ORANGE)
    bullets = [
        ('Route multiple tabs at once', 'Put YouTube on Voicemeeter AUX and game chat on headphones.'),
        ('One-click Mute per tab', 'Mute or unmute any tab directly from the popup.'),
        ('Remembers preferred devices', 'Saves your choice per site with a 1-click Route button.'),
        ('All-tabs view + Hide default', 'See routed, muted, and playing tabs at a glance.'),
    ]
    by = 378
    for head, desc in bullets:
        d.rectangle([76, by + 4, 84, by + 50], fill=TEAL)
        d.text((100, by), head, font=font(22, True), fill=CREAM_B)
        d.text((100, by + 30), desc, font=font(16), fill=MUTED)
        by += 78
    # Popup mockup on right
    draw_popup_card(d, 840, 198, w=344)
    im.convert('RGB').save(os.path.join(OUT, 'screenshot-1-routing-1280x800.png'))


def make_screenshot_2():
    W, H = 1280, 800
    im = draw_bg_grid(Image.new('RGBA', (W, H), IRON_D), spacing=44)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 8], fill=TEAL)
    d.text((76, 78), 'NEVER WONDER WHERE AUDIO IS GOING', font=font(20, True), fill=TEAL)
    d.text((76, 116), 'Bold Tab-Switch Alerts', font=font(54, True), fill=CREAM_B)
    d.text((76, 186), 'When you switch to a muted or rerouted tab, a clear non-blocking banner flashes briefly.', font=font(22), fill=MUTED)

    # Banner 1: Routed
    bx, by, bw, bh = 160, 290, 960, 96
    d.rounded_rectangle([bx + 6, by + 8, bx + bw + 6, by + bh + 8], radius=12, fill=(0, 0, 0, 150))
    d.rounded_rectangle([bx, by, bx + bw, by + bh], radius=12, fill=IRON_DD, outline=ORANGE, width=4)
    d.rectangle([bx + 4, by + 4, bx + 18, by + bh - 4], fill=ORANGE)
    d.text((bx + 48, by + 26), 'AUDIO  →  Voicemeeter AUX Input (VB-Audio)', font=font(34, True), fill=CREAM_B)

    # Banner 2: Muted
    by2 = 434
    d.rounded_rectangle([bx + 6, by2 + 8, bx + bw + 6, by2 + bh + 8], radius=12, fill=(0, 0, 0, 150))
    d.rounded_rectangle([bx, by2, bx + bw, by2 + bh], radius=12, fill='#2A1210', outline=RUST, width=4)
    d.rectangle([bx + 4, by2 + 4, bx + 18, by2 + bh - 4], fill=RUST)
    d.text((bx + 48, by2 + 26), 'MUTED  •  TAB MUTED', font=font(34, True), fill='#FFD5CC')

    # Banner 3: Reminder
    by3 = 582
    d.rounded_rectangle([bx, by3, bx + bw, by3 + 112], radius=8, fill=IRON, outline=LINE, width=2)
    d.rectangle([bx, by3, bx + 8, by3 + 112], fill=TEAL)
    d.text((bx + 32, by3 + 18), 'AUDIO ROUTER  •  REMINDER', font=font(15, True), fill=TEAL)
    d.text((bx + 32, by3 + 48), 'Saved device: Voicemeeter AUX Input — click toolbar icon.', font=font(20), fill=CREAM)
    d.rectangle([bx + bw - 260, by3 + 38, bx + bw - 160, by3 + 74], outline=LINE, width=2)
    d.text((bx + bw - 236, by3 + 47), 'GOT IT', font=font(14, True), fill=CREAM)
    d.rectangle([bx + bw - 146, by3 + 38, bx + bw - 24, by3 + 74], fill=RUST)
    d.text((bx + bw - 134, by3 + 47), 'HIDE FOREVER', font=font(13, True), fill=IRON_D)

    im.convert('RGB').save(os.path.join(OUT, 'screenshot-2-alerts-1280x800.png'))


if __name__ == '__main__':
    draw_icon(512).save(os.path.join(OUT, 'logo-512x512.png'))
    make_promo_small()
    make_promo_marquee()
    make_screenshot_1()
    make_screenshot_2()
    print('Generated store assets in:', OUT)
    for f in sorted(os.listdir(OUT)):
        print(' -', f)
