import { rng } from "../../bloom/engine/core";
import { poly, wash, line, glow } from "../../bloom/engine/paint";
import type { SpriteDef } from "../../bloom/engine/sprites";
import { SIGNPOST } from "./props";

// The lip, wind-carved face and black tunnel share an axis with the yard's centre path.
export const ICE: SpriteDef = {
  key: "tb-ice-face", w: 1056, h: 360, ax: 528, ay: 352,
  draw(c) {
    const rand = rng(197);
    const face = c.createLinearGradient(0, 12, 0, 353);
    face.addColorStop(0, "#f6fcff");
    face.addColorStop(.18, "#b8dce8");
    face.addColorStop(.75, "#6293ad");
    face.addColorStop(1, "#32526c");
    c.fillStyle = face;
    c.fillRect(0, 14, 1056, 338);
    for (let i = 0; i < 150; i++) {
      const x = rand() * 1070 - 12, y = rand() * 180 + 15;
      const w = 5 + rand() * 40;
      wash(c, poly([[x, y], [x + w, y + 23], [x + w * .4, 350 - rand() * 103], [x - 4, y + 55]]),
        i % 3 ? "#e5faff" : "#183950", { alpha: .05 + rand() * .22 });
    }
    for (let x = 0; x < 1056; x += 24) {
      const y = 4 + rand() * 6;
      c.fillStyle = "#f3fcff";
      c.fillRect(x, y, 24, 18);
      c.fill(poly([[x, y + 12], [x + 8, y + 15], [x + 3, 31 + 45 * rand()]]));
      c.fillStyle = "#708da1";
      c.fillRect(x, 16, 24, 3);
    }
    for (let i = 0; i < 54; i++) {
      const x = rand() * 1056, y = 52 + rand() * 166;
      line(c, poly([[x, y], [x - 9, y + 31], [x + 1, y + 47], [x - 15, y + 103], [x - 2, y + 48], [x - 12, y + 31]]), "#204765", .9, .35);
    }
    for (let i = 0; i < 3; i++) {
      const r = 63 - i * 9;
      c.fillStyle = ["#aacbd6", "#38434d", "#0c1925"][i]!;
      c.beginPath();
      c.arc(528, 270, r, Math.PI, 2 * Math.PI);
      c.lineTo(528 + r, 352);
      c.lineTo(528 - r, 352);
      c.fill();
    }
    c.fillStyle = "#292a29";
    for (let x = 490; x < 570; x += 12) c.fillRect(x, 227, 5, 33);
    c.fillRect(479, 244, 99, 7);
    for (const x of [463, 593]) glow(c, x, 300, 63, "#ffd795", .62);
  },
};

// Painted lettering travels with the post. Tapping the whole sign takes the named path.
export function wayboard(label: string): SpriteDef {
  return {
    key: "tb-way-" + label, w: 166, h: 112, ax: 83, ay: 104,
    draw(c) {
      c.save();
      c.translate(38, 0);
      SIGNPOST.draw(c);
      c.restore();
      const w = Math.min(162, 30 + label.length * 10);
      c.fillStyle = "#3e2b21";
      c.fillRect(83 - w / 2, 21, w, 35);
      c.strokeStyle = "#c09760";
      c.strokeRect(86 - w / 2, 24, w - 6, 29);
      c.textAlign = "center";
      c.font = "bold 19px Georgia, serif";
      c.fillStyle = "#fff1c8";
      c.fillText(label, 83, 45, w - 14);
    },
  };
}

export const SHARDS: SpriteDef = {
  key: "tb-shards", w: 104, h: 94, ax: 52, ay: 84,
  draw(c) {
    glow(c, 52, 58, 49, "#7befff", .7);
    for (const [x, y, lean] of [[38, 28, -24], [65, 36, 25], [51, 5, 6]] as const) {
      c.fillStyle = "#172337";
      c.fill(poly([[x - 13, 79], [x + lean, y], [x + 13, 78]]));
      c.fillStyle = "#608caa";
      c.fill(poly([[x, 78], [x + lean, y], [x + 12, 77]]));
      line(c, poly([[x - 12, 78], [x + lean, y], [x - 9, 78]]), "#aff7ff", 1.6);
    }
  },
};
