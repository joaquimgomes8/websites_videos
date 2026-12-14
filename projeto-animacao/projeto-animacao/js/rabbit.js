import * as THREE from "three";

function createFurTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Não foi possível criar a textura do pelo.");

  const image = context.createImageData(canvas.width, canvas.height);
  let seed = 92417;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const value = 124 + seed % 20;
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

function createMaterials() {
  const furBump = createFurTexture();
  return {
    fur: new THREE.MeshPhysicalMaterial({
      color: 0xf6f2ec,
      roughness: 0.9,
      bumpMap: furBump,
      bumpScale: 0.008,
      clearcoat: 0.06,
      clearcoatRoughness: 0.82,
    }),
    face: new THREE.MeshPhysicalMaterial({
      color: 0xfffaf4,
      roughness: 0.82,
      bumpMap: furBump,
      bumpScale: 0.005,
      clearcoat: 0.08,
    }),
    earPink: new THREE.MeshStandardMaterial({ color: 0xe9a4aa, roughness: 0.78 }),
    eyeWhite: new THREE.MeshPhysicalMaterial({ color: 0xfffdf9, roughness: 0.2, clearcoat: 0.7 }),
    iris: new THREE.MeshPhysicalMaterial({
      color: 0x9a623a,
      roughness: 0.2,
      clearcoat: 0.7,
    }),
    irisLight: new THREE.MeshStandardMaterial({ color: 0xd8a15c, roughness: 0.3 }),
    pupil: new THREE.MeshPhysicalMaterial({ color: 0x17141b, roughness: 0.12, clearcoat: 1 }),
    glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    nose: new THREE.MeshPhysicalMaterial({ color: 0xe996a2, roughness: 0.32, clearcoat: 0.45 }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x552632, roughness: 0.54 }),
    tongue: new THREE.MeshPhysicalMaterial({ color: 0xe87987, roughness: 0.38, clearcoat: 0.3 }),
    tooth: new THREE.MeshPhysicalMaterial({ color: 0xfffdf8, roughness: 0.37, clearcoat: 0.2 }),
    scarf: new THREE.MeshPhysicalMaterial({
      color: 0x9c83c5,
      roughness: 0.72,
      clearcoat: 0.12,
    }),
    scarfLight: new THREE.MeshStandardMaterial({ color: 0xc3b1e0, roughness: 0.75 }),
    pawPad: new THREE.MeshStandardMaterial({ color: 0xd9a6ac, roughness: 0.72 }),
    freckle: new THREE.MeshStandardMaterial({ color: 0xc58a7d, roughness: 0.8 }),
  };
}

