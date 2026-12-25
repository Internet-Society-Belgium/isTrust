type Point = { x: number; y: number };

// Whether `p` is inside the triangle `a`, `b`, `c` (edges included): it is on
// the same side of all three edges.
export function in_triangle(p: Point, a: Point, b: Point, c: Point): boolean {
  const side = (u: Point, v: Point) =>
    (p.x - v.x) * (u.y - v.y) - (u.x - v.x) * (p.y - v.y);
  const d1 = side(a, b);
  const d2 = side(b, c);
  const d3 = side(c, a);
  const negative = d1 < 0 || d2 < 0 || d3 < 0;
  const positive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(negative && positive);
}

// Whether the pointer at `p`, which left what a tip wraps at `from`, is on its
// way to the tip in `box`: inside the triangle from `from` to the tip's near
// edge (its top when it left above it, else its bottom).
export function on_the_way_to(
  p: Point,
  from: Point,
  box: { left: number; right: number; top: number; bottom: number },
): boolean {
  const edge = from.y <= box.top ? box.top : box.bottom;
  return in_triangle(
    p,
    from,
    { x: box.left, y: edge },
    { x: box.right, y: edge },
  );
}
