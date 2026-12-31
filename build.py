"""Build the repository player and the portable single-file edition."""
from pathlib import Path
from base64 import b64encode

root = Path(__file__).resolve().parent
src = root / 'src'


def read(path):
    return path.read_text(encoding='utf8')


def build(portable):
    page = read(src / 'page.html')
    style = read(src / 'style.css') + '\n' + read(src / 'hud.css')
    mime = {'.woff': 'font/woff', '.webp': 'image/webp'}
    for asset in sorted((root / 'assets').iterdir()):
        if asset.suffix not in mime:
            continue
        location = 'assets/' + asset.name
        if portable:
            data = b64encode(asset.read_bytes()).decode()
            location = f'data:{mime[asset.suffix]};base64,{data}'
        style = style.replace('@' + asset.stem + '@', location)
    scripts = ['audio', 'corps', 'ark', 'terrain', 'ui', 'play']
    game = '\n'.join(read(src / (p + '.js')) for p in scripts)
    for part in ('rig', 'battle', 'stage'):
        game = game.replace('/*' + part.upper() + '*/', read(src / (part + '.js')))
    if portable:
        page = page.replace('/*THREE*/', read(root / 'vendor/three.min.js'))
    else:
        page = page.replace('<script>/*THREE*/</script>', '<script src="vendor/three.min.js"></script>')
    notices = '\n'.join(read(p).replace('--', '- -') for p in sorted((root / 'vendor').glob('*.txt')))
    page = (page.replace('/*STYLE*/', style)
            .replace('/*JOINTS*/', read(src / 'joints.json'))
            .replace('/*SOURCES*/', game)
            .replace('<!--NOTICES-->', '<!--\n' + notices + '\n-->'))
    output = root / ('Planet-Caldera.html' if portable else 'index.html')
    output.write_text(page, encoding='utf8')
    print(output.name, len(page.encode()), 'bytes')


if __name__ == '__main__':
    build(False)
    build(True)