function createLoft(profile, material, options = {}) {
  const radialSegments = options.radialSegments || 40;
  const heightSegments = options.heightSegments || 56;
  const centerX = options.centerX || 0;
  const centerZ = options.centerZ || 0;
  const curve = new THREE.CatmullRomCurve3(
    profile.map(([y, radiusX, radiusZ]) => new THREE.Vector3(radiusX, y, radiusZ)),
    false,
    "centripetal",
  );
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let row = 0; row <= heightSegments; row++) {
    const point = curve.getPoint(row / heightSegments);
    const radiusX = Math.max(0.002, point.x);
    const y = point.y;
    const radiusZ = Math.max(0.002, point.z);
    for (let column = 0; column <= radialSegments; column++) {
      const angle = (column / radialSegments) * Math.PI * 2;
      positions.push(
        centerX + radiusX * Math.cos(angle),
        y,
        centerZ + radiusZ * Math.sin(angle),
      );
      uvs.push(column / radialSegments, row / heightSegments);
    }
  }

  for (let row = 0; row < heightSegments; row++) {
    for (let column = 0; column < radialSegments; column++) {
      const a = row * (radialSegments + 1) + column;
      const b = a + radialSegments + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c, c, b, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createSweep(points, radiusProfile, material, options = {}) {
  const tubularSegments = options.tubularSegments || 32;
  const radialSegments = options.radialSegments || 12;
  const curve = new THREE.CatmullRomCurve3(
    points.map(point => new THREE.Vector3(...point)),
    false,
    "centripetal",
  );
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  function radiusAt(t) {
    for (let i = 0; i < radiusProfile.length - 1; i++) {
      const [startT, startRadius] = radiusProfile[i];
      const [endT, endRadius] = radiusProfile[i + 1];
      if (t <= endT) {
        return THREE.MathUtils.lerp(
          startRadius,
          endRadius,
          THREE.MathUtils.smoothstep(t, startT, endT),
        );
      }
    }
    return radiusProfile[radiusProfile.length - 1][1];
  }

  for (let row = 0; row <= tubularSegments; row++) {
    const t = row / tubularSegments;
    const point = curve.getPointAt(t);
    const normal = frames.normals[row];
    const binormal = frames.binormals[row];
    const radius = radiusAt(t);
    for (let column = 0; column <= radialSegments; column++) {
      const angle = (column / radialSegments) * Math.PI * 2;
      const across = Math.cos(angle) * radius;
      const depth = Math.sin(angle) * radius;
      positions.push(
        point.x + normal.x * across + binormal.x * depth,
        point.y + normal.y * across + binormal.y * depth,
        point.z + normal.z * across + binormal.z * depth,
      );
      uvs.push(column / radialSegments, t);
    }
  }

  for (let row = 0; row < tubularSegments; row++) {
    for (let column = 0; column < radialSegments; column++) {
      const a = row * (radialSegments + 1) + column;
      const b = a + radialSegments + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, c, b, c, d, b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addLoop(parent, points, radius, material) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(point => new THREE.Vector3(...point)),
    true,
    "centripetal",
  );
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 96, radius, 10, true),
    material,
  );
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function addEye(head, side, materials) {
  const eye = new THREE.Group();
  eye.position.set(side * 0.225, 0.065, 0.42);
  head.add(eye);
  eye.add(createLoft([
    [-0.16, 0.01, 0.01],
    [-0.12, 0.105, 0.055],
    [0, 0.125, 0.07],
    [0.12, 0.10, 0.055],
    [0.16, 0.01, 0.01],
  ], materials.eyeWhite, { radialSegments: 32, heightSegments: 28 }));
  eye.add(createLoft([
    [-0.11, 0.008, 0.008],
    [-0.075, 0.078, 0.045],
    [0.02, 0.09, 0.055],
    [0.10, 0.06, 0.035],
    [0.115, 0.006, 0.006],
  ], materials.iris, { centerZ: 0.055, radialSegments: 32, heightSegments: 28 }));
  eye.add(createLoft([
    [-0.075, 0.006, 0.006],
    [-0.045, 0.055, 0.035],
    [0.025, 0.064, 0.045],
    [0.08, 0.04, 0.026],
    [0.09, 0.006, 0.006],
  ], materials.pupil, { centerZ: 0.095, radialSegments: 28, heightSegments: 24 }));

  const highlight = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), materials.glint);
  highlight.position.set(-0.027, 0.055, 0.136);
  highlight.scale.set(0.024, 0.03, 0.014);
  eye.add(highlight);

  const lowerHighlight = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), materials.irisLight);
  lowerHighlight.position.set(0.025, -0.047, 0.117);
  lowerHighlight.scale.set(0.018, 0.012, 0.009);
  eye.add(lowerHighlight);

  const brow = createSweep([
    [-0.13, 0.22, 0.02],
    [-0.06, 0.27, 0.045],
    [0.04, 0.28, 0.05],
    [0.13, 0.23, 0.02],
  ], [[0, 0.012], [0.5, 0.021], [1, 0.01]], materials.fur, {
    tubularSegments: 20,
    radialSegments: 8,
  });
  eye.add(brow);
  return eye;
}

