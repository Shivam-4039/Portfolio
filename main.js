import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.FogExp2(0x000000, 0.016);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector('#bg'),
  antialias: true,
  powerPreference: 'high-performance',
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
camera.position.set(0, 0, 38);

const nodeCount = 90;
const connectionDistance = 10;
const nodePositions = new Float32Array(nodeCount * 3);
const nodeColors = new Float32Array(nodeCount * 3);
const nodeVelocities = [];
const shirtBlue = new THREE.Color(0x7fa8d6);
const mutedSlate = new THREE.Color(0x75869a);

for (let i = 0; i < nodeCount; i++) {
  nodePositions[i * 3] = (Math.random() - 0.5) * 72;
  nodePositions[i * 3 + 1] = (Math.random() - 0.5) * 48;
  nodePositions[i * 3 + 2] = (Math.random() - 0.5) * 38;

  const nodeColor = i % 3 === 0 ? shirtBlue : mutedSlate;
  nodeColors[i * 3] = nodeColor.r;
  nodeColors[i * 3 + 1] = nodeColor.g;
  nodeColors[i * 3 + 2] = nodeColor.b;

  nodeVelocities.push(new THREE.Vector3(
    (Math.random() - 0.5) * 0.012,
    (Math.random() - 0.5) * 0.012,
    (Math.random() - 0.5) * 0.008
  ));
}

const nodeGeometry = new THREE.BufferGeometry();
nodeGeometry.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
nodeGeometry.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3));

const nodeMaterial = new THREE.PointsMaterial({
  size: 0.16,
  vertexColors: true,
  transparent: true,
  opacity: 0.88,
  sizeAttenuation: true,
});

const constellation = new THREE.Points(nodeGeometry, nodeMaterial);
scene.add(constellation);

const maxConnections = (nodeCount * (nodeCount - 1)) / 2;
const linePositions = new Float32Array(maxConnections * 6);
const lineColors = new Float32Array(maxConnections * 6);

const lineGeometry = new THREE.BufferGeometry();
lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

const lineMaterial = new THREE.LineBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.20,
  depthWrite: false,
});

const connections = new THREE.LineSegments(lineGeometry, lineMaterial);
scene.add(connections);

let targetMouseX = 0;
let targetMouseY = 0;
let cursorNdcX = 0;
let cursorNdcY = 0;

document.addEventListener('mousemove', (event) => {
  targetMouseX = event.clientX / window.innerWidth - 0.5;
  targetMouseY = event.clientY / window.innerHeight - 0.5;
  cursorNdcX = (event.clientX / window.innerWidth) * 2 - 1;
  cursorNdcY = -(event.clientY / window.innerHeight) * 2 + 1;
});

function moveCamera() {
  const scrollOffset = document.body.getBoundingClientRect().top;
  camera.position.z = 38 + scrollOffset * 0.003;
  camera.position.x = scrollOffset * -0.00004;
  camera.position.y = scrollOffset * -0.00004;
}

document.body.onscroll = moveCamera;
moveCamera();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
const nodeVectorA = new THREE.Vector3();
const nodeVectorB = new THREE.Vector3();

