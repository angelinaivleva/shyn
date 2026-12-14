import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';
import { HeroFallback } from './HeroFallback.jsx';
import { rng } from '../art/RidgeArt.jsx';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch {
    return false;
  }
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function useMountainGeometry(seed = 7) {
  return useMemo(() => {
    const rand = rng(seed);
    const geo = new THREE.ConeGeometry(1.6, 2.2, 9, 5, false);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    // Displace shared vertices consistently (cone has duplicated seam vertices) via a position-keyed cache.
    const cache = new Map();
    for (let i = 0; i < pos.count; i += 1) {
      v.fromBufferAttribute(pos, i);
      const key = `${v.x.toFixed(3)}|${v.y.toFixed(3)}|${v.z.toFixed(3)}`;
      let off = cache.get(key);
      if (!off) {
        const isApex = v.y > 1.09;
        const isBase = v.y < -1.09;
        const k = isApex ? 0 : isBase ? 0.12 : 0.28;
        off = [(rand() - 0.5) * k, isBase ? 0 : (rand() - 0.5) * k * 0.9, (rand() - 0.5) * k];
        cache.set(key, off);
      }
      pos.setXYZ(i, v.x + off[0], v.y + off[1], v.z + off[2]);
    }
    geo.computeVertexNormals();
    const flat = geo.toNonIndexed();
    flat.computeVertexNormals();
    return flat;
  }, [seed]);
}

function Mountain() {
  const group = useRef();
  const main = useMountainGeometry(7);
  const side = useMountainGeometry(21);
  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    g.rotation.y += delta * 0.08;
    const tx = state.pointer.y * 0.12;
    const tz = -state.pointer.x * 0.08;
    g.rotation.x += (tx - g.rotation.x) * 0.04;
    g.rotation.z += (tz - g.rotation.z) * 0.04;
    state.camera.position.x += (state.pointer.x * 0.6 - state.camera.position.x) * 0.03;
    state.camera.lookAt(0, 0.1, 0);
  });
  return (
    <group ref={group} position={[0, -0.25, 0]}>
      <mesh geometry={main} castShadow receiveShadow>
        <meshStandardMaterial color="#d9d7d0" roughness={1} metalness={0} flatShading />
        <Edges threshold={20} color="#0B0B0B" />
      </mesh>
      <mesh geometry={side} position={[1.15, -0.45, 0.35]} scale={[0.62, 0.6, 0.62]} castShadow>
        <meshStandardMaterial color="#bdbbb4" roughness={1} metalness={0} flatShading />
        <Edges threshold={20} color="#0B0B0B" />
      </mesh>
      <mesh geometry={side} position={[-1.05, -0.6, -0.3]} scale={[0.5, 0.45, 0.5]} rotation={[0, 1.3, 0]} castShadow>
        <meshStandardMaterial color="#8c8b86" roughness={1} metalness={0} flatShading />
      </mesh>
      {/* plinth */}
      <mesh position={[0, -1.32, 0]} receiveShadow>
        <cylinderGeometry args={[2.4, 2.4, 0.12, 48]} />
        <meshStandardMaterial color="#0B0B0B" roughness={1} />
      </mesh>
    </group>
  );
}

export default function Hero3D({ label = 'Slowly rotating low-poly mountain sculpture' }) {
  const [mode, setMode] = useState('pending');
  useEffect(() => {
    setMode(prefersReducedMotion() || !hasWebGL() ? 'fallback' : '3d');
  }, []);

  if (mode !== '3d') return <HeroFallback label={label} />;

  return (
    <div className="hero-canvas" role="img" aria-label={label}>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.6, 6.2], fov: 32 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => { gl.setClearColor(0x000000, 0); }}
        aria-hidden="true"
      >
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 6, 3]} intensity={2.1} castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[-5, 2, -3]} intensity={0.5} />
        <hemisphereLight args={['#ffffff', '#8c8b86', 0.35]} />
        <Mountain />
      </Canvas>
    </div>
  );
}

export { HeroFallback };