function addEar(head, side, tilt, materials) {
  const pivot = new THREE.Group();
  pivot.position.set(side * 0.29, 0.39, -0.02);
  pivot.rotation.z = tilt;
  head.add(pivot);
  pivot.add(createLoft([
    [0, 0.018, 0.025],
    [0.08, 0.11, 0.075],
    [0.25, 0.145, 0.09],
    [0.52, 0.15, 0.092],
    [0.76, 0.125, 0.08],
    [0.96, 0.082, 0.055],
    [1.08, 0.012, 0.012],
  ], materials.fur, { heightSegments: 48 }));

  const inner = createLoft([
    [0.14, 0.008, 0.005],
    [0.22, 0.07, 0.012],
    [0.48, 0.105, 0.016],
    [0.72, 0.09, 0.014],
    [0.89, 0.048, 0.009],
    [0.96, 0.006, 0.004],
  ], materials.earPink, { centerZ: 0.079, heightSegments: 40, radialSegments: 32 });
  inner.castShadow = false;
  pivot.add(inner);
  return { pivot, baseTilt: tilt };
}

function addHead(character, materials) {
  const head = new THREE.Group();
  head.position.set(0, 1.98, 0.76);
  character.add(head);
  head.add(createLoft([
    [-0.56, 0.035, 0.05],
    [-0.49, 0.30, 0.29],
    [-0.30, 0.49, 0.41],
    [-0.05, 0.58, 0.48],
    [0.20, 0.54, 0.44],
    [0.40, 0.40, 0.34],
    [0.54, 0.20, 0.19],
    [0.57, 0.01, 0.01],
  ], materials.fur, { heightSegments: 64 }));

  head.add(createLoft([
    [-0.37, 0.01, 0.01],
    [-0.31, 0.25, 0.09],
    [-0.16, 0.39, 0.13],
    [0.02, 0.40, 0.14],
    [0.20, 0.30, 0.11],
    [0.27, 0.01, 0.01],
  ], materials.face, { centerZ: 0.34, heightSegments: 40, radialSegments: 36 }));

  addEye(head, -1, materials);
  addEye(head, 1, materials);

  for (const side of [-1, 1]) {
    const muzzle = createLoft([
      [-0.14, 0.008, 0.008],
      [-0.10, 0.11, 0.08],
      [-0.015, 0.15, 0.10],
      [0.075, 0.12, 0.075],
      [0.12, 0.008, 0.008],
    ], materials.face, { centerZ: 0.44, heightSegments: 24, radialSegments: 32 });
    muzzle.position.set(side * 0.105, -0.19, 0);
    head.add(muzzle);
  }

  head.add(createLoft([
    [-0.055, 0.008, 0.006],
    [-0.03, 0.055, 0.028],
    [0.02, 0.075, 0.04],
    [0.065, 0.048, 0.025],
    [0.075, 0.006, 0.004],
  ], materials.nose, { centerZ: 0.555, heightSegments: 20, radialSegments: 28 }));

  const smile = createLoft([
    [-0.14, 0.008, 0.006],
    [-0.105, 0.09, 0.028],
    [-0.025, 0.14, 0.04],
    [0.07, 0.12, 0.035],
    [0.13, 0.065, 0.02],
    [0.15, 0.006, 0.004],
  ], materials.mouth, { centerZ: 0.48, heightSegments: 24, radialSegments: 32 });
  smile.position.y = -0.31;
  head.add(smile);

  const tongue = createLoft([
    [-0.02, 0.006, 0.004],
    [0.01, 0.06, 0.018],
    [0.07, 0.075, 0.022],
    [0.105, 0.045, 0.014],
    [0.11, 0.004, 0.003],
  ], materials.tongue, { centerZ: 0.525, heightSegments: 18, radialSegments: 24 });
  tongue.position.y = -0.37;
  head.add(tongue);

  for (const side of [-1, 1]) {
    const tooth = createLoft([
      [-0.045, 0.005, 0.004],
      [-0.025, 0.045, 0.018],
      [0.025, 0.046, 0.02],
      [0.055, 0.006, 0.005],
    ], materials.tooth, { centerZ: 0.53, heightSegments: 14, radialSegments: 20 });
    tooth.position.set(side * 0.036, -0.255, 0);
    head.add(tooth);
  }

  for (const side of [-1, 1]) {
    for (let spot = 0; spot < 3; spot++) {
      const freckle = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), materials.freckle);
      freckle.position.set(side * (0.25 + (spot % 2) * 0.055), -0.14 - spot * 0.045, 0.51);
      freckle.scale.set(0.012, 0.01, 0.008);
      head.add(freckle);
    }
  }

  const ears = [
    addEar(head, -1, 0.34, materials),
    addEar(head, 1, -0.16, materials),
  ];
  return { head, ears };
}

