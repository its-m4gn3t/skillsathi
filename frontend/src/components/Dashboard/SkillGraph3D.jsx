import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const PALETTE = [0xf59e0b, 0x16a34a, 0x6366f1, 0xec4899, 0x0ea5e9, 0xf97316, 0x14b8a6];

const buildGraph = (stats) => {
  const hubs = [
    { label: 'SkillSathi', size: 1.5, color: 0xf59e0b },
    { label: 'Gurus', size: 0.65 + Math.min(Number(stats?.gurus || 0), 50) / 60, color: 0x16a34a },
    { label: 'Shishyas', size: 0.65 + Math.min(Number(stats?.shishyas || 0), 100) / 110, color: 0x6366f1 },
    { label: 'Skills', size: 0.65 + Math.min(Number(stats?.activeSkills || 0), 60) / 70, color: 0xec4899 },
    { label: 'Bookings', size: 0.65 + Math.min(Number(stats?.totalBookings || 0), 80) / 90, color: 0x0ea5e9 },
    { label: 'Points', size: 0.65 + Math.min(Number(stats?.pointsCirculating || 0), 5000) / 6000, color: 0xf97316 },
    { label: 'Revenue', size: 0.65 + Math.min(Number(stats?.revenueInr || 0), 5000) / 6000, color: 0x14b8a6 },
  ];

  const positions = [
    [0, 0, 0],
    [3.2, 1.1, 0.4],
    [-3.1, 1.4, -0.6],
    [2.4, -1.8, 1.2],
    [-2.5, -1.7, 0.8],
    [0.4, 2.6, -2.2],
    [-0.6, -2.9, -1.6],
  ];

  return hubs.map((hub, index) => ({
    ...hub,
    position: new THREE.Vector3(...positions[index]),
  }));
};

const SkillGraph3D = ({ stats }) => {
  const mountRef = useRef(null);
  const statsRef = useRef(stats);
  const [unsupported, setUnsupported] = useState(false);
  statsRef.current = stats;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) {
      setUnsupported(true);
      return undefined;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0.6, 9.5);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setUnsupported(true);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 320);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const pointLight = new THREE.PointLight(0xffffff, 1.4, 40);
    pointLight.position.set(5, 6, 8);
    scene.add(pointLight);

    const group = new THREE.Group();
    scene.add(group);

    const nodes = buildGraph(statsRef.current);
    const meshes = [];

    nodes.forEach((node, index) => {
      const geometry = new THREE.SphereGeometry(node.size, 28, 20);
      const material = new THREE.MeshStandardMaterial({
        color: node.color,
        roughness: 0.35,
        metalness: 0.25,
        emissive: new THREE.Color(node.color).multiplyScalar(0.18),
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(node.position);
      mesh.userData.base = node.position.clone();
      mesh.userData.phase = index * 0.9;
      group.add(mesh);
      meshes.push(mesh);

      if (index > 0) {
        const lineGeometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          node.position.clone(),
        ]);
        const lineMaterial = new THREE.LineBasicMaterial({
          color: PALETTE[index % PALETTE.length],
          transparent: true,
          opacity: 0.45,
        });
        group.add(new THREE.Line(lineGeometry, lineMaterial));
      }
    });

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let targetRotX = -0.15;
    let targetRotY = 0.25;

    const onPointerDown = (event) => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const onPointerMove = (event) => {
      if (!dragging) return;
      targetRotY += (event.clientX - lastX) * 0.006;
      targetRotX += (event.clientY - lastY) * 0.004;
      targetRotX = Math.max(-0.9, Math.min(0.9, targetRotX));
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resize = () => {
      const width = mount.clientWidth || 640;
      const height = mount.clientHeight || 320;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', resize);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      group.rotation.y += (targetRotY - group.rotation.y) * 0.05;
      group.rotation.x += (targetRotX - group.rotation.x) * 0.05;
      if (!dragging) targetRotY += 0.0022;

      meshes.forEach((mesh, index) => {
        const base = mesh.userData.base;
        if (index === 0) {
          mesh.position.set(base.x, base.y + Math.sin(elapsed * 1.3) * 0.06, base.z);
        } else {
          const pulse = 1 + Math.sin(elapsed * 1.8 + mesh.userData.phase) * 0.045;
          mesh.scale.setScalar(pulse);
        }
      });

      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach((mat) => mat.dispose());
          else child.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  if (unsupported) {
    return (
      <div className="flex h-72 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/40 p-6 text-center sm:h-80">
        <p className="text-sm font-semibold">3D graph is not available in this browser</p>
        <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">This browser cannot draw WebGL. All platform numbers are shown in the cards above.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        ref={mountRef}
        className="h-72 w-full overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-card to-card sm:h-80"
        aria-label="Interactive 3D graph of platform activity"
        role="img"
      />
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        {['Gurus', 'Shishyas', 'Skills', 'Bookings', 'Points', 'Revenue'].map((label) => (
          <span key={label} className="rounded-full border border-border bg-card px-2.5 py-1">
            {label}
          </span>
        ))}
        <span className="ml-auto">Drag to rotate the graph.</span>
      </div>
    </div>
  );
};

export default SkillGraph3D;
