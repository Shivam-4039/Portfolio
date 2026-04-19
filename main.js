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

// --- Central Wireframe Geometric Shape (Icosahedron) ---
const icosahedronGeometry = new THREE.IcosahedronGeometry(10, 1);
const icosahedronMaterial = new THREE.MeshBasicMaterial({ 
  color: NEON_GREEN, 
  wireframe: true,
  transparent: true,
  opacity: 0.9,
});
const icosahedron = new THREE.Mesh(icosahedronGeometry, icosahedronMaterial);
scene.add(icosahedron);

// Add an inner solid structure just to give it depth
const innerGeometry = new THREE.IcosahedronGeometry(9, 0);
const innerMaterial = new THREE.MeshBasicMaterial({ 
  color: 0x051a05, 
  transparent: true,
  opacity: 0.4 
});
const innerMesh = new THREE.Mesh(innerGeometry, innerMaterial);
icosahedron.add(innerMesh);

// --- Starfield (2000 Particles) ---
const particlesGeometry = new THREE.BufferGeometry();
const particlesCount = 2000;
const posArray = new Float32Array(particlesCount * 3);

// Create random particle distribution
for(let i = 0; i < particlesCount * 3; i++) {
  // Spread particles out along XYZ
  posArray[i] = (Math.random() - 0.5) * 150;
}

particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));

const particlesMaterial = new THREE.PointsMaterial({
  size: 0.15,
  color: 0x88ff88,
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
  
  // Rotate the big shape slightly on scroll as well
  icosahedron.rotation.z += 0.005;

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

  // LERP towards base + target rotation for the geometric shape
  icosahedron.rotation.y += 0.05 * ((baseRotationY + targetX) - icosahedron.rotation.y);
  icosahedron.rotation.x += 0.05 * ((baseRotationX + targetY) - icosahedron.rotation.x);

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
