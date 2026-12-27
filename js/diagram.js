// Draws a DFA as an SVG picture. The states are placed on a circle, so a
// straight arrow between two of them never passes through a third one.

const SVG = "http://www.w3.org/2000/svg";
const HALF_HEIGHT = 24;

// More states than this make a picture nobody can read.
export const MAX_STATES = 12;

const halfWidth = (name) => Math.max(HALF_HEIGHT, name.length * 4.6 + 12);

// Where each state goes: { q0: { x, y, rx, ry, angle } }, as a Map.
// The start state is always on the left.
export function placeStates(dfa) {
  const order = [dfa.start, ...dfa.states.filter((state) => state !== dfa.start)];
  const widest = Math.max(...order.map(halfWidth));
  // Neighbours need room for two states and a label between them.
  const gap = 2 * widest + 84;
  const radius = order.length === 1 ? 0 : Math.max(110, gap / 2 / Math.sin(Math.PI / order.length));
  const places = new Map();
  order.forEach((state, i) => {
    const angle = Math.PI + (2 * Math.PI * i) / order.length;
    places.set(state, {
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
      rx: halfWidth(state),
      ry: HALF_HEIGHT,
      angle,
    });
  });
  return places;
}

// Arrows between the same two states share one line: "0, 1".
export function groupArrows(dfa) {
  const arrows = [];
  for (const from of dfa.states) {
    for (const symbol of dfa.alphabet) {
      const to = dfa.transitions[from][symbol];
      const arrow = arrows.find((a) => a.from === from && a.to === to);
      if (arrow) arrow.symbols.push(symbol);
      else arrows.push({ from, to, symbols: [symbol] });
    }
  }
  return arrows;
}

const isInside = (point, place, margin) =>
  ((point.x - place.x) / (place.rx + margin)) ** 2 +
    ((point.y - place.y) / (place.ry + margin)) ** 2 < 1;

// The points of the line between two states, without the parts hidden under them.
function linePoints(from, to, bend) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const control = {
    x: (from.x + to.x) / 2 + (-dy / length) * bend,
    y: (from.y + to.y) / 2 + (dx / length) * bend,
  };
  const points = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const point = {
      x: (1 - t) ** 2 * from.x + 2 * t * (1 - t) * control.x + t ** 2 * to.x,
      y: (1 - t) ** 2 * from.y + 2 * t * (1 - t) * control.y + t ** 2 * to.y,
    };
    if (!isInside(point, from, 1) && !isInside(point, to, 5)) points.push(point);
  }
  return points;
}

// Loops are drawn on the outside of the circle. The start state has its loop
// at the top left, because the start arrow is already on its left.
const loopAngle = (place, isStart) => (isStart ? (-3 * Math.PI) / 4 : place.angle);

// An arrow from a state to itself.
function loopPoints(place, isStart) {
  const angle = loopAngle(place, isStart);
  const edgeX = place.x + Math.cos(angle) * place.rx;
  const edgeY = place.y + Math.sin(angle) * place.ry;
  const center = { x: edgeX + Math.cos(angle) * 13, y: edgeY + Math.sin(angle) * 13 };
  const points = [];
  for (let i = 0; i <= 80; i++) {
    const turn = angle + Math.PI + (2 * Math.PI * i) / 80;
    const point = { x: center.x + 19 * Math.cos(turn), y: center.y + 19 * Math.sin(turn) };
    if (!isInside(point, place, i < 40 ? 1 : 5)) points.push(point);
  }
  return points;
}

const boxesTouch = (a, b) =>
  Math.abs(a.x - b.x) < a.w / 2 + b.w / 2 && Math.abs(a.y - b.y) < a.h / 2 + b.h / 2;

// Tries several places along the line and keeps the one that hides the least.
function placeLabel(text, points, taken, otherLines) {
  const w = text.length * 7.6 + 8;
  const h = 18;
  let best = null;
  for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.27, 0.73]) {
    const point = points[Math.round(t * (points.length - 1))];
    const box = { x: point.x, y: point.y, w, h };
    let cost = Math.abs(t - 0.5);
    for (const other of taken) if (boxesTouch(box, other)) cost += 100;
    for (const line of otherLines) {
      if (line.some((p) => boxesTouch(box, { ...p, w: 0, h: 0 }))) cost += 5;
    }
    if (!best || cost < best.cost) best = { ...box, cost };
  }
  return best;
}

