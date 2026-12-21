/**
 * World 4 (`w4_tvstage`): Enclosed Television Studio Stage — Cozy Predictable Comedy Set (`x < +2`)
 * contrasted against the Tense Thriller Cliffhanger Corridor (`x > +5`, with animated mysterious door!).
 */
import * as THREE from "three";
import { beveledPlanksHD, addBookProp, addDeskClutter, KitBatch, createKitMats } from "../../../shared/kit";
import { addPbrPointLight, addPbrSpotLight, deformClothMound, makeCanvasTex, pbrBox, pbrBrass, pbrEmissiveSign, pbrFabric, pbrLacquer, pbrStd, tagRenderLayer } from "../../pbr_base/pbr_kit";
import { clamp01, smooth01 } from "../../pbr_base/types";
import type { WorldHandle } from "../../pbr_base/types";

export function buildTvStageWorld(): WorldHandle {
  const root = new THREE.Group();
  const km = createKitMats((m) => m);
  const kb = new KitBatch();

  // Floor spanning both Sitcom Set (`x=-7..+2.5`) & Thriller Hallway (`x=+4.5..+14`)
  const floorTex = beveledPlanksHD("st_tv_floor", { baseHex: "#a88358", seamHex: "#765636", repeat: [6, 3] });
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 12),
    pbrStd("#b2946d", { roughness: 0.56, map: floorTex }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(3.5, 0, 0);
  floor.receiveShadow = true;
  floor.renderOrder = -2;
  root.add(floor);

  // ---- WING A: FAMILIAR SITCOM LIVING ROOM (`x = -7..+2.5, z = -4.6..+4.2`) ----
  const creamWall = pbrStd("#efe5cd", { roughness: 0.74 });
  const warmTrim = pbrLacquer("#7e5332", { clearcoat: 0.68, roughness: 0.38 });
  pbrBox(root, 10.5, 4.6, 0.35, creamWall, -2.0, 2.3, -4.4, { sharp: true });
  pbrBox(root, 0.35, 4.6, 9.2, creamWall, -7.2, 2.3, 0.0, { sharp: true });
  pbrBox(root, 0.35, 4.6, 9.2, pbrStd("#303848", { roughness: 0.78 }), 3.2, 2.3, 0.0, { sharp: true });
  pbrBox(root, 24.0, 0.25, 11.5, pbrStd("#343949", { roughness: 0.88 }), 3.5, 4.65, 0.0, { cast: false, sharp: true });

  // Cozy rug + Mustard Tufted Fabric Sofa (`pbrFabric` cushion dent under hosts + "behind"/"front" layer tags!)
  const tvRug = pbrBox(root, 5.0, 0.025, 3.6, pbrFabric("#6a8c82", { roughness: 0.92, sheen: 0.78, seed: 51 }), -2.2, 0.012, -1.1, { cast: false, radius: 0.01 });
  tvRug.renderOrder = -2;
  const sofaMat = pbrFabric("#c98a34", { roughness: 0.82, sheen: 0.92, sheenColor: "#ffe4a8", seed: 52 });
  const sofaSeatGeo = deformClothMound(
    new THREE.BoxGeometry(3.1, 0.44, 1.05, 28, 3, 12),
    [{ x: -0.65, z: 0.12, peak: -0.048, sigma: 0.35 }, { x: 0.65, z: 0.12, peak: -0.048, sigma: 0.35 }],
  );
  const sofaSeat = new THREE.Mesh(sofaSeatGeo, sofaMat);
  sofaSeat.position.set(-2.2, 0.30, -2.65);
  sofaSeat.castShadow = sofaSeat.receiveShadow = true;
  const sofaBack = pbrBox(root, 3.1, 0.92, 0.28, sofaMat, -2.2, 0.68, -3.12, { radius: 0.05, segments: 3 });
  tagRenderLayer(sofaSeat, "behind");
  tagRenderLayer(sofaBack, "behind");
  root.add(sofaSeat);
  const sofaFront = pbrBox(root, 3.1, 0.26, 0.10, sofaMat, -2.2, 0.22, -2.14, { radius: 0.03, segments: 2 });
  const sofaArmL = pbrBox(root, 0.28, 0.66, 1.05, sofaMat, -3.65, 0.45, -2.65, { radius: 0.05, segments: 3 });
  const sofaArmR = pbrBox(root, 0.28, 0.66, 1.05, sofaMat, -0.75, 0.45, -2.65, { radius: 0.05, segments: 3 });
  tagRenderLayer(sofaFront, "front");
  tagRenderLayer(sofaArmL, "front");
  tagRenderLayer(sofaArmR, "front");

  // Coffee table (`x = -2.2, z = -0.7`) + Sitcom sign + Bookshelf (`x = -5.4, z = -3.8`)
  const coffeeTop = pbrBox(root, 1.65, 0.07, 0.82, warmTrim, -2.2, 0.46, -0.7);
  tagRenderLayer(coffeeTop, "front");
  for (const [lx, lz] of [[-2.92, -1.0], [-1.48, -1.0], [-2.92, -0.4], [-1.48, -0.4]] as const) {
    pbrBox(root, 0.06, 0.44, 0.06, warmTrim, lx, 0.22, lz);
  }
  pbrBox(root, 1.35, 2.35, 0.46, warmTrim, -5.4, 1.17, -3.95);
  addBookProp(kb, km, [-2.55, 0.50, -0.7], { open: false, coverHex: "#c85842" });
  addDeskClutter(kb, km, [-1.85, 0.50, -0.7]);
  kb.build(root, true);

  const sitcomSignTex = makeCanvasTex(512, 192, (g, w, h) => {
    g.fillStyle = "#3f2c22";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#f2c45a";
    g.lineWidth = 8;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#ffe588";
    g.font = "bold 46px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("SAME OLD COMEDY", w / 2, h / 2);
  });
  pbrBox(root, 2.35, 0.78, 0.10, pbrEmissiveSign(sitcomSignTex, "#ffdfa0", 0.16), -2.2, 2.85, -4.16, { cast: false });
  addPbrPointLight(root, "#ffe0aa", 1.35, 10.5, -2.2, 3.2, -0.6);

  // ---- WING B: MYSTERIOUS THRILLER CORRIDOR (`x = +3.5..+14.0, z = -4.6..+4.2`) ----
  const noirWall = pbrStd("#283042", { roughness: 0.78 });
  const noirRed = pbrStd("#5a2832", { roughness: 0.74 });
  pbrBox(root, 11.2, 4.6, 0.35, noirWall, 9.0, 2.3, -4.4);
  pbrBox(root, 0.35, 4.6, 9.2, noirWall, 14.4, 2.3, 0.0);
  pbrBox(root, 11.2, 4.6, 0.35, noirWall, 9.0, 2.3, 4.4);
  // Crimson hallway runner rug
  pbrBox(root, 2.4, 0.024, 6.8, noirRed, 9.0, 0.012, -0.4, { cast: false });

  // Framed Doorway at back of Thriller Corridor (`x = 9.0, z = -3.8`)
  pbrBox(root, 3.2, 4.4, 0.25, noirWall, 6.7, 2.2, -3.75);
  pbrBox(root, 3.2, 4.4, 0.25, noirWall, 11.3, 2.2, -3.75);
  pbrBox(root, 1.6, 1.9, 0.25, noirWall, 9.0, 3.45, -3.75);
  pbrBox(root, 1.56, 2.52, 0.14, pbrStd("#171c28", { roughness: 0.9 }), 9.0, 1.26, -4.18, { cast: false }); // deep dark void behind door

  // Animated Thriller Door (`thrillerDoorPivot` swings inward smoothly in `part_03 f=920..990`!)
  const thrillerDoorPivot = new THREE.Group();
  thrillerDoorPivot.position.set(8.28, 0, -3.70);
  pbrBox(thrillerDoorPivot, 1.42, 2.44, 0.10, pbrStd("#4e3428", { roughness: 0.56 }), 0.71, 1.22, 0);
  pbrBox(thrillerDoorPivot, 0.10, 0.10, 0.14, pbrBrass(), 1.25, 1.12, 0);
  root.add(thrillerDoorPivot);

  const thrillerLight = addPbrSpotLight(root, "#8fb4e8", 2.6, 10.5, 9.0, 3.4, -0.8, 9.0, 1.0, -3.7, {
    angle: 0.78,
    penumbra: 0.72,
    castShadow: true,
  });
  const doorGlow = addPbrPointLight(root, "#e65a48", 0.0, 5.5, 9.0, 1.8, -3.9);

  return {
    id: "w4_tvstage",
    root,
    update: (f, _total, partId) => {
      if (partId === "part_03") {
        // "A mysterious door opens" (`f=925..975`) -> "The episode suddenly ends" (`f=985..1015`)
        const openU = f < 915 ? 0 : smooth01(clamp01((f - 915) / 55));
        thrillerDoorPivot.rotation.y = -openU * 1.15;
        doorGlow.intensity = openU * 1.65;
        const cutOff = f >= 992 && f <= 1095;
        thrillerLight.intensity = cutOff ? 0.12 : 1.35;
      } else {
        thrillerDoorPivot.rotation.y = 0;
        doorGlow.intensity = 0;
        thrillerLight.intensity = 1.25;
      }
    },
  };
}
