/**
 * The scene behind the pages: a honeycomb of components, after the hexagon and
 * the bolt in the logo. Sparks run along its edges, and where one ends a cell
 * wakes up and shows the outline of a component. Cells near the pointer glow.
 */

/** What SiteBackground.vue tells the scene about the page. */
export interface Stage {
  width: number;
  height: number;
  scroll: number;
  pointer: { x: number; y: number };
  /** The --scene-* tokens of custom.css, as "r, g, b". */
  colors: string[];
  dark: boolean;
}

export interface Scene {
  /** The canvas has a new size or the theme new colors. */
  resize(stage: Stage): void;
  step(seconds: number, stage: Stage): void;
  draw(ctx: CanvasRenderingContext2D, stage: Stage): void;
}

/** Corner radius of a cell; the cells stand on a corner, as in the logo. */
const R = 48;
const W = Math.sqrt(3) * R;
const ROW = 1.5 * R;
/** How far the honeycomb travels per pixel scrolled - below 1 reads as depth. */
const PARALLAX = 0.12;
const FOCUS = 190;
const SPARK_SPEED = 185;
const SPARK_TRAIL = 210;
const CELL_SECONDS = 7;

interface Point {
  x: number;
  y: number;
}

interface Spark {
  path: Point[];
  travelled: number;
  color: number;
}

interface Cell {
  col: number;
  row: number;
  age: number;
  color: number;
  glyph: number;
}

/** Component outlines on a field from -12 to 12, one stroke per list. */
const box = [-12, -9, 12, -9, 12, 9, -12, 9, -12, -9];
const GLYPHS: number[][][] = [
  // data table
  [box, [-12, -3, 12, -3], [-12, 3, 12, 3], [-3, -9, -3, 9]],
  // carousel
  [box, [-6, -3, -9, 0, -6, 3], [6, -3, 9, 0, 6, 3], [-3, 5, 3, 5]],
  // org chart
  [
    [-4, -11, 4, -11, 4, -5, -4, -5, -4, -11],
    [0, -5, 0, 0],
    [-8, 4, -8, 0, 8, 0, 8, 4],
    [-12, 4, -4, 4, -4, 10, -12, 10, -12, 4],
    [4, 4, 12, 4, 12, 10, 4, 10, 4, 4]
  ],
  // file upload
  [
    [-11, 3, -11, 10, 11, 10, 11, 3],
    [0, 4, 0, -10],
    [-5, -5, 0, -10, 5, -5]
  ],
  // selected options
  [
    [-12, -6, -9, -3, -4, -9],
    [1, -6, 12, -6],
    [-12, 4, -9, 7, -4, 1],
    [1, 4, 12, 4]
  ],
  // the bolt
  [[3, -13, -7, 2, 0, 2, -3, 13, 7, -2, 0, -2, 3, -13]]
];

const pick = (count: number) => Math.floor(Math.random() * count);
const center = (col: number, row: number): Point => ({ x: col * W + (row & 1 ? W / 2 : 0), y: row * ROW });

function hexagon(ctx: CanvasRenderingContext2D, { x, y }: Point, radius = R) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = Math.PI / 6 + (i * Math.PI) / 3;
    ctx.lineTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
  }
  ctx.closePath();
}