// Everything needed to draw the picture, as numbers only, so it can be tested.
export function layout(dfa) {
  const places = placeStates(dfa);
  const arrows = groupArrows(dfa).map((arrow) => {
    const from = places.get(arrow.from);
    if (arrow.from === arrow.to) {
      return { ...arrow, points: loopPoints(from, arrow.from === dfa.start) };
    }
    // Two arrows in opposite directions are curved, so they do not overlap.
    const back = dfa.alphabet.some((s) => dfa.transitions[arrow.to][s] === arrow.from);
    return { ...arrow, points: linePoints(from, places.get(arrow.to), back ? 34 : 0) };
  });

  const taken = [...places.values()].map((p) => ({ x: p.x, y: p.y, w: 2 * p.rx, h: 2 * p.ry }));
  for (const arrow of arrows) {
    const others = arrows.filter((other) => other !== arrow).map((other) => other.points);
    const text = arrow.symbols.join(", ");
    if (arrow.from === arrow.to) {
      // The label of a loop goes just outside it.
      const place = places.get(arrow.from);
      const angle = loopAngle(place, arrow.from === dfa.start);
      const w = text.length * 7.6 + 8;
      const far = arrow.points[Math.floor(arrow.points.length / 2)];
      arrow.label = {
        x: far.x + Math.cos(angle) * (w / 2 + 3),
        y: far.y + Math.sin(angle) * 12,
        w,
        h: 18,
      };
    } else {
      arrow.label = placeLabel(text, arrow.points, taken, others);
    }
    arrow.label.text = text;
    taken.push(arrow.label);
  }

  const start = places.get(dfa.start);
  const startArrow = { x1: start.x - start.rx - 40, x2: start.x - start.rx - 5, y: start.y };

  const xs = [startArrow.x1];
  const ys = [];
  for (const box of taken) {
    xs.push(box.x - box.w / 2, box.x + box.w / 2);
    ys.push(box.y - box.h / 2, box.y + box.h / 2);
  }
  for (const arrow of arrows) {
    xs.push(...arrow.points.map((p) => p.x));
    ys.push(...arrow.points.map((p) => p.y));
  }
  const x = Math.min(...xs) - 8;
  const y = Math.min(...ys) - 8;
  const view = { x, y, width: Math.max(...xs) + 8 - x, height: Math.max(...ys) + 8 - y };
  return { places, arrows, startArrow, view };
}

function svg(tag, attributes, text) {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
  if (text !== undefined) el.textContent = text;
  return el;
}

let pictures = 0;

// classOf gives the CSS class of a state, to colour the states that merge.
export function drawDiagram(dfa, title, classOf = () => "") {
  const { places, arrows, startArrow, view } = layout(dfa);
  const tip = `tip-${++pictures}`;
  const root = svg("svg", {
    viewBox: `${view.x} ${view.y} ${view.width} ${view.height}`,
    width: Math.round(view.width),
    role: "img",
    "aria-label": title,
    class: "diagram",
    direction: "ltr",
  });

  const marker = svg("marker", {
    id: tip, viewBox: "0 0 10 10", refX: 8, refY: 5,
    markerWidth: 7, markerHeight: 7, orient: "auto",
  });
  marker.append(svg("path", { d: "M0 0 10 5 0 10z", class: "tip" }));
  const defs = svg("defs", {});
  defs.append(marker);
  root.append(defs);

  root.append(svg("line", {
    x1: startArrow.x1, y1: startArrow.y, x2: startArrow.x2, y2: startArrow.y,
    class: "arrow", "marker-end": `url(#${tip})`,
  }));
  for (const { points } of arrows) {
    root.append(svg("polyline", {
      points: points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
      class: "arrow", "marker-end": `url(#${tip})`,
    }));
  }
  for (const { label } of arrows) {
    root.append(svg("rect", {
      x: label.x - label.w / 2, y: label.y - label.h / 2, width: label.w, height: label.h,
      class: "label-back",
    }));
    root.append(svg("text", { x: label.x, y: label.y, class: "label" }, label.text));
  }
  for (const [state, { x, y, rx, ry }] of places) {
    const group = svg("g", { class: `node ${classOf(state)}` });
    group.append(svg("ellipse", { cx: x, cy: y, rx, ry }));
    // An accepting state has a double border.
    if (dfa.accepting.includes(state)) {
      group.append(svg("ellipse", { cx: x, cy: y, rx: rx - 4, ry: ry - 4 }));
    }
    group.append(svg("text", { x, y }, state));
    root.append(group);
  }
  return root;
}