function updateConstellation(delta) {
  for (let i = 0; i < nodeCount; i++) {
    const offset = i * 3;
    nodePositions[offset] += nodeVelocities[i].x * delta;
    nodePositions[offset + 1] += nodeVelocities[i].y * delta;
    nodePositions[offset + 2] += nodeVelocities[i].z * delta;

    if (Math.abs(nodePositions[offset]) > 36) nodeVelocities[i].x *= -1;
    if (Math.abs(nodePositions[offset + 1]) > 24) nodeVelocities[i].y *= -1;
    if (Math.abs(nodePositions[offset + 2]) > 19) nodeVelocities[i].z *= -1;

    const projectedNode = new THREE.Vector3(
      nodePositions[offset],
      nodePositions[offset + 1],
      nodePositions[offset + 2]
    )
      .applyEuler(constellation.rotation)
      .add(constellation.position)
      .project(camera);

    const cursorDistance = Math.hypot(
      projectedNode.x - cursorNdcX,
      projectedNode.y - cursorNdcY
    );
    const proximity = Math.max(0, 1 - cursorDistance / 0.22);
    const baseColor = i % 3 === 0 ? shirtBlue : mutedSlate;
    const nodeColor = baseColor.clone().lerp(shirtBlue, proximity);

    nodeColors[offset] = nodeColor.r;
    nodeColors[offset + 1] = nodeColor.g;
    nodeColors[offset + 2] = nodeColor.b;
  }

  nodeGeometry.attributes.position.needsUpdate = true;
  nodeGeometry.attributes.color.needsUpdate = true;

  let vertexIndex = 0;
  for (let i = 0; i < nodeCount; i++) {
    nodeVectorA.set(
      nodePositions[i * 3],
      nodePositions[i * 3 + 1],
      nodePositions[i * 3 + 2]
    );

    for (let j = i + 1; j < nodeCount; j++) {
      nodeVectorB.set(
        nodePositions[j * 3],
        nodePositions[j * 3 + 1],
        nodePositions[j * 3 + 2]
      );

      const distance = nodeVectorA.distanceTo(nodeVectorB);
      if (distance > connectionDistance) continue;

      const strength = 1 - distance / connectionDistance;
      const projectedA = nodeVectorA.clone()
        .applyEuler(constellation.rotation)
        .add(constellation.position)
        .project(camera);
      const projectedB = nodeVectorB.clone()
        .applyEuler(constellation.rotation)
        .add(constellation.position)
        .project(camera);
      const proximityA = Math.max(0, 1 - Math.hypot(
        projectedA.x - cursorNdcX,
        projectedA.y - cursorNdcY
      ) / 0.22);
      const proximityB = Math.max(0, 1 - Math.hypot(
        projectedB.x - cursorNdcX,
        projectedB.y - cursorNdcY
      ) / 0.22);
      const reactiveStrength = Math.max(proximityA, proximityB);
      const fadedColor = shirtBlue.clone().multiplyScalar(
        strength * (0.7 + reactiveStrength * 0.55)
      );

      linePositions[vertexIndex] = nodeVectorA.x;
      linePositions[vertexIndex + 1] = nodeVectorA.y;
      linePositions[vertexIndex + 2] = nodeVectorA.z;
      linePositions[vertexIndex + 3] = nodeVectorB.x;
      linePositions[vertexIndex + 4] = nodeVectorB.y;
      linePositions[vertexIndex + 5] = nodeVectorB.z;

      for (let k = 0; k < 6; k += 3) {
        lineColors[vertexIndex + k] = fadedColor.r;
        lineColors[vertexIndex + k + 1] = fadedColor.g;
        lineColors[vertexIndex + k + 2] = fadedColor.b;
      }

      vertexIndex += 6;
    }
  }

  lineGeometry.setDrawRange(0, vertexIndex / 3);
  lineGeometry.attributes.position.needsUpdate = true;
  lineGeometry.attributes.color.needsUpdate = true;
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta() * 60, 2);

  updateConstellation(delta);

  constellation.position.x += 0.008 * (targetMouseX * 0.8 - constellation.position.x);
  constellation.position.y += 0.008 * (-targetMouseY * 0.8 - constellation.position.y);
  connections.position.copy(constellation.position);
  constellation.rotation.y = clock.getElapsedTime() * 0.002;
  connections.rotation.copy(constellation.rotation);

  renderer.render(scene, camera);
}

animate();

