/** The gold 3D dancer, drawn with three.js. Imported on demand, so three stays out of the main bundle. */
import {
  ACESFilmicToneMapping,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
} from "three";

export interface DancerScene {
  /** Draw the dancer turned by `angle` radians; 0 faces the viewer, positive turns to the viewer's right. */
  render: (angle: number) => void;
  resize: () => void;
  dispose: () => void;
}

/** Reads the file written by packages/shared/brand/tools/dancer.mjs (layout described there). */
function parse(file: ArrayBuffer): BufferGeometry {
  const view = new DataView(file);
  if (file.byteLength < 20 || view.getUint32(0) !== 0x48534431) throw new Error("dancer.bin is not a dancer model");
  const vertices = view.getUint32(4, true);
  const body = view.getUint32(8, true);
  const tutu = view.getUint32(12, true);
  const scale = view.getFloat32(16, true);
  const normalsAt = 20 + vertices * 6;
  const indicesAt = normalsAt + vertices * 3 + ((vertices * 3) % 2);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(new Int16Array(file, 20, vertices * 3), (v) => v * scale), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Int8Array(file, normalsAt, vertices * 3), 3, true));
  geometry.setIndex(new BufferAttribute(new Uint16Array(file, indicesAt, body + tutu), 1));
  geometry.addGroup(0, body, 0);
  geometry.addGroup(body, tutu, 1);
  return geometry;
}

/** Dark studio with a few soft light panels: what the gold reflects. */
function studio(renderer: WebGLRenderer) {
  const scene = new Scene();
  scene.background = new Color(0x0d0a06);
  const plane = new PlaneGeometry(1, 1);
  const panels: [color: number, strength: number, width: number, height: number, x: number, y: number, z: number][] = [
    [0xfff1d0, 9, 3, 7, -6, 3, 4],
    [0xffd48a, 5, 2, 7, 7, 2, 1],
    [0xffe2ac, 8, 5, 2, 0, 8, 2],
    [0xffb84d, 6, 2, 6, -4, 1, -7],
    [0xfff1d0, 5, 1.2, 6, 4, 2, -7],
    [0x8a5a1c, 1.5, 12, 5, 0, -6, 2],
  ];
  const materials = panels.map(([color, strength, width, height, x, y, z]) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide });
    const panel = new Mesh(plane, material);
    panel.position.set(x, y, z);
    panel.scale.set(width, height, 1);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
    return material;
  });
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(scene, 0.03);
  generator.dispose();
  plane.dispose();
  materials.forEach((m) => m.dispose());
  return target;
}

/** Throws (or rejects) when WebGL is not available or the model cannot be loaded. */
export async function createDancerScene(canvas: HTMLCanvasElement, modelUrl: string, signal: AbortSignal): Promise<DancerScene> {
  const response = await fetch(modelUrl, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const geometry = parse(await response.arrayBuffer());
  signal.throwIfAborted();

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  const environment = studio(renderer);
  scene.environment = environment.texture;

  const gold = new MeshStandardMaterial({ color: 0xe0a52c, metalness: 1, roughness: 0.3 });
  const tulle = new MeshStandardMaterial({ color: 0xf3c95a, metalness: 0.85, roughness: 0.45, side: DoubleSide });
  const dancer = new Group();
  dancer.add(new Mesh(geometry, [gold, tulle]));
  scene.add(dancer);

  const key = new DirectionalLight(0xffe9c0, 2.2);
  key.position.set(-2, 3.5, 4);
  const rim = new DirectionalLight(0xffb640, 3);
  rim.position.set(2.5, 2, -4);
  scene.add(key, rim);

  const camera = new PerspectiveCamera(24, 1, 0.1, 20);
  const MIDDLE = 1.06;
  const HALF_HEIGHT = 1.13;
  const HALF_WIDTH = 0.52;

  const resize = () => {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Far enough back to fit the whole figure, whichever way the canvas is tight.
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(HALF_HEIGHT / slope, HALF_WIDTH / (slope * camera.aspect)) + 0.3;
    camera.position.set(0, MIDDLE + 0.3, distance);
    camera.lookAt(0, MIDDLE, 0);
    camera.updateProjectionMatrix();
  };
  resize();

  return {
    resize,
    render(angle) {
      dancer.rotation.y = angle;
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      gold.dispose();
      tulle.dispose();
      environment.dispose();
      renderer.dispose();
    },
  };
}
