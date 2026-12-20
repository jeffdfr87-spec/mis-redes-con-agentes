import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { AgentState } from '../types';

interface AgentAvatarProps {
  agent: AgentState;
  allAgents: AgentState[];
  isSelected: boolean;
  onSelect: (agentId: string) => void;
}

const BUBBLE_STYLES: Record<string, string> = {
  blocked: 'bg-rose-950/95 border-rose-400/80 text-rose-100 shadow-rose-500/20',
  question: 'bg-sky-950/95 border-sky-400/80 text-sky-100 shadow-sky-500/20',
  answer: 'bg-emerald-950/95 border-emerald-400/80 text-emerald-100 shadow-emerald-500/20',
  success: 'bg-teal-950/95 border-teal-400/80 text-teal-100 shadow-teal-500/20',
  info: 'bg-slate-900/95 border-slate-500/70 text-slate-100 shadow-slate-900/40'
};

const STATUS_BADGE: Record<string, { label: string; dot: string }> = {
  idle: { label: 'Disponible', dot: 'bg-slate-400' },
  thinking: { label: 'Pensando', dot: 'bg-indigo-400 animate-pulse' },
  working: { label: 'Trabajando', dot: 'bg-amber-400 animate-pulse' },
  walking: { label: 'En movimiento', dot: 'bg-sky-400 animate-pulse' },
  blocked: { label: 'Bloqueado', dot: 'bg-rose-500 animate-ping' },
  consulting: { label: 'Consultando', dot: 'bg-emerald-400 animate-pulse' },
  done: { label: 'Completado', dot: 'bg-teal-400' }
};

