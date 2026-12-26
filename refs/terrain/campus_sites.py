"""Bake public survey anchors, retaining geometry but no OSM user metadata.

Run from the repository root. See SITES.md for inputs and licensing.
"""
import argparse
import json
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
# Coordinates match the existing Xiang'an and Siming projection constants.
# The main gate axis at Sepang starts on the centre node of the entrance loop.
SITES = {
    'xiangan': (24.6105523, 118.31505555, 110781, 101248),
    'siming': (24.43978285, 118.0885496, 110778, 101418),
    'malaysia': (2.8294401, 101.7040431, 110577, 111184),
}
# Only include identified outlines. Unknown floor counts stay unknown.
GROUPS = {
    7: [947167730, 947167731, -9981781993, -13760265037, -13760265038],
    8: [935741263, -7442110019, -9981781972, 935730240, 935759341],
    14: [1525016335, 1525016333, 541094580, -13457523153],
    15: [935741251, 935741252, 935741253, 935741254, 935730236, 935730238,
         947169899, 935741257, 1494630009],
    16: [947167733, 935752698, 935737659, 1498395517, -13760265022],
    17: [1089696764, 1089503227, 947171132, 935752721, 1495747071, 935752737],
    18: [935786410, 935741287, *range(935749126, 935749131), *range(935749134, 935749136),
         935749138, 935749139, *range(935749142, 935749150), 935749155,
         *range(935741276, 935741282), *range(935741299, 935741303),
         *range(935752679, 935752683), *range(1326449472, 1326449476),
         *range(1467927768, 1467927775), 1467927776, 1503536775, 1089503226],
    20: [1362798450, 156122784, 156122777, 156122776, -3196515467],
    21: [560033573, -3196515461, -1641610549, 164688343, -3133114239, -3133114240],
    22: [154987227, 154987221, 156166982, 154987217, -3051160184, 151338217],
    23: [451482426, 127162296, 479151595, 479151669, 479151670, 479151672,
         479151674, 479151675, 479151677, 1486350772],
    24: [544542215, 544542217, 544542218, 544542219, 544542221, -5264169557],
    25: [544590728, 1145060153, 544542214, 616496734, *range(616495459, 616495464)],
    26: [*range(616495464, 616495470), *range(1079496594, 1079496603),
         -11159882153, -11159882154, -11012030792],
}


class Survey:
    def __init__(self, campus, directory):
        self.origin = SITES[campus]
        data = ET.parse(directory / (campus + '.osm'))
        self.nodes = {int(n.get('id')): n for n in data.findall('node')}
        self.ways = {int(w.get('id')): w for w in data.findall('way')}

    def point(self, node):
        lat, lon, sx, sz = self.origin
        return [round((float(node.get('lat')) - lat) * sx, 1),
                round((float(node.get('lon')) - lon) * sz, 1)]

    def feature(self, key):
        item = self.nodes[-key] if key < 0 else self.ways[key]
        tags = {t.get('k'): t.get('v') for t in item.findall('tag')}
        if key < 0:
            shape, points = 'point', [self.point(item)]
        else:
            refs = [int(n.get('ref')) for n in item.findall('nd')]
            shape = 'polygon' if refs[0] == refs[-1] else 'line'
            if shape == 'polygon':
                refs.pop()
            points = [self.point(self.nodes[r]) for r in refs]
            if len(set(map(tuple, points))) < (3 if shape == 'polygon' else 2):
                raise ValueError(f'Collapsed OSM way {key}')
        obj = dict(osm=('node/' if key < 0 else 'way/') + str(abs(key)),
                   shape=shape, name=tags.get('name', ''), points=points)
        if tags.get('building:levels', '').isdigit():
            obj['floors'] = int(tags['building:levels'])
        return obj


def sepang(src, directory):
    import numpy as np
    from PIL import Image
    from scipy.ndimage import gaussian_filter, map_coordinates, percentile_filter

    lat, lon, sx, sz = src.origin
    assert src.point(src.nodes[7418785788]) == [0, 0]
    tile = Image.open(directory / 'sepang.tif')
    if tile.size != (3600, 3600) or tile.tag_v2[33922][3:5] != (101., 3.):
        raise ValueError('Expected GLO-30 N02 E101')
    # Work on a cropped halo to avoid filtering an entire one-degree tile.
    row, col = (3-lat)*3600, (lon-101)*3600
    i, j = int(row)-48, int(col)-48
    crop = np.asarray(tile.crop((j, i, j+97, i+97)), dtype=float)
    if not np.isfinite(crop).all() or crop.min() < -100:
        raise ValueError('Missing DSM cells')
    # Suppress isolated roof and crown returns, including tall blocks at A3.
    h = gaussian_filter(percentile_filter(crop, 20, size=5), 1.6)
    xs, zs = np.arange(-180, 961, 30), np.arange(-900, 661, 30)
    x, z = np.meshgrid(xs, zs)
    grid = map_coordinates(h, [row-i-x*3600/sx, col-j+z*3600/sz], order=1)
    datum = float(grid[30, 6])
    roads = []
    for key, width in [(793404005, 6), (793404006, 5), (793404004, 6),
                       (544590725, 3), (793404007, 3)]:
        road = src.feature(key)
        roads.append(dict(name=road['osm'], width=width, points=road['points']))
    return dict(origin=[lat, lon], datum=round(datum, 3), spacing=30,
                ox=int(xs[0]), oz=int(zs[0]), nx=len(xs), nz=len(zs),
                cm=np.rint((grid-datum)*100).astype(int).ravel().tolist(),
                boundary=src.feature(544590735)['points'], roads=roads,
                waters=[dict(name='中心湖', points=src.feature(544590729)['points'])])


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument('--check', action='store_true')
    cli.add_argument('--inputs', type=Path, default=ROOT/'.work')
    args = cli.parse_args()
    groups = {}
    for campus in SITES:
        data = Survey(campus, args.inputs)
        for issue, ids in GROUPS.items():
            if campus != ('xiangan' if issue < 20 else 'siming' if issue < 24 else 'malaysia'):
                continue
            groups[issue] = dict(campus=campus, features=[data.feature(k) for k in ids])
        if campus == 'malaysia':
            terrain = sepang(data, args.inputs)
    for path, obj in [('tools/terrain/sites.json', groups),
                      ('src/scene/survey-malaysia.json', terrain)]:
        target = ROOT/path
        content = json.dumps(obj, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
        content = content.replace('},{"osm"', '},\n{"osm"')+'\n'
        if args.check:
            if target.read_text('utf-8') != content:
                raise SystemExit('Data changed: '+path)
        else:
            target.write_text(content, encoding='utf-8')
        print(path, len(content))


if __name__ == '__main__':
    main()
