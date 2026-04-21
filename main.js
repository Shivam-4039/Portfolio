import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';

// --- Scene, Camera, Renderer Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
// Add slight fog for depth perception fading into the void
scene.fog = new THREE.FogExp2(0x000000, 0.02); 

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector('#bg'),
  antialias: true,
  powerPreference: "high-performance",
});

renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);

// Start camera further back
camera.position.set(0, 0, 40);

// --- Colors ---
const NEON_GREEN = 0x39FF14;

// Multi-colored palette for stars and rings
const starColors = [
  new THREE.Color(0xffff00), // yellow
  new THREE.Color(0x0088ff), // light blue
  new THREE.Color(0xff0000), // red
  new THREE.Color(0xff69b4), // pink
  new THREE.Color(0xffffff)  // white
];

// --- Calming Concentric Hover Rings ---
const ringsGroup = new THREE.Group();

const ringMaterial = new THREE.MeshBasicMaterial({
  color: new THREE.Color(0xffff00), // Initial color
  transparent: true,
  opacity: 0.5, // Soft, glowing but not overpowering
});

// Soft, minimalist thin hoops
const outerRing = new THREE.Mesh(new THREE.TorusGeometry(11, 0.04, 16, 100), ringMaterial);
const middleRing = new THREE.Mesh(new THREE.TorusGeometry(8, 0.04, 16, 100), ringMaterial);
const innerRing = new THREE.Mesh(new THREE.TorusGeometry(5, 0.04, 16, 100), ringMaterial);

// Give them beautiful initial offsets
outerRing.rotation.x = Math.PI / 3;
middleRing.rotation.y = Math.PI / 4;
innerRing.rotation.x = -Math.PI / 6;

ringsGroup.add(outerRing, middleRing, innerRing);
scene.add(ringsGroup);

// --- Starfield (2000 Particles) ---
const particlesGeometry = new THREE.BufferGeometry();
const particlesCount = 2000;
const posArray = new Float32Array(particlesCount * 3);
const colorsArray = new Float32Array(particlesCount * 3);

// Create random particle distribution and colors
for(let i = 0; i < particlesCount; i++) {
  // Spread particles out along XYZ
  posArray[i * 3] = (Math.random() - 0.5) * 150;
  posArray[i * 3 + 1] = (Math.random() - 0.5) * 150;
  posArray[i * 3 + 2] = (Math.random() - 0.5) * 150;
  
  // Apply random star color
  const randColor = starColors[Math.floor(Math.random() * starColors.length)];
  colorsArray[i * 3] = randColor.r;
  colorsArray[i * 3 + 1] = randColor.g;
  colorsArray[i * 3 + 2] = randColor.b;
}

particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colorsArray, 3));

const particlesMaterial = new THREE.PointsMaterial({
  size: 0.15,
  vertexColors: true,
  transparent: true,
  opacity: 0.8,
  blending: THREE.AdditiveBlending
});

const particleMesh = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particleMesh);

// --- Post-Processing (Bloom for Neon Glow) ---
const renderScene = new RenderPass(scene, camera);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  1.5, // strength
  0.4, // radius
  0.85 // threshold
);

bloomPass.threshold = 0;
bloomPass.strength = 1.6; // Emphasize the neon glow intensely
bloomPass.radius = 0.5;

const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// --- Mouse Interaction System ---
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;

const windowHalfX = window.innerWidth / 2;
const windowHalfY = window.innerHeight / 2;

document.addEventListener('mousemove', (event) => {
  mouseX = (event.clientX - windowHalfX);
  mouseY = (event.clientY - windowHalfY);
});

// --- Scroll Mechanic ---
function moveCamera() {
  const t = document.body.getBoundingClientRect().top;

  // Gently rotate rings on scroll instead of moving their physical Y position
  ringsGroup.rotation.z += 0.005;

  // Camera flies forward through the field.
  // When t = 0 (top), Z is 40. As we scroll down, t is negative, Z decreases.
  // By multiplying mostly by slightly large fractions, we can push deeply to Z=5 or so.
  camera.position.z = 40 + t * 0.01;
  camera.position.x = t * -0.0002;
  camera.position.y = t * -0.0002;
}