const connectBtn = document.getElementById('connect-btn');
const connectModal = document.getElementById('connect-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const contactForm = document.getElementById('contact-form');
const resumePreviewBtn = document.getElementById('resume-preview-btn');
const resumeModal = document.getElementById('resume-modal');
const closeResumeModalBtn = document.getElementById('close-resume-modal-btn');
const closeResumeActionBtn = document.getElementById('close-resume-action-btn');
const orthoRadPreviewBtn = document.getElementById('orthorad-preview-btn');
const orthoRadModal = document.getElementById('orthorad-modal');
const closeOrthoRadModalBtn = document.getElementById('close-orthorad-modal-btn');
const closeOrthoRadActionBtn = document.getElementById('close-orthorad-action-btn');

connectBtn.addEventListener('click', () => {
  connectModal.classList.remove('hidden');
});

closeModalBtn.addEventListener('click', () => {
  connectModal.classList.add('hidden');
});

resumePreviewBtn.addEventListener('click', () => {
  resumeModal.classList.remove('hidden');
});

function closeResumePreview() {
  resumeModal.classList.add('hidden');
}

closeResumeModalBtn.addEventListener('click', closeResumePreview);
closeResumeActionBtn.addEventListener('click', closeResumePreview);

orthoRadPreviewBtn.addEventListener('click', () => {
  orthoRadModal.classList.remove('hidden');
});

function closeOrthoRadPreview() {
  orthoRadModal.classList.add('hidden');
}

closeOrthoRadModalBtn.addEventListener('click', closeOrthoRadPreview);
closeOrthoRadActionBtn.addEventListener('click', closeOrthoRadPreview);

connectModal.addEventListener('click', (event) => {
  if (event.target === connectModal) {
    connectModal.classList.add('hidden');
  }
});

resumeModal.addEventListener('click', (event) => {
  if (event.target === resumeModal) {
    closeResumePreview();
  }
});

orthoRadModal.addEventListener('click', (event) => {
  if (event.target === orthoRadModal) {
    closeOrthoRadPreview();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  closeResumePreview();
  closeOrthoRadPreview();
  connectModal.classList.add('hidden');
});

contactForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const submitButton = document.getElementById('contact-submit-btn');
  const statusText = document.getElementById('contact-status');
  const formData = new FormData(contactForm);

  submitButton.disabled = true;
  submitButton.textContent = 'Sending...';
  statusText.textContent = '';

  fetch('https://formspree.io/f/mqpbbdgw', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
    body: formData,
  })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error('The transmission could not be delivered.');
      }

      statusText.textContent = 'Transmission received.';
      contactForm.reset();
    })
    .catch((error) => {
      statusText.textContent = error.message;
    })
    .finally(() => {
      submitButton.disabled = false;
      submitButton.textContent = 'Send Transmission';
    });
});

const projectList = document.querySelector('.project-list');

if (projectList) {
  projectList.addEventListener('wheel', (event) => {
    if (event.deltaY !== 0) {
      event.preventDefault();
      projectList.scrollLeft += event.deltaY;
    }
  });
}

const leftArrow = document.querySelector('.left-arrow');
const rightArrow = document.querySelector('.right-arrow');

if (leftArrow && rightArrow && projectList) {
  leftArrow.addEventListener('click', () => {
    projectList.scrollBy({ left: -360, behavior: 'smooth' });
  });

  rightArrow.addEventListener('click', () => {
    projectList.scrollBy({ left: 360, behavior: 'smooth' });
  });
}

document.querySelectorAll('.project-card').forEach((card) => {
  card.addEventListener('mousemove', (event) => {
    const bounds = card.getBoundingClientRect();
    const mouseX = ((event.clientX - bounds.left) / bounds.width) * 100;
    const mouseY = ((event.clientY - bounds.top) / bounds.height) * 100;
    card.style.setProperty('--mouse-x', `${mouseX}%`);
    card.style.setProperty('--mouse-y', `${mouseY}%`);
  });

  card.addEventListener('mouseleave', () => {
    card.style.setProperty('--mouse-x', '50%');
    card.style.setProperty('--mouse-y', '50%');
  });
});

const revealTargets = document.querySelectorAll('.section, .project-card');

if ('IntersectionObserver' in window) {
  revealTargets.forEach((target) => target.classList.add('reveal-ready'));

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      if (entry.target.classList.contains('project-card')) {
        const cards = Array.from(document.querySelectorAll('.project-card'));
        const index = cards.indexOf(entry.target);
        entry.target.style.transitionDelay = `${index * 90}ms`;
      }

      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -8% 0px',
  });

  revealTargets.forEach((target) => revealObserver.observe(target));
} 