function addPaw(parent, materials, isHind) {
  const paw = new THREE.Group();
  parent.add(paw);
  paw.add(createLoft([
    [-0.16, 0.018, 0.03],
    [-0.13, isHind ? 0.18 : 0.145, isHind ? 0.30 : 0.23],
    [-0.05, isHind ? 0.22 : 0.18, isHind ? 0.36 : 0.28],
    [0.055, isHind ? 0.20 : 0.16, isHind ? 0.33 : 0.25],
    [0.14, 0.12, 0.19],
    [0.17, 0.012, 0.018],
  ], materials.fur, { heightSegments: 32, radialSegments: 32 }));

  for (let toe = -1; toe <= 1; toe++) {
    const toeLine = createSweep([
      [toe * 0.06, -0.03, isHind ? 0.30 : 0.23],
      [toe * 0.055, -0.02, isHind ? 0.34 : 0.27],
      [toe * 0.05, 0.035, isHind ? 0.32 : 0.25],
    ], [[0, 0.009], [0.5, 0.012], [1, 0.006]], materials.face, {
      tubularSegments: 12,
      radialSegments: 6,
    });
    paw.add(toeLine);
  }

  const padMaterial = materials.pawPad;
  for (let pad = -1; pad <= 1; pad++) {
    paw.add(createLoft([
      [-0.012, 0.004, 0.004],
      [0.005, 0.035, 0.018],
      [0.035, 0.04, 0.025],
      [0.05, 0.005, 0.004],
    ], padMaterial, {
      centerX: pad * 0.075,
      centerZ: isHind ? 0.23 : 0.17,
      heightSegments: 12,
      radialSegments: 16,
    }));
  }
  paw.add(createLoft([
    [-0.018, 0.006, 0.005],
    [0.005, 0.065, 0.025],
    [0.055, 0.075, 0.035],
    [0.075, 0.008, 0.006],
  ], padMaterial, { centerZ: isHind ? 0.13 : 0.095, heightSegments: 14, radialSegments: 20 }));
  return paw;
}

function addLeg(torso, side, isHind, materials) {
  const hip = new THREE.Group();
  hip.position.set(
    side * (isHind ? 0.36 : 0.29),
    isHind ? -0.26 : -0.17,
    isHind ? -0.64 : 0.60,
  );
  torso.add(hip);

  if (isHind) {
    hip.add(createLoft([
      [-0.35, 0.035, 0.04],
      [-0.29, 0.23, 0.28],
      [-0.12, 0.34, 0.36],
      [0.10, 0.32, 0.34],
      [0.30, 0.23, 0.26],
      [0.34, 0.018, 0.025],
    ], materials.fur, { heightSegments: 40, radialSegments: 36, centerZ: -0.04 }));
  }

  hip.add(createLoft([
    [-0.39, 0.025, 0.035],
    [-0.34, isHind ? 0.16 : 0.135, isHind ? 0.20 : 0.16],
    [-0.19, isHind ? 0.18 : 0.15, isHind ? 0.22 : 0.17],
    [-0.025, isHind ? 0.16 : 0.13, isHind ? 0.18 : 0.15],
    [0.10, 0.035, 0.045],
  ], materials.fur, { heightSegments: 36, radialSegments: 32, centerZ: isHind ? 0.02 : 0 }));

  const knee = new THREE.Group();
  knee.position.set(0, -0.35, 0.015);
  hip.add(knee);
  knee.add(createLoft([
    [-0.31, 0.018, 0.025],
    [-0.27, 0.12, 0.13],
    [-0.13, 0.135, 0.15],
    [-0.02, 0.115, 0.13],
    [0.055, 0.015, 0.02],
  ], materials.fur, { heightSegments: 30, radialSegments: 28 }));

  const ankle = new THREE.Group();
  ankle.position.set(0, -0.29, 0.02);
  knee.add(ankle);
  const paw = addPaw(ankle, materials, isHind);
  return { hip, knee, ankle, paw, side, isHind };
}

