// Original rehearsal of the crowded delivery, story frames 608..781.
// Run separately from src/index.ts. No changes to the finished Competitors cut.
import React from "react";
import * as THREE from "three";
import { Composition, registerRoot } from "remotion";
import {
  PbrShortComp, SIDE_OUTFITS, track, lerpV3, pbrBox, pbrCyl, pbrStd, pbrBrass,
  addPendantLamp, makeCanvasTex, texPlankFloor, smooth01,
  type ActorFrame, type PartSpec, type V3, type WorldHandle,
} from "../../index";

const start = 608;
const catchFrame = 645, stop = 721;
const parcelY = track([645, 1.02], [650, .80], [658, .979], [666, .945], [690, .97],
  [704, .945], [714, 1.04], [721, .83, "linear"], [724, .87], [728, .83], [737, .83], [758, .93], [781, .87]);
const bank = track([645, -.11], [650, .085], [660, -.03], [677, 0], [693, .075], [709, 0],
  [721, 0], [724, -.045], [728, 0], [749, 0], [766, -.06], [781, 0]);
const windup = track([608, 0], [620, .3], [641, 1], [645, 1]);
const torso = track([608, 1], [623, -3], [638, -8], [645, -1], [650, 5], [661, -2],
  [680, 2], [694, -6], [704, 5], [713, 1], [721, -2], [726, 4], [736, -1], [763, 4], [781, -4]);
const chin = track([608, 3], [618, -8], [634, 4], [649, -6], [659, -3], [676, 8], [692, -8],
  [704, 6], [719, 1], [725, -6], [737, 5], [750, -5], [763, 9], [781, -4]);
const compression = track([608, 0], [630, .10], [643, -.08], [650, .18], [659, -.04], [673, 0],
  [709, .05], [715, -.07], [721, .18], [726, -.10], [733, .02], [752, .09], [774, 0]);
const eyesX = track([608, .55], [613, .55], [616, -.98], [640, -.95], [645, 0], [659, 0],
  [663, 1], [679, 1], [682, -1], [698, -1], [702, .85], [712, .8], [715, 0],
  [721, .12], [727, .85], [735, 1], [761, .89], [765, -.94], [781, -.95]);
const eyesY = track([608, .1], [623, .25], [636, .33], [643, .84], [655, .94], [665, -.1],
  [681, -.7], [693, -.4], [702, .75], [723, 1], [731, -.4], [743, .94], [762, .92], [769, -.62]);
const push = track([608, 2.33], [633, 2.62], [646, 2.74], [652, 2.57], [686, 4.62],
  [697, 4.68], [718, 3.08], [722, 3.15], [734, 3.22], [750, 3.29], [781, 2.43]);
const orbit = track([608, -.44], [641, -.12], [660, .04], [691, .91], [720, .08], [748, .39], [781, -.19]);
const height = track([608, 1.07], [642, 1.69], [686, 2.13], [720, 1.6], [743, 1.4], [781, 1.26]);
const aimY = track([608, 1.29], [635, 1.21], [650, 1.12], [685, 1.05], [721, 1.05], [740, 1.08], [781, 1.19]);

const aimX = track([608, 0], [634, -.16], [649, 0], [722, 0], [743, .165], [752, .155], [779, 0]);

function parcelAt(f: number) {
  const t = Math.max(0, catchFrame - f) / 30;
  const pos: V3 = [-2.44 * t, parcelY(f) + 1.62 * t - 4.905 * t * t, .33];
  const angle = bank(f) + .85 * t;
  const grip = (side: number): V3 => {
    const x = .367 * side, y = -.03;
    return [pos[0] + x * Math.cos(angle) - y * Math.sin(angle),
      pos[1] + x * Math.sin(angle) + y * Math.cos(angle), pos[2] + .06];
  };
  return { pos, angle, grip };
}

function merchant(f: number): ActorFrame {
  const box = parcelAt(f);
  const hand = (side: number) => lerpV3([side * .225, .73, .04],
    f < catchFrame ? parcelAt(catchFrame).grip(side) : box.grip(side), windup(f));
  return {
    id: "merchant", world: "shop", mode: "stand", view: "front", facing: 0,
    outfit: { ...SIDE_OUTFITS.wealthyMan, hat: "tophat", ribbon: "#f2aa21", jacket: "#a43348" },
    pos: [0, 0, 0], hands: [hand(-1), hand(1)], seed: 4,
    look: eyesX(f), lookY: eyesY(f), headTilt: chin(f), tilt: torso(f), squash: compression(f),
    blink: (f >= 649 && f < 652) || (f >= 699 && f < 701) || (f >= 754 && f < 757),
    expr: f < 616 ? "smile" : f < 635 ? "curious" : f < 646 ? "amazed" :
      f < 656 ? "strain" : f < 664 ? "smile" : f < 684 ? "curious" : f < 694 ? "shock" :
      f < 709 ? "nervous" : f < stop ? "determined" : f < 725 ? "strain" :
      f < 735 ? "shock" : f < 752 ? "curious" : f < 765 ? "regretful" : "nervous",
    mouth: f >= 736 && f < 747 ? "O" : undefined,
  };
}

