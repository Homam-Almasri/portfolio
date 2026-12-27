import { BOXES, WORDS } from "../data/fleet-screen";

/* What light draws on the plates of the opening act (lib/whole.ts): the plan of FleetOps, the lines of its payroll
   screen, a piece of its code and the table that code reads. Painted here when the page opens, so it costs no download. */

export const PLATE = { w: 1600, h: 1000 };
/** Two labels on one sheet, one above the other. */
export const TAGS = { w: 760, h: 240, words: ["530+ tests passed", "Live since 2026"] };

type Ink = CanvasRenderingContext2D;
const SANS = '"Instrument Sans", system-ui, sans-serif';
const MONO = 'ui-monospace, "Cascadia Code", Consolas, Menlo, monospace';

const sheet = (w: number, h: number, scale: number, paint: (ink: Ink) => void) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ink = canvas.getContext("2d")!;
  ink.scale(scale, scale);
  ink.lineCap = "round";
  ink.lineJoin = "round";
  paint(ink);
  return canvas;
};

/* ── lines that know when they are drawn: alpha is the line, the grey under it is its moment, from 0 to 1 ── */
const grey = (t: number) => {
  const v = Math.round(Math.min(1, Math.max(0, t)) * 255);
  return `rgb(${v} ${v} ${v})`;
};
const pen = (ink: Ink) => ({
  frame(x: number, y: number, w: number, h: number, r: number, from: number, to: number, thick = 3) {
    const turn = ink.createConicGradient(-Math.PI * 0.75, x + w / 2, y + h / 2);
    turn.addColorStop(0, grey(from));
    turn.addColorStop(1, grey(to));
    ink.strokeStyle = turn;
    ink.lineWidth = thick;
    ink.beginPath();
    ink.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
    ink.stroke();
  },
  /** a line from one place to another, straight or eased like a wire between two boxes */
  wire(x0: number, y0: number, x1: number, y1: number, from: number, to: number, thick = 3) {
    const along = ink.createLinearGradient(x0, y0, x1, y1);
    along.addColorStop(0, grey(from));
    along.addColorStop(1, grey(to));
    ink.strokeStyle = along;
    ink.lineWidth = thick;
    ink.beginPath();
    ink.moveTo(x0, y0);
    const mid = (x0 + x1) / 2;
    ink.bezierCurveTo(mid, y0, mid, y1, x1, y1);
    ink.stroke();
  },
  word(text: string, x: number, y: number, font: string, from: number, to: number) {
    ink.font = font;
    const along = ink.createLinearGradient(x, 0, x + ink.measureText(text).width, 0);
    along.addColorStop(0, grey(from));
    along.addColorStop(1, grey(to));
    ink.fillStyle = along;
    ink.fillText(text, x, y);
  },
});
/* ── the plan: what comes in, what is worked out, what goes out ── */
const paintPlan = (ink: Ink) => {
  const p = pen(ink);
  const box = (text: string, x: number, y: number, from: number) => {
    p.frame(x, y, 340, 122, 26, from, from + 0.13, 5);
    p.word(text, x + 34, y + 76, `500 42px ${SANS}`, from + 0.05, from + 0.15);
  };
  const into = [230, 500, 770];
  ["Contracts", "Daily log", "Fines"].forEach((name, i) => box(name, 60, into[i] - 61, 0.02 + i * 0.09));
  into.forEach((y, i) => p.wire(400, y, 588, 400 + i * 100, 0.3 + i * 0.04, 0.42 + i * 0.04, 5));
  p.frame(590, 290, 420, 420, 44, 0.42, 0.62, 6);
  p.word("Payroll", 640, 390, `600 66px ${SANS}`, 0.5, 0.62);
  ["Tiers", "Zones", "Fixed"].forEach((name, i) => {
    p.frame(642, 444 + i * 78, 30, 30, 8, 0.56 + i * 0.03, 0.62 + i * 0.03, 3.5);
    p.word(name, 698, 472 + i * 78, `400 38px ${SANS}`, 0.58 + i * 0.03, 0.66 + i * 0.03);
  });
  into.forEach((y, i) => p.wire(1012, 400 + i * 100, 1198, y, 0.64 + i * 0.04, 0.76 + i * 0.04, 5));
  ["Bank sheet", "Receipts", "Reports"].forEach((name, i) => box(name, 1200, into[i] - 61, 0.72 + i * 0.05));
  p.word("FleetOps", 60, 96, `600 50px ${SANS}`, 0, 0.06);
  p.wire(60, 932, 1540, 932, 0.82, 0.96, 2.5);
  for (let i = 0; i < 9; i++) p.wire(60 + i * 185, 916, 60 + i * 185, 948, 0.84 + i * 0.015, 0.85 + i * 0.015, 2.5);
};

/* ── the payroll screen before it has colours: its own boxes and lines of text, in the order of the page ── */
const paintLines = (ink: Ink) => {
  const p = pen(ink);
  const total = BOXES.length + WORDS.length + 2;
  let n = 0;
  const step = () => [n / total, Math.min(1, (++n + 7) / total)] as const;
  const words = (after: number) => {
    for (const [k, x, y, w, h] of WORDS) {
      if (k !== after) continue;
      ink.globalAlpha = 0.5;
      p.wire(x + h * 0.2, y + h * 0.52, x + Math.max(w - h * 0.2, h * 0.3), y + h * 0.52, ...step(), Math.max(4, h * 0.26));
      ink.globalAlpha = 1;
    }
  };
  p.wire(259, 0, 259, 1000, ...step(), 2.5);
  p.wire(259, 64, 1600, 64, ...step(), 2.5);
  words(0);
  BOXES.forEach(([x, y, w, h, r], i) => {
    p.frame(x, y, w, h, r, ...step(), w > 150 ? 3 : 2.4);
    words(i + 1);
  });
};

