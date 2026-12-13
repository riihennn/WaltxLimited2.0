import * as THREE from "three";

export interface StoneMonolithController {
  update: (scrollT: number, elapsed: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

function ridgeNoise(x: number, y: number, z: number): number {
  const n1 = Math.sin(x * 2.4 + y * 1.3) * Math.cos(z * 2.1 - x * 0.9);
  const n2 = Math.sin(y * 3.7 - z * 2.6) * Math.cos(x * 3.1 + z * 1.8);
  const n3 = Math.sin((x + y + z) * 5.2) * Math.cos((x - y) * 4.4);
  const ridge = 1 - Math.abs(Math.sin(x * 3.2 + z * 2.7 + n1 * 0.9));
  return 0.24 * n1 + 0.14 * n2 + 0.06 * n3 + 0.18 * (ridge - 0.5);
}

/** Build non-indexed subdivided icosahedron triangles on a sphere of given radius. */
function buildIcoGeometry(radius: number, subdivisions = 2): THREE.BufferGeometry {
  const t = (1 + Math.sqrt(5)) / 2;
  const rawVerts = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());

  let tris: THREE.Vector3[][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ].map(([a, b, c]) => [rawVerts[a], rawVerts[b], rawVerts[c]]);

  for (let s = 0; s < subdivisions; s++) {
    const next: THREE.Vector3[][] = [];
    for (const [a, b, c] of tris) {
      const ab = a.clone().add(b).normalize();
      const bc = b.clone().add(c).normalize();
      const ca = c.clone().add(a).normalize();
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    tris = next;
  }

  const pos = new Float32Array(tris.length * 9);
  for (let i = 0; i < tris.length; i++) {
    const [a, b, c] = tris[i];
    const o = i * 9;
    pos[o] = a.x * radius; pos[o + 1] = a.y * radius; pos[o + 2] = a.z * radius;
    pos[o + 3] = b.x * radius; pos[o + 4] = b.y * radius; pos[o + 5] = b.z * radius;
    pos[o + 6] = c.x * radius; pos[o + 7] = c.y * radius; pos[o + 8] = c.z * radius;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return geo;
}

export function createStoneMonolithScene(
  canvas: HTMLCanvasElement,
  initialWidth: number,
  initialHeight: number
): StoneMonolithController {
  const w0 = Math.max(1, initialWidth);
  const h0 = Math.max(1, initialHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, w0 < 768 ? 1.25 : 1.75);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(dpr);
  renderer.setSize(w0, h0, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 50);
  camera.position.set(0, 0.05, w0 < 768 ? 8.2 : 6.1);

  scene.add(new THREE.AmbientLight(0x18202c, 0.9));

  const rimCool = new THREE.DirectionalLight(0x8fb8e8, 1.55);
  rimCool.position.set(-3.5, 4.5, -3.5);
  scene.add(rimCool);

  const keyLight = new THREE.DirectionalLight(0xc8daf0, 0.75);
  keyLight.position.set(3.5, 2.5, 4.8);
  scene.add(keyLight);

  const rimBottom = new THREE.DirectionalLight(0x526e94, 0.65);
  rimBottom.position.set(0, -4, 2);
  scene.add(rimBottom);

  const fillWarm = new THREE.PointLight(0xff5522, 2.4, 12);
  fillWarm.position.set(-2.5, -1.8, 2.6);
  scene.add(fillWarm);

  const coreLight = new THREE.PointLight(0x44aaff, 0, 10);
  coreLight.position.set(0, 0, 0);
  scene.add(coreLight);

  const root = new THREE.Group();
  scene.add(root);

  const coreGeo = new THREE.SphereGeometry(0.46, 20, 14);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x55bbff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  root.add(coreMesh);

  // Build displaced volcanic obsidian monolith & fracture into 14 Voronoi chunks
  const baseGeo = buildIcoGeometry(1.38, 3);
  const posAttr = baseGeo.attributes.position;
  const vTmp = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    vTmp.fromBufferAttribute(posAttr, i);
    const dir = vTmp.clone().normalize();
    const disp = 1 + ridgeNoise(dir.x, dir.y, dir.z);
    vTmp.copy(dir).multiplyScalar(1.42 * disp);
    vTmp.y *= 1.24;
    vTmp.x *= 0.92;
    vTmp.z *= 0.88;
    posAttr.setXYZ(i, vTmp.x, vTmp.y, vTmp.z);
  }
  baseGeo.computeVertexNormals();

  const CHUNK_COUNT = 14;
  const seeds: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < CHUNK_COUNT; i++) {
    const y = 1 - (i / (CHUNK_COUNT - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    seeds.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r));
  }

  const buckets: number[][] = Array.from({ length: CHUNK_COUNT }, () => []);
  const posArr = posAttr.array as Float32Array;
  const triCount = posArr.length / 9;
  const triCentroid = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const b = t * 9;
    triCentroid
      .set(
        (posArr[b] + posArr[b + 3] + posArr[b + 6]) / 3,
        (posArr[b + 1] + posArr[b + 4] + posArr[b + 7]) / 3,
        (posArr[b + 2] + posArr[b + 5] + posArr[b + 8]) / 3
      )
      .normalize();

    let bestIdx = 0;
    let bestDot = -Infinity;
    for (let s = 0; s < CHUNK_COUNT; s++) {
      const d = triCentroid.dot(seeds[s]);
      if (d > bestDot) {
        bestDot = d;
        bestIdx = s;
      }
    }
    for (let k = 0; k < 9; k++) buckets[bestIdx].push(posArr[b + k]);
  }
  baseGeo.dispose();

