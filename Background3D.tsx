import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

type Shape = 'ico' | 'oct' | 'torus' | 'box' | 'tet';
interface Item { pos: [number, number, number]; shape: Shape; scale: number; speed: number; color: string; phase: number; wire: boolean }

const COLORS = ['#3b82f6', '#8b5cf6', '#60a5fa', '#a78bfa', '#6366f1'];
const SHAPES: Shape[] = ['ico', 'oct', 'torus', 'box', 'tet'];

/** Deterministic pseudo-random so the layout is stable between renders. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function makeItems(count: number): Item[] {
  const r = rng(42);
  return Array.from({ length: count }, (_, i) => ({
    pos: [(r() - 0.5) * 16, (r() - 0.5) * 9, -2 - r() * 7] as [number, number, number],
    shape: SHAPES[i % SHAPES.length],
    scale: 0.4 + r() * 0.7,
    speed: 0.25 + r() * 0.45,
    color: COLORS[i % COLORS.length],
    phase: r() * 10,
    wire: i % 2 === 0,
  }));
}

function Geometry({ shape }: { shape: Shape }) {
  switch (shape) {
    case 'ico': return <icosahedronGeometry args={[1, 0]} />;
    case 'oct': return <octahedronGeometry args={[1, 0]} />;
    case 'torus': return <torusGeometry args={[0.8, 0.28, 12, 32]} />;
    case 'box': return <boxGeometry args={[1.2, 1.2, 1.2]} />;
    default: return <tetrahedronGeometry args={[1.1, 0]} />;
  }
}

function Floating({ item }: { item: Item }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const m = ref.current;
    if (!m) return;
    const t = state.clock.elapsedTime * item.speed + item.phase;
    m.rotation.x = t * 0.5;
    m.rotation.y = t * 0.7;
    m.position.y = item.pos[1] + Math.sin(t) * 0.4;
  });
  return (
    <mesh ref={ref} position={item.pos} scale={item.scale}>
      <Geometry shape={item.shape} />
      <meshStandardMaterial
        color={item.color} emissive={item.color} emissiveIntensity={item.wire ? 0.9 : 0.3}
        metalness={0.6} roughness={0.3} wireframe={item.wire} transparent opacity={item.wire ? 0.85 : 0.55}
      />
    </mesh>
  );
}

function Stars({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const r = rng(7);
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      a[i * 3] = (r() - 0.5) * 30;
      a[i * 3 + 1] = (r() - 0.5) * 18;
      a[i * 3 + 2] = -r() * 14;
    }
    return a;
  }, [count]);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.z += dt * 0.01; });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.035} color="#93c5fd" transparent opacity={0.7} sizeAttenuation depthWrite={false} />
    </points>
  );
}

/** Subtle camera parallax following the pointer. */
function Rig() {
  useFrame((state) => {
    const { pointer, camera } = state;
    camera.position.x += (pointer.x * 0.9 - camera.position.x) * 0.03;
    camera.position.y += (pointer.y * 0.5 - camera.position.y) * 0.03;
    camera.lookAt(0, 0, -3);
  });
  return null;
}

export default function Background3D({ reducedMotion }: { reducedMotion: boolean }) {
  const compact = typeof window !== 'undefined' && window.innerWidth < 768;
  const items = useMemo(() => makeItems(compact ? 7 : 13), [compact]);
  const eventSource = typeof document !== 'undefined' ? (document.getElementById('root') ?? undefined) : undefined;

  return (
    <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden>
      <Canvas
        dpr={[1, 1.5]}
        frameloop={reducedMotion ? 'demand' : 'always'}
        camera={{ position: [0, 0, 6], fov: 60 }}
        gl={{ antialias: !compact, alpha: true, powerPreference: 'high-performance' }}
        eventSource={eventSource}
        eventPrefix="client"
      >
        <ambientLight intensity={0.5} />
        <pointLight position={[6, 4, 3]} intensity={60} color="#3b82f6" />
        <pointLight position={[-6, -3, 2]} intensity={60} color="#8b5cf6" />
        <Stars count={compact ? 120 : 320} />
        {items.map((it, i) => <Floating key={i} item={it} />)}
        {!reducedMotion && !compact && <Rig />}
      </Canvas>
    </div>
  );
}