export function AgentAvatar({ agent, allAgents, isSelected, onSelect }: AgentAvatarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const statusRingRef = useRef<THREE.Mesh>(null);

  const currentPos = useRef(new THREE.Vector3(...agent.position));

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const target = new THREE.Vector3(...agent.targetPosition);

    // Movimiento suave hacia targetPosition
    const dist = currentPos.current.distanceTo(target);
    if (dist > 0.03) {
      const step = Math.min(1, delta * 3.4);
      currentPos.current.lerp(target, step);
    } else {
      currentPos.current.copy(target);
    }

    if (groupRef.current) {
      groupRef.current.position.x = currentPos.current.x;
      groupRef.current.position.z = currentPos.current.z;

      // Orientación: si camina, mira al destino; si consulta, mira al compañero; si no, rotación de escritorio
      let desiredRot = agent.rotation;
      if (dist > 0.08) {
        desiredRot = Math.atan2(
          target.x - currentPos.current.x,
          target.z - currentPos.current.z
        );
      } else if (agent.talkingTo) {
        const peer = allAgents.find((a) => a.id === agent.talkingTo);
        if (peer) {
          desiredRot = Math.atan2(
            peer.position[0] - currentPos.current.x,
            peer.position[2] - currentPos.current.z
          );
        }
      }

      // Interpolación angular más corta
      let diff = desiredRot - groupRef.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      groupRef.current.rotation.y += diff * Math.min(1, delta * 8);
    }

    // Animaciones de extremidades según estado
    const isMoving = dist > 0.08 || agent.status === 'walking';
    if (bodyRef.current) {
      if (isMoving) {
        bodyRef.current.position.y = Math.abs(Math.sin(t * 10)) * 0.06;
      } else if (agent.status === 'done') {
        bodyRef.current.position.y = Math.abs(Math.sin(t * 5)) * 0.08;
      } else {
        bodyRef.current.position.y = Math.sin(t * 2.2) * 0.015;
      }
    }

    if (leftLegRef.current && rightLegRef.current) {
      if (isMoving) {
        leftLegRef.current.rotation.x = Math.sin(t * 10) * 0.55;
        rightLegRef.current.rotation.x = -Math.sin(t * 10) * 0.55;
      } else {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, delta * 8);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, delta * 8);
      }
    }

    if (leftArmRef.current && rightArmRef.current) {
      if (isMoving) {
        leftArmRef.current.rotation.x = -Math.sin(t * 10) * 0.5;
        rightArmRef.current.rotation.x = Math.sin(t * 10) * 0.5;
      } else if (agent.status === 'working' || agent.status === 'thinking') {
        // Tecleando rápido en su estación
        leftArmRef.current.rotation.x = -0.8 + Math.sin(t * 14) * 0.14;
        rightArmRef.current.rotation.x = -0.8 + Math.cos(t * 14) * 0.14;
      } else if (agent.status === 'consulting') {
        // Gesticulando al conversar
        leftArmRef.current.rotation.x = -0.45 + Math.sin(t * 5) * 0.25;
        rightArmRef.current.rotation.x = -0.6 + Math.cos(t * 5) * 0.3;
      } else if (agent.status === 'blocked') {
        leftArmRef.current.rotation.x = -0.3;
        rightArmRef.current.rotation.x = -2.1 + Math.sin(t * 6) * 0.15;
      } else {
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, delta * 6);
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, delta * 6);
      }
    }

    if (statusRingRef.current) {
      statusRingRef.current.rotation.z = t * 1.4;
      const scale = isSelected ? 1.18 + Math.sin(t * 4) * 0.06 : 1;
      statusRingRef.current.scale.set(scale, scale, 1);
    }
  });

  const badge = STATUS_BADGE[agent.status] || STATUS_BADGE.idle;
  const bubbleClass = BUBBLE_STYLES[agent.bubbleType] || BUBBLE_STYLES.info;

  return (
    <group
      ref={groupRef}
      position={agent.position}
      rotation={[0, agent.rotation, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(agent.id);
      }}
    >
      {/* Aro en el suelo */}
      <mesh ref={statusRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.42, 0.52, 32]} />
        <meshBasicMaterial
          color={agent.status === 'blocked' ? '#f43f5e' : isSelected ? '#ffffff' : agent.color}
          transparent
          opacity={isSelected ? 0.95 : 0.6}
        />
      </mesh>

      <group ref={bodyRef}>
        {/* Piernas */}
        <mesh ref={leftLegRef} position={[-0.12, 0.36, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.36, 6, 12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.12, 0.36, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.36, 6, 12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>

        {/* Torso */}
        <mesh position={[0, 0.92, 0]} castShadow>
          <capsuleGeometry args={[0.22, 0.42, 8, 16]} />
          <meshStandardMaterial color={agent.color} roughness={0.45} metalness={0.1} />
        </mesh>

        {/* Pecho / distintivo */}
        <mesh position={[0, 0.98, 0.19]}>
          <boxGeometry args={[0.18, 0.12, 0.05]} />
          <meshStandardMaterial color={agent.accentColor} emissive={agent.color} emissiveIntensity={0.35} />
        </mesh>

        {/* Brazos */}
        <mesh ref={leftArmRef} position={[-0.31, 0.98, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.34, 6, 12]} />
          <meshStandardMaterial color={agent.color} roughness={0.5} />
        </mesh>
        <mesh ref={rightArmRef} position={[0.31, 0.98, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.34, 6, 12]} />
          <meshStandardMaterial color={agent.color} roughness={0.5} />
        </mesh>

        {/* Cabeza */}
        <mesh position={[0, 1.48, 0]} castShadow>
          <sphereGeometry args={[0.22, 24, 24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>

        {/* Visor / Ojos estilizados */}
        <mesh position={[0, 1.5, 0.17]}>
          <boxGeometry args={[0.26, 0.09, 0.08]} />
          <meshStandardMaterial
            color="#0f172a"
            emissive={agent.status === 'blocked' ? '#f43f5e' : agent.color}
            emissiveIntensity={0.55}
            roughness={0.2}
          />
        </mesh>

        {/* Antena / Indicador superior */}
        <mesh position={[0, 1.76, 0]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial
            color={agent.status === 'blocked' ? '#f43f5e' : agent.accentColor}
            emissive={agent.status === 'blocked' ? '#f43f5e' : agent.color}
            emissiveIntensity={0.9}
          />
        </mesh>
      </group>

      {/* Etiqueta y Burbuja de Diálogo HTML 3D */}
      <Html position={[0, 2.15, 0]} center distanceFactor={11} zIndexRange={[20, 0]}>
        <div className="pointer-events-none flex flex-col items-center gap-1.5 select-none">
          {agent.bubble && (
            <div
              className={`max-w-[230px] rounded-xl border px-3 py-2 text-[11px] leading-snug shadow-xl backdrop-blur-md transition-all ${bubbleClass}`}
            >
              {agent.bubble}
            </div>
          )}

          <div
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium shadow-md backdrop-blur-md ${
              isSelected
                ? 'border-white/80 bg-slate-900/95 text-white'
                : 'border-slate-700/80 bg-slate-950/85 text-slate-200'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${badge.dot}`} />
            <span className="font-semibold">{agent.name}</span>
            <span className="text-slate-400">· {agent.shortRole}</span>
          </div>
        </div>
      </Html>
    </group>
  );
}