function addScarf(torso, materials) {
  const scarf = new THREE.Group();
  scarf.position.set(0, 0.29, 0.53);
  torso.add(scarf);

  const points = [];
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    points.push([
      0.37 * Math.cos(angle),
      0.02 * Math.sin(angle),
      0.29 * Math.sin(angle),
    ]);
  }
  addLoop(scarf, points, 0.078, materials.scarf);

  const fold = createSweep([
    [-0.12, 0.02, 0.27],
    [-0.08, -0.02, 0.38],
    [0, -0.045, 0.42],
    [0.09, -0.02, 0.37],
    [0.13, 0.02, 0.28],
  ], [[0, 0.03], [0.5, 0.045], [1, 0.025]], materials.scarfLight, {
    tubularSegments: 28,
    radialSegments: 10,
  });
  scarf.add(fold);

  const tail = createSweep([
    [0.18, 0.00, 0.28],
    [0.27, -0.16, 0.32],
    [0.31, -0.34, 0.34],
    [0.28, -0.47, 0.32],
  ], [[0, 0.11], [0.35, 0.09], [0.75, 0.055], [1, 0.008]], materials.scarf, {
    tubularSegments: 32,
    radialSegments: 14,
  });
  scarf.add(tail);
  return scarf;
}

function createFluffGeometry() {
  const geometry = new THREE.SphereGeometry(1, 32, 24);
  const vertices = geometry.getAttribute("position");
  const point = new THREE.Vector3();
  for (let i = 0; i < vertices.count; i++) {
    point.fromBufferAttribute(vertices, i);
    const variation = 1
      + 0.035 * Math.sin(point.x * 9 + point.y * 3) * Math.sin(point.z * 11)
      + 0.018 * Math.sin(point.y * 13 + point.z * 7);
    vertices.setXYZ(i, point.x * variation, point.y * variation, point.z * variation);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function addBody(character, materials) {
  const torso = new THREE.Group();
  torso.position.y = 1.2;
  character.add(torso);
  torso.add(createLoft([
    [-0.50, 0.035, 0.11],
    [-0.43, 0.32, 0.54],
    [-0.23, 0.48, 0.83],
    [0.02, 0.53, 0.96],
    [0.27, 0.48, 0.84],
    [0.47, 0.34, 0.60],
    [0.52, 0.02, 0.08],
  ], materials.fur, { centerZ: -0.05, heightSegments: 64, radialSegments: 44 }));

  const legs = [];
  for (const side of [-1, 1]) {
    legs.push(addLeg(torso, side, false, materials));
    legs.push(addLeg(torso, side, true, materials));
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0.06, -0.95);
  torso.add(tail);
  const puff = new THREE.Mesh(createFluffGeometry(), materials.fur);
  puff.scale.set(0.21, 0.22, 0.22);
  puff.castShadow = true;
  tail.add(puff);

  const scarf = addScarf(torso, materials);
  return { torso, legs, tail, scarf };
}

export function createRabbit() {
  const materials = createMaterials();
  const character = new THREE.Group();
  character.name = "OriginalRabbit";
  character.scale.setScalar(0.88);

  const headRig = addHead(character, materials);
  const bodyRig = addBody(character, materials);
  character.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  return {
    character,
    head: headRig.head,
    ears: headRig.ears,
    ...bodyRig,
  };
}
