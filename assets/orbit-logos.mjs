// In assets/ with three and esbuild installed: esbuild orbit-logos.mjs --bundle --minify --format=esm --loader:.glb=binary --outfile=orbit-logos.js
import {
  AmbientLight, Box3, DirectionalLight, Group, MeshStandardMaterial,
  OrthographicCamera, Scene, Vector3, WebGLRenderer
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import bytes from './talantiora.glb';
function mount(stage,color) {
const canvas = stage.querySelector('canvas');
const poster = stage.querySelector('.logo-poster');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

async function showLogo() {
  const renderer = new WebGLRenderer({canvas,alpha:true,antialias:true});
  const scene = new Scene();
  const camera = new OrthographicCamera(-1,1,1,-1,.1,30);
  camera.position.z = 8;
  const pivot = new Group();
  scene.add(pivot, new AmbientLight(0xffffff,1.8));
  for (const [x,y,z,brightness] of [[-2,4,5,3],[2,-3,1,1],[1,1,-4,4]]) {
    const light = new DirectionalLight(0xffffff,brightness);
    light.position.set(x,y,z);
    scene.add(light);
  }
  const {scene:model} = await new GLTFLoader().parseAsync(bytes.buffer,'');
  const bounds = new Box3().setFromObject(model);
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3());
  model.position.sub(center);
  const unit = new Group();
  unit.add(model);
  unit.scale.setScalar(5 / size.x);
  pivot.add(unit);
  const finish = new MeshStandardMaterial({color,roughness:.36,metalness:.18});
  model.traverse(object => { if (object.isMesh) object.material = finish; });

  let x = 0, y = 0, frame;
  function draw() {
    frame = undefined;
    pivot.rotation.x += (x - pivot.rotation.x) * .17;
    pivot.rotation.y += (y - pivot.rotation.y) * .17;
    renderer.render(scene,camera);
    if (Math.abs(x-pivot.rotation.x) + Math.abs(y-pivot.rotation.y) > .001) queueDraw();
  }
  function queueDraw() { frame ??= requestAnimationFrame(draw); }
  function resize() {
    const {clientWidth:width,clientHeight:height} = stage;
    const aspect = width / Math.max(1,height);
    const halfWidth = Math.max(2.85, .72 * aspect);
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfWidth / aspect;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
    renderer.setSize(width,height,false);
    queueDraw();
  }
  stage.addEventListener('pointermove',event => {
    if (motion.matches || event.pointerType !== 'mouse') return;
    const rect = stage.getBoundingClientRect();
    x = (.5 - (event.clientY-rect.top)/rect.height) * .22;
    y = ((event.clientX-rect.left)/rect.width - .5) * .34;
    queueDraw();
  });
  function centerLogo() { x = y = 0; queueDraw(); }
  stage.addEventListener('pointerleave',centerLogo);
  motion.addEventListener('change',centerLogo);
  canvas.addEventListener('webglcontextlost',event => {
    event.preventDefault();
    canvas.hidden = true;
    poster.hidden = false;
  });
  canvas.addEventListener('webglcontextrestored',() => {
    resize();
    canvas.hidden = false;
    poster.hidden = true;
  });
  canvas.hidden = false;
  resize();
  renderer.render(scene,camera);
  poster.hidden = true;
  new ResizeObserver(resize).observe(stage);
}

showLogo().catch(() => { canvas.hidden = true; poster.hidden = false; });

}
mount(document.querySelector('#logo-stage'),0xbcbcbc);
mount(document.querySelector('#hero-logo-stage'),0xffad63);