function shop(): WorldHandle {
  const root = new THREE.Group();
  const wood = pbrStd("#ffffff", { map: texPlankFloor("#a47a56", "#704d39", 12, [3, 2]) });
  const oak = pbrStd("#635149"), brass = pbrBrass("#ecb44d");
  const paint = pbrStd("#568399"), trim = pbrStd("#32445a");
  const crateWood = pbrStd("#b58b5a"), batten = pbrStd("#744f3d");
  const strap = pbrStd("#274b61"), citrus = pbrStd("#ff790b"), leaf = pbrStd("#589529");
  const stamp = pbrStd("#ffffff", { map: makeCanvasTex(256, 196, (g, w, h) => {
    g.fillStyle = "#ffedb7"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#862f20"; g.lineWidth = 7; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = "#f76a0a"; g.beginPath(); g.arc(128, 107, 62, 0, 2 * Math.PI); g.fill();
    g.fillStyle = "#27682e"; g.beginPath(); g.ellipse(155, 43, 38, 15, -.47, 0, 2 * Math.PI); g.fill();
    g.fillStyle = "#ffc144"; g.beginPath(); g.ellipse(104, 83, 17, 9, -.78, 0, 2 * Math.PI); g.fill();
  }) });
  const berry = new THREE.SphereGeometry(.059, 18, 12);
  const orange = (g: THREE.Group, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(berry, citrus);
    m.castShadow = m.receiveShadow = true;
    m.position.set(x, y, z);
    const sprig = new THREE.Mesh(berry, leaf);
    sprig.scale.set(.49, .14, .28);
    sprig.position.set(.017, .059, 0);
    sprig.rotation.z = .48;
    m.add(sprig);
    g.add(m);
    return m;
  };
  // Deep shop with a cool painted arch, brass reveals and two pools of light.
  pbrBox(root, 12, .12, 9, wood, 0, -.06, 0);
  pbrBox(root, 12, 6, .18, paint, 0, 2.9, -3.6);
  for (let i = -13; i <= 13; i++) pbrBox(root, .031, 5.6, .043, trim, i * .43, 2.8, -3.47);
  for (const r of [1.48, 1.60]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(r, r < 1.5 ? .021 : .08, 8, 60, Math.PI), r < 1.5 ? brass : trim);
    arch.position.set(0, 1.72, -3.42);
    root.add(arch);
  }
  for (const s of [-1, 1]) {
    pbrBox(root, .15, 2, .13, trim, s * 1.6, .8, -3.43);
    addPendantLamp(root, s * 1.12, 4.6, 2.33, -1.83, "#ffb058", 2.1);
    for (const x of [1.68, 2.52]) pbrBox(root, .12, 4.4, .20, oak, s * x, 2, -.73);
    for (let i = 0; i < 5; i++) pbrBox(root, 2, .10, .78, wood, s * 2.25, .13 + i * .68, -.81);
  }
  const buildBox = (hero = false, brace = false) => {
    const g = new THREE.Group();
    pbrBox(g, .574, .254, .32, crateWood, 0, -.009, 0);
    pbrBox(g, .57, .006, .01, batten, 0, .004, .16);
    for (const s of [-1, 1]) {
      pbrBox(g, .60, .042, .35, batten, 0, s * .129, 0);
      pbrBox(g, .043, .30, .359, hero ? strap : batten, s * .215, 0, 0);
      if (hero) {
        pbrBox(g, .074, .032, .050, brass, s * .32, -.03, .06);
        for (const y of [-.117, .117]) pbrCyl(g, .012, .012, .012, brass, s * .215, y, .183, { rx: Math.PI / 2 });
      }
    }
    if (brace) {
      pbrBox(g, .48, .039, .023, batten, 0, 0, .176, { rz: .52 });
      for (const s of [-1, 1]) pbrCyl(g, .010, .010, .015, brass, s * .202, s * .115, .19, { rx: Math.PI / 2 });
    } else {
      pbrBox(g, .224, .17, .012, stamp, 0, -.004, .17);
    }
    return g;
  };
  const stock = buildBox(), braced = buildBox(false, true);
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
      const b = ((row + col + side) % 3 ? braced : stock).clone();
      b.scale.setScalar(1.61);
      b.position.set(side * (1.06 + col * 1.02), .257 + row * .485, -2.49);
      b.rotation.y = .07 * Math.sin(row * 12 + col);
      root.add(b);
    }
  }
  const carts = [-1, 1].map(side => {
    const group = new THREE.Group();
    const wheels = [-.23, .23].map(x => {
      const wheel = pbrCyl(group, .095, .095, .065, trim, x, .095, .2, { rx: Math.PI / 2 });
      pbrBox(wheel, .146, .02, .015, brass, 0, .035, 0);
      return wheel;
    });
    pbrBox(group, .76, .06, .56, oak, 0, .18, 0);
    const lower = stock.clone();
    lower.scale.set(1.24, .47 / .30, 1.5);
    lower.position.y = .445;
    group.add(lower);
    for (let i = 0; i < (side > 0 ? 5 : 4); i++) {
      const b = (i % 2 ? stock : braced).clone();
      b.position.set(side * .677, .38 + .34 * i, 0);
      b.rotation.y = Math.sin(i * 21) * .07;
      b.scale.set(1, .34 / .30, 1.46);
      group.add(b);
    }
    pbrBox(group, .66, .08, .55, oak, side * .69, .17, 0);
    root.add(group);
    return { group, side, wheels };
  });
  // The front half of each fist wraps around the brass handle on the camera side.
  const fists = [-1, 1].map(side => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(.032, 16, 12),
      new THREE.MeshBasicMaterial({ color: "#311923" }));
    root.add(mesh);
    return { side, mesh };
  });
  const parcel = buildBox(true);
  root.add(parcel);
  for (const x of [-.192, -.063, .063, .192]) orange(parcel, x, .192, -.064);
  for (const x of [-.139, 0]) orange(parcel, x, .192, .053);
  const loose = orange(root, 0, 0, 0);
  return { id: "shop", root, update(local) {
    const f = start + local;
    const box = parcelAt(f);
    parcel.position.set(...box.pos);
    parcel.rotation.z = box.angle;
    for (const { side, mesh } of fists) {
      mesh.visible = f >= catchFrame;
      mesh.position.set(...box.grip(side));
    }
    for (const { group, side, wheels } of carts) {
      const run = smooth01((f - (side > 0 ? 655 : 669)) / 31);
      const x = side * (2.5 - run * 1.88);
      group.position.set(x, 0, .34);
      for (const wheel of wheels) wheel.rotation.y = -(x - side * 2.5) / .095;
    }
    const t = Math.max(0, f - stop) / 30;
    const drop = Math.max(0, f - 650) / 30;
    if (f < stop) {
      const lift = Math.max(0, 1.46 * drop - 4.905 * drop * drop);
      loose.position.set(.139, .192 + lift, .053).applyEuler(parcel.rotation).add(parcel.position);
      loose.rotation.z = box.angle;
    } else {
      // Once released the fruit follows its own parabola, independent of the crate.
      const landing = 22 / 30, v = 4.905 * landing - .283 / landing;
      const bounce = Math.max(0, t - landing);
      const y = t < landing ? 1.022 + v * t - 4.905 * t * t :
        .739 + Math.max(0, 1.02 * bounce - 4.905 * bounce * bounce);
      const x = .139 + .80 * Math.min(t, landing) + .144 * (1 - Math.exp(-bounce * 5));
      loose.position.set(x, y, .383);
      loose.rotation.z = -((x - .139) / .059);
    }
  } };
}

const spec: PartSpec = {
  id: "shipment", initialWorld: "shop", whips: [], totalFrames: 174, grain: 0,
  camAt(local) {
    const f = start + local;
    return { pos: [orbit(f), height(f), push(f)], look: [aimX(f), aimY(f), .14],
      fov: 44, roll: .024 * Math.sin((f - start) * .057) };
  },
  dofAt: () => ({ cInf: 0 }),
  keyOverrideAt: () => ({ keyPos: [-4, 7, 3], keyTarget: [0, 1, 0], keyIntensity: 2.30,
    shadowRadius: 4.5, keyColor: "#fff4e4", hemiIntensity: .81, envIntensity: .38, ambientLift: [.25, .28, .37] }),
  moodAt: () => ({ day: .68, golden: .32, twilight: 0 }),
  actorsAt: local => [merchant(start + local)],
};
const worlds = { shop };
const Study = () => <PbrShortComp spec={spec} worldBuilders={worlds} />;
const Root = () => <Composition id="ShipmentStudy" component={Study}
  width={540} height={960} fps={30} durationInFrames={spec.totalFrames} />;
registerRoot(Root);