  const stoneMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b202b,
    emissive: 0x05070c,
    roughness: 0.72,
    metalness: 0.18,
    clearcoat: 0.12,
    flatShading: true,
    side: THREE.DoubleSide,
  });

  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x627c9c,
    transparent: true,
    opacity: 0.14,
  });

  interface Chunk {
    group: THREE.Group;
    dir: THREE.Vector3;
    spin: THREE.Vector3;
    meshGeo: THREE.BufferGeometry;
    edgeGeo: THREE.EdgesGeometry;
  }

  const chunks: Chunk[] = [];
  buckets.forEach((verts, idx) => {
    if (!verts.length) return;
    const chunkGeo = new THREE.BufferGeometry();
    chunkGeo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    chunkGeo.computeVertexNormals();

    const edgeGeo = new THREE.EdgesGeometry(chunkGeo, 18);
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(chunkGeo, stoneMat);
    const wire = new THREE.LineSegments(edgeGeo, edgeMat);
    wire.scale.setScalar(1.002);
    group.add(mesh);
    group.add(wire);
    root.add(group);

    const dir = seeds[idx].clone().normalize();
    const spin = new THREE.Vector3(
      Math.sin(idx * 2.1),
      Math.cos(idx * 1.7),
      Math.sin(idx * 3.3 + 0.8)
    ).normalize();
    chunks.push({ group, dir, spin, meshGeo: chunkGeo, edgeGeo });
  });

  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  return {
    update: (scrollT: number, elapsed: number) => {
      const fracture = smoothstep(0.28, 0.56, scrollT);
      const peakGlow =
        smoothstep(0.3, 0.44, scrollT) * (1 - smoothstep(0.46, 0.68, scrollT));

      root.rotation.y = scrollT * Math.PI * 1.5 + elapsed * 0.09;
      root.rotation.x = Math.sin(scrollT * Math.PI) * 0.26 + Math.cos(elapsed * 0.25) * 0.05;
      root.position.y = Math.sin(elapsed * 0.8) * 0.045;

      chunks.forEach((c, i) => {
        const dist = fracture * (0.72 + (i % 3) * 0.22);
        c.group.position.copy(c.dir).multiplyScalar(dist);
        const angle = fracture * (0.42 + (i % 4) * 0.14);
        c.group.rotation.set(
          c.spin.x * angle,
          c.spin.y * angle,
          c.spin.z * angle
        );
      });

      coreMesh.visible = fracture > 0.01;
      coreMat.opacity = Math.min(0.85, peakGlow * 0.9 + fracture * 0.18);
      coreMesh.scale.setScalar(0.8 + peakGlow * 0.55);
      coreLight.intensity = peakGlow * 6.5 + fracture * 1.4;
      edgeMat.opacity = 0.1 + peakGlow * 0.22;

      renderer.render(scene, camera);
    },
    resize: (width: number, height: number) => {
      const rw = Math.max(1, width);
      const rh = Math.max(1, height);
      camera.aspect = rw / rh;
      camera.position.z = rw < 768 ? 8.2 : 6.1;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, rw < 768 ? 1.25 : 1.75));
      renderer.setSize(rw, rh, false);
    },
    dispose: () => {
      chunks.forEach((c) => {
        c.meshGeo.dispose();
        c.edgeGeo.dispose();
      });
      coreGeo.dispose();
      coreMat.dispose();
      stoneMat.dispose();
      edgeMat.dispose();
      renderer.dispose();
    },
  };
}