/* ── words on glass: red is how bright they are, green how much of the light's own colour they take ── */
const plain = "rgb(255 0 0)";
const tinted = "rgb(255 255 0)";
const quiet = "rgb(150 90 0)";

/* the beginning of a function of FleetOps, as it is */
const CODE = `public static function evaluateDriverAttendance(Collection $empLogs): array
{
    $paidDays = 0;
    $unpaidLeaveDays = 0;
    $totalOrders = 0;
    $rejectedOrders = 0;
    $cashCollected = 0.0;

    foreach ($empLogs as $log) {
        $cOrders = (int) $log->orders_count;
        $cCash = (float) $log->cash_collected;
        $cRejected = (int) $log->rejected_orders_count;
        $status = $log->driver_status;

        $totalOrders += $cOrders;
        $cashCollected += $cCash;
        $rejectedOrders += $cRejected;

        if ($status === 'paid_leave') {`;

const heading = (ink: Ink, name: string, note: string) => {
  ink.font = `650 46px ${SANS}`;
  ink.fillStyle = plain;
  ink.fillText(name, 56, 84);
  const w = ink.measureText(name).width;
  ink.font = `400 34px ${SANS}`;
  ink.fillStyle = quiet;
  ink.fillText(note, 56 + w + 26, 84);
};

const paintCode = (ink: Ink) => {
  heading(ink, "Laravel", "ContractPayrollService.php");
  ink.font = `400 34px ${MONO}`;
  const wide = ink.measureText("0").width;
  CODE.split("\n").forEach((line, i) => {
    const y = 158 + i * 44;
    for (const m of line.matchAll(/\$?[A-Za-z]+|[^\sA-Za-z$]+|\$/g)) {
      const key = /^(public|static|function|foreach|as|if|int|float|array)$/.test(m[0]);
      ink.fillStyle = key || /^[A-Z]/.test(m[0]) ? tinted : plain;
      ink.fillText(m[0], 56 + m.index * wide, y);
    }
  });
};

/* rows of the same table, from the same invented month */
const LOGS: [number, number, string, number, string][] = [
  [681, 9, "2026-12-26", 21, "26.250"], [757, 10, "2026-12-27", 14, "17.500"], [832, 11, "2026-12-26", 21, "26.250"], [833, 11, "2026-12-27", 19, "23.750"],
  [907, 12, "2026-12-26", 17, "21.250"], [908, 12, "2026-12-27", 19, "23.750"], [981, 13, "2026-12-26", 17, "21.250"], [982, 13, "2026-12-27", 16, "20.000"],
  [1055, 14, "2026-12-26", 14, "17.500"], [1056, 14, "2026-12-27", 15, "18.750"], [1132, 15, "2026-12-26", 18, "22.500"], [1133, 15, "2026-12-27", 19, "23.750"],
];
const paintTable = (ink: Ink) => {
  heading(ink, "MySQL", "daily_logs");
  ink.font = `400 33px ${MONO}`;
  const cols: [string, number][] = [["id", 170], ["employee_id", 460], ["log_date", 790], ["orders_count", 1130], ["cash_collected", 1530]];
  ink.textAlign = "right";
  cols.forEach(([name, x], c) => {
    ink.fillStyle = tinted;
    ink.fillText(name, x, 170);
    LOGS.forEach((row, i) => {
      ink.fillStyle = c === 3 ? tinted : c === 0 ? quiet : plain;
      ink.fillText(String(row[c]), x, 236 + i * 62);
    });
  });
  ink.fillStyle = "rgb(120 120 0)";
  for (let i = 0; i <= LOGS.length; i++) ink.fillRect(56, 192 + i * 62, 1488, 1.5);
};

const paintTags = (ink: Ink) => {
  ink.font = `650 58px ${SANS}`;
  ink.fillStyle = "#fff";
  ink.textAlign = "center";
  TAGS.words.forEach((text, i) => {
    const w = ink.measureText(text).width;
    const y = 60 + i * 120;
    ink.fillText(text, 380 + 34, y + 20);
    const x = 380 - w / 2 - 22;
    ink.strokeStyle = "#fff";
    ink.lineWidth = 8;
    ink.beginPath();
    if (i) ink.arc(x, y, 9, 0, 7);
    else {
      ink.moveTo(x - 20, y + 1);
      ink.lineTo(x - 6, y + 16);
      ink.lineTo(x + 20, y - 16);
    }
    ink.stroke();
  });
};

/** One painter for each sheet, so the page can do them one at a time. */
export const PAINTERS = {
  plan: (scale: number) => sheet(PLATE.w, PLATE.h, scale, paintPlan),
  lines: (scale: number) => sheet(PLATE.w, PLATE.h, scale, paintLines),
  code: (scale: number) => sheet(PLATE.w, PLATE.h, scale, paintCode),
  table: (scale: number) => sheet(PLATE.w, PLATE.h, scale, paintTable),
  tags: (scale: number) => sheet(TAGS.w, TAGS.h, scale, paintTags),
};
export type SheetName = keyof typeof PAINTERS;
