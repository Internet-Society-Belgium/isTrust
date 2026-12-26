import type { Box } from "@/kit/dom/place";

type Point = { x: number; y: number };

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

export function on_the_way_to(p: Point, from: Point, box: Box): boolean {
  const edge = from.y <= box.top ? box.top : box.bottom;
  return in_triangle(
    p,
    from,
    { x: box.left, y: edge },
    { x: box.right, y: edge },
  );
}