// Attach to scroll and call once for initial position
document.body.onscroll = moveCamera;
moveCamera();

// --- Orbit Controls ---
// Use standard OrbitControls logic but disable manual zooming
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom = false; 
controls.enablePan = false;
controls.enableDamping = true; // adds smooth inertia

// --- Window Resize Handler ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// --- Animation Loop ---
const clock = new THREE.Clock();
let baseRotationX = 0;
let baseRotationY = 0;

function animate() {
  requestAnimationFrame(animate);
  const elapsedTime = clock.getElapsedTime();

  // Perpetual base rotation
  baseRotationY += 0.002;
  baseRotationX += 0.001;

  // Calculate target rotation based on mouse position
  // Reduce impact for subtlety
  targetX = mouseX * 0.0005;
  targetY = mouseY * 0.0005;

  // Elegant, serene autonomous rotations
  outerRing.rotation.y += 0.001;
  outerRing.rotation.z += 0.0005;
  
  middleRing.rotation.x += 0.0015;
  middleRing.rotation.y += 0.001;
  
  innerRing.rotation.z -= 0.002;
  innerRing.rotation.x -= 0.001;

  // Extremely subtle LERP mouse sway (very smooth)
  ringsGroup.rotation.y += 0.02 * (targetX - ringsGroup.rotation.y);
  ringsGroup.rotation.x += 0.02 * (targetY - ringsGroup.rotation.x);

  // Slow calming color fade over the starColors palette
  const colorSpeed = 0.08; // Decreased dramatically for extremely subtle fading
  const colorTime = elapsedTime * colorSpeed;
  const currIndex = Math.floor(colorTime) % starColors.length;
  const nextIndex = (currIndex + 1) % starColors.length;
  const lerpAlpha = colorTime - Math.floor(colorTime);
  
  ringMaterial.color.copy(starColors[currIndex]).lerp(starColors[nextIndex], lerpAlpha);

  // Particles perpetual rotation
  particleMesh.rotation.y = -0.005 * elapsedTime;
  
  // Subtle mouse-based tilt translation for particles (Parallax)
  const expectedParticleX = targetX * 10;
  const expectedParticleY = -targetY * 10;
  particleMesh.position.x += 0.02 * (expectedParticleX - particleMesh.position.x);
  particleMesh.position.y += 0.02 * (expectedParticleY - particleMesh.position.y);

  // Update controls
  controls.update();

  // Render via composer for Bloom effect (do not call renderer.render directly)
  composer.render();
}

animate();

// --- Connect Modal Interaction Logic ---
const connectBtn = document.getElementById('connect-btn');
const connectModal = document.getElementById('connect-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const contactForm = document.getElementById('contact-form');

// Open Modal
connectBtn.addEventListener('click', () => {
  connectModal.classList.remove('hidden');
});

// Close Modal via Button
closeModalBtn.addEventListener('click', () => {
  connectModal.classList.add('hidden');
});

// Close Modal via Overlay Click
connectModal.addEventListener('click', (event) => {
  if (event.target === connectModal) {
    connectModal.classList.add('hidden');
  }
});

// Prevent form submission from reloading page (placeholder logic)
contactForm.addEventListener('submit', (event) => {
  event.preventDefault();
  alert('Transmission Sent! (This is a placeholder action)');
  connectModal.classList.add('hidden');
  contactForm.reset();
});

// --- Mouse Wheel & Arrow Support for Horizontal Slider ---
const projectList = document.querySelector('.project-list');
if (projectList) {
  projectList.addEventListener('wheel', (evt) => {
    if (evt.deltaY !== 0) {
      evt.preventDefault();
      projectList.scrollLeft += evt.deltaY;
    }
  });
}

const leftArrow = document.querySelector('.left-arrow');
const rightArrow = document.querySelector('.right-arrow');

if (leftArrow && rightArrow && projectList) {
  leftArrow.addEventListener('click', () => {
    // Scroll roughly 1 card width backward
    projectList.scrollBy({ left: -360, behavior: 'smooth' }); 
  });
  
  rightArrow.addEventListener('click', () => {
    // Scroll roughly 1 card width forward
    projectList.scrollBy({ left: 360, behavior: 'smooth' });
  });
}
