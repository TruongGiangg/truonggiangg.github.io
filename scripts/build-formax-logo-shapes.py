"""Trace the Formax source logo into Three.js polygons and a flat PNG preview."""

import json
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/Formax-Tech.jpg"
OUTPUT = ROOT / "js/data/formax-logo-shapes.js"
PREVIEW = ROOT.parent / "GiangLab-data/formax-shapes-preview.png"


def signed_area(ring):
    return sum(
        x1 * y2 - x2 * y1
        for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1])
    ) / 2


def trace(mask):
    # Follow pixel edges with the filled pixel on the right in image coordinates.
    neighbors = np.pad(mask, 1)
    edges = defaultdict(list)
    directions = (
        (neighbors[:-2, 1:-1], (0, 0), (1, 0)),
        (neighbors[1:-1, 2:], (1, 0), (1, 1)),
        (neighbors[2:, 1:-1], (1, 1), (0, 1)),
        (neighbors[1:-1, :-2], (0, 1), (0, 0)),
    )
    for adjacent, (x0, y0), (x1, y1) in directions:
        for y, x in np.argwhere(mask & ~adjacent).tolist():
            edges[(x + x0, y + y0)].append((x + x1, y + y1))

    while edges:
        start = point = next(iter(edges))
        previous = None
        ring = []
        while True:
            ring.append(point)
            outgoing = edges[point]
            if len(outgoing) == 1 or previous is None:
                following = outgoing.pop()
            else:
                # At a diagonal contact, turn right to keep the two pixels separate.
                dx, dy = point[0] - previous[0], point[1] - previous[1]
                following = (point[0] - dy, point[1] + dx)
                outgoing.remove(following)
            if not outgoing:
                del edges[point]
            previous, point = point, following
            if point == start:
                break
        if abs(signed_area(ring)) >= 24:
            yield ring


def simplify_line(points, tolerance):
    start, end = points[0], points[-1]
    segment = end - start
    length_squared = segment @ segment
    offsets = points - start
    if length_squared:
        fractions = np.clip((offsets @ segment) / length_squared, 0, 1)
        offsets = offsets - fractions[:, None] * segment
    distances_squared = np.sum(offsets * offsets, axis=1)
    split = int(np.argmax(distances_squared))
    if distances_squared[split] <= tolerance * tolerance:
        return [tuple(start), tuple(end)]
    return (
        simplify_line(points[:split + 1], tolerance)[:-1]
        + simplify_line(points[split:], tolerance)
    )


def simplify_ring(ring):
    points = np.asarray(ring, dtype=float)
    split = int(np.argmax(np.sum((points - points[0]) ** 2, axis=1)))
    return (
        simplify_line(points[:split + 1], 1.25)[:-1]
        + simplify_line(np.vstack((points[split:], points[0])), 1.25)[:-1]
    )


def contains(ring, point):
    x, y = point
    inside = False
    for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
        if (y0 > y) != (y1 > y) and x < x0 + (x1 - x0) * (y - y0) / (y1 - y0):
            inside = not inside
    return inside


def color_shapes(mask, color):
    shapes, holes = [], []
    for ring in trace(mask):
        simplified = simplify_ring(ring)
        if signed_area(ring) > 0:
            shapes.append({"color": color, "outer": simplified, "holes": []})
        else:
            holes.append(simplified)
    for hole in holes:
        owners = [shape for shape in shapes if contains(shape["outer"], hole[0])]
        if not owners:
            raise ValueError(f"Unattached {color} hole at {hole[0]}")
        min(owners, key=lambda shape: signed_area(shape["outer"]))["holes"].append(hole)
    return shapes