export function createScene(): Scene {
  let sparks: Spark[] = [];
  let cells: Cell[] = [];
  let nextSpark = 0;
  let columns = 0;
  let rows = 0;

  const firstRow = (stage: Stage) => Math.floor((stage.scroll * PARALLAX) / ROW);

  function ignite(stage: Stage) {
    const start = center(pick(columns), firstRow(stage) + pick(rows));
    const path = [{ x: start.x, y: start.y - R }];
    // From the top corner of a cell edges leave at 270, 30 and 150 degrees,
    // from the corner after that at the opposite three, and so on.
    let angles = [270, 30, 150];
    let previous = -1;
    for (let i = 8 + pick(8); i > 0; i -= 1) {
      const options = angles.filter((angle) => angle !== previous);
      const angle = options[pick(options.length)];
      const from = path[path.length - 1];
      path.push({
        x: from.x + R * Math.cos((angle * Math.PI) / 180),
        y: from.y + R * Math.sin((angle * Math.PI) / 180)
      });
      previous = (angle + 180) % 360;
      angles = angles.map((value) => (value + 180) % 360);
    }
    sparks.push({ path, travelled: 0, color: pick(2) });
  }

  function wake({ x, y }: Point, color: number) {
    const row = Math.round(y / ROW);
    const col = Math.round((x - (row & 1 ? W / 2 : 0)) / W);
    if (cells.some((cell) => cell.col === col && cell.row === row)) return;
    cells.push({ col, row, age: 0, color, glyph: pick(GLYPHS.length) });
  }

  return {
    resize(stage) {
      columns = Math.ceil(stage.width / W) + 1;
      rows = Math.ceil(stage.height / ROW) + 1;
    },

    step(seconds, stage) {
      nextSpark -= seconds;
      if (nextSpark <= 0) {
        ignite(stage);
        // Larger windows have more room for sparks.
        nextSpark = (0.5 + Math.random()) * Math.min(1.6, 1_100_000 / (stage.width * stage.height));
      }
      for (const spark of sparks) {
        const length = (spark.path.length - 1) * R;
        const before = spark.travelled;
        spark.travelled += SPARK_SPEED * seconds;
        if (before < length && spark.travelled >= length) wake(spark.path[spark.path.length - 1], spark.color);
      }
      sparks = sparks.filter((spark) => spark.travelled < (spark.path.length - 1) * R + SPARK_TRAIL);
      for (const cell of cells) cell.age += seconds;
      cells = cells.filter((cell) => cell.age < CELL_SECONDS);
    },

    draw(ctx, stage) {
      const { pointer, colors, dark } = stage;
      const offset = stage.scroll * PARALLAX;
      const first = firstRow(stage);
      ctx.save();
      ctx.translate(0, -offset);
      ctx.lineJoin = ctx.lineCap = 'round';

      // The honeycomb itself: three edges per cell, the neighbors add the rest.
      ctx.beginPath();
      for (let row = first - 1; row <= first + rows; row += 1) {
        for (let col = -1; col <= columns; col += 1) {
          const { x, y } = center(col, row);
          ctx.moveTo(x - W / 2, y - R / 2);
          ctx.lineTo(x, y - R);
          ctx.lineTo(x + W / 2, y - R / 2);
          ctx.lineTo(x + W / 2, y + R / 2);
        }
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${colors[0]}, ${dark ? 0.13 : 0.12})`;
      ctx.stroke();

      const near = { x: pointer.x, y: pointer.y + offset };
      const nearRow = Math.round(near.y / ROW);
      const nearCol = Math.round(near.x / W);
      for (let row = nearRow - 3; row <= nearRow + 3; row += 1) {
        for (let col = nearCol - 3; col <= nearCol + 3; col += 1) {
          const at = center(col, row);
          const glow = 1 - Math.hypot(at.x - near.x, at.y - near.y) / FOCUS;
          if (glow <= 0) continue;
          hexagon(ctx, at, R - 3);
          ctx.fillStyle = `rgba(${colors[1]}, ${glow * 0.1})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(${colors[1]}, ${glow * 0.45})`;
          ctx.stroke();
        }
      }

      for (const cell of cells) {
        const at = center(cell.col, cell.row);
        const fade = Math.min(1, cell.age / 0.5, (CELL_SECONDS - cell.age) / 2.5);
        const color = colors[cell.color];
        hexagon(ctx, at, R - 3);
        ctx.fillStyle = `rgba(${color}, ${fade * (dark ? 0.13 : 0.08)})`;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = `rgba(${color}, ${fade * 0.55})`;
        ctx.stroke();
        ctx.beginPath();
        for (const stroke of GLYPHS[cell.glyph]) {
          ctx.moveTo(at.x + stroke[0], at.y + stroke[1]);
          for (let i = 2; i < stroke.length; i += 2) ctx.lineTo(at.x + stroke[i], at.y + stroke[i + 1]);
        }
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `rgba(${color}, ${fade * 0.75})`;
        ctx.stroke();
      }

      for (const spark of sparks) {
        const color = colors[spark.color];
        ctx.lineCap = 'butt';
        // Short pieces, so the trail fades out smoothly around the corners.
        for (let back = 0; back < SPARK_TRAIL; back += R / 6) {
          const from = pointOn(spark.path, spark.travelled - back);
          const to = pointOn(spark.path, spark.travelled - back - R / 6);
          if (!from || !to) continue;
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(to.x, to.y);
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = `rgba(${color}, ${0.9 * (1 - back / SPARK_TRAIL) ** 1.6})`;
          ctx.stroke();
        }
        const head = pointOn(spark.path, spark.travelled);
        if (!head) continue;
        const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 12);
        glow.addColorStop(0, `rgba(${color}, 0.8)`);
        glow.addColorStop(1, `rgba(${color}, 0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(head.x - 12, head.y - 12, 24, 24);
      }
      ctx.restore();
    }
  };
}

/** The point a distance along a path of edges, if the path reaches that far. */
function pointOn(path: Point[], distance: number): Point | undefined {
  if (distance < 0 || distance > (path.length - 1) * R) return undefined;
  const index = Math.min(path.length - 2, Math.floor(distance / R));
  const part = distance / R - index;
  const [a, b] = [path[index], path[index + 1]];
  return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
}