def main():
    image = Image.open(SOURCE).convert("RGB")
    width, height = image.size
    red, green, blue = np.asarray(image, dtype=np.int16).transpose(2, 0, 1)
    blue_mask = (blue - red > 42) & (blue - green > 35)
    green_mask = (green - red > 45) & (green - blue > 28)
    black_mask = (np.maximum(np.maximum(red, green), blue) < 135) & ~blue_mask & ~green_mask
    # Exclude the JPEG's thin frame along the edges of the white background.
    black_mask[:5] = black_mask[-5:] = False
    black_mask[:, :5] = black_mask[:, -5:] = False
    building_blue, wordmark_blue = "#0b369c", "#102695"
    shapes = (
        color_shapes(blue_mask, building_blue)
        + color_shapes(green_mask, "#01aa4f")
        + color_shapes(black_mask, "#100e14")
    )
    shapes.sort(key=lambda shape: min(x for x, _ in shape["outer"]))

    preview = Image.new("RGB", image.size, "white")
    by_color = defaultdict(list)
    # Paint each outer and its holes together so a hole exposes the lower layers.
    for shape in shapes:
        layer = Image.new("1", image.size)
        draw = ImageDraw.Draw(layer)
        draw.polygon(shape["outer"], fill=1)
        for hole in shape["holes"]:
            draw.polygon(hole, fill=0)
        if shape["color"] == building_blue:
            left, top, right, bottom = layer.getbbox()
            crop = np.asarray(layer.crop((left, top, right, bottom)))
            ink = crop & blue_mask[top:bottom, left:right]
            if np.median(green[top:bottom, left:right][ink]) < 46:
                shape["color"] = wordmark_blue
        by_color[shape["color"]].append(shape)
        preview.paste(shape["color"], mask=layer)
    PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    preview.resize((1600, round(height * 1600 / width)), Image.Resampling.LANCZOS).save(PREVIEW)
    for color, traced in by_color.items():
        holes = sum(len(shape["holes"]) for shape in traced)
        points = sum(
            len(ring) for shape in traced for ring in [shape["outer"], *shape["holes"]]
        )
        print(f"{color}: {len(traced)} shapes, {holes} holes, {points} points")

    write_module(OUTPUT, "formaxLogoShapes", shapes, width, height)


def write_module(output, export_name, shapes, width, height):
    def normalize(ring):
        # Use the same scale on both axes and flip image Y to Three.js Y.
        return [[round(x / width - .5, 6), round((height / 2 - y) / width, 6)]
                for x, y in ring]

    for shape in shapes:
        shape["outer"] = normalize(shape["outer"])
        shape["holes"] = [normalize(hole) for hole in shape["holes"]]
    rows = "\n".join(f"  {json.dumps(shape, separators=(',', ':'))}," for shape in shapes)
    output.write_text(
        "// Generated by scripts/build-formax-logo-shapes.py.\n"
        f"export const {export_name} = [\n{rows}\n];\n",
        encoding="utf-8",
        newline="\n",
    )
    print(f"{output.name}: {len(shapes)} shapes, {output.stat().st_size:,} bytes")


def trace_palette_logo(source, palette, output, export_name):
    """Trace a transparent PNG logo: each opaque pixel goes to its nearest palette colour."""
    image = Image.open(source).convert("RGBA")
    width, height = image.size
    pixels = np.asarray(image, dtype=np.int32)
    opaque = pixels[..., 3] >= 128
    colors = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in palette])
    distance = ((pixels[..., None, :3] - colors) ** 2).sum(axis=3)
    nearest = distance.argmin(axis=2)
    shapes = []
    for index, color in enumerate(palette):
        shapes += color_shapes(opaque & (nearest == index), color)
    shapes.sort(key=lambda shape: min(x for x, _ in shape["outer"]))
    write_module(output, export_name, shapes, width, height)


if __name__ == "__main__":
    main()
    trace_palette_logo(
        ROOT / "assets/harmony-at-logo.png", ["#f15922", "#44474f", "#24b24c"],
        ROOT / "js/data/harmony-logo-shapes.js", "harmonyLogoShapes",
    )
    trace_palette_logo(
        ROOT / "assets/utc-emblem.png", ["#271756", "#f9cc03", "#fcf592"],
        ROOT / "js/data/utc-logo-shapes.js", "utcLogoShapes",
    )
