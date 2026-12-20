import { Billboard, Line, Text } from '@react-three/drei';
import type { AgentState } from '../types';

interface OfficeEnvironmentProps {
  agents: AgentState[];
}

function Workstation({
  agent
}: {
  agent: AgentState;
}) {
  const [x, , z] = agent.deskPosition;
  const isWorking = agent.status === 'working' || agent.status === 'thinking';
  const isBlocked = agent.status === 'blocked';
  const screenColor = isBlocked ? '#f43f5e' : isWorking ? agent.color : '#334155';

  return (
    <group position={[x, 0, z]} rotation={[0, agent.seatRotation, 0]}>
      {/* Escritorio */}
      <mesh position={[0, 0.72, 0.78]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.08, 0.95]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.2} />
      </mesh>
      {/* Patas del escritorio */}
      <mesh position={[-0.92, 0.36, 0.78]} castShadow>
        <boxGeometry args={[0.08, 0.72, 0.8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0.92, 0.36, 0.78]} castShadow>
        <boxGeometry args={[0.08, 0.72, 0.8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Monitor */}
      <mesh position={[0, 1.15, 0.95]} castShadow>
        <boxGeometry args={[1.15, 0.62, 0.06]} />
        <meshStandardMaterial color="#090d16" roughness={0.3} metalness={0.6} />
      </mesh>
      {/* Pantalla iluminada */}
      <mesh position={[0, 1.15, 0.915]}>
        <planeGeometry args={[1.05, 0.52]} />
        <meshStandardMaterial
          color={screenColor}
          emissive={screenColor}
          emissiveIntensity={isWorking || isBlocked ? 0.95 : 0.25}
        />
      </mesh>
      {/* Base del monitor */}
      <mesh position={[0, 0.84, 0.95]}>
        <boxGeometry args={[0.14, 0.16, 0.1]} />
        <meshStandardMaterial color="#0f172a" metalness={0.6} />
      </mesh>

      {/* Teclado */}
      <mesh position={[0, 0.77, 0.62]}>
        <boxGeometry args={[0.55, 0.025, 0.2]} />
        <meshStandardMaterial color="#475569" roughness={0.5} />
      </mesh>

      {/* Taza de café */}
      <mesh position={[0.72, 0.82, 0.62]} castShadow>
        <cylinderGeometry args={[0.055, 0.05, 0.12, 16]} />
        <meshStandardMaterial color={agent.accentColor} roughness={0.3} />
      </mesh>

      {/* Silla ergonómica */}
      <mesh position={[0, 0.42, -0.15]} castShadow>
        <boxGeometry args={[0.56, 0.08, 0.52]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.78, -0.38]} castShadow>
        <boxGeometry args={[0.5, 0.68, 0.08]} />
        <meshStandardMaterial color={agent.color} roughness={0.6} />
      </mesh>

      {/* Letrero de estación (siempre mira hacia la cámara) */}
      <Billboard position={[0, 1.68, 0.95]}>
        <Text
          fontSize={0.18}
          color={agent.accentColor}
          anchorX="center"
          anchorY="middle"
        >
          {agent.shortRole.toUpperCase()}
        </Text>
      </Billboard>
    </group>
  );
}

function Plant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.2, 0.55, 16]} />
        <meshStandardMaterial color="#334155" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <dodecahedronGeometry args={[0.36, 1]} />
        <meshStandardMaterial color="#10b981" roughness={0.6} />
      </mesh>
      <mesh position={[0.15, 0.92, 0.1]} castShadow>
        <dodecahedronGeometry args={[0.22, 1]} />
        <meshStandardMaterial color="#059669" roughness={0.6} />
      </mesh>
    </group>
  );
}

export function OfficeEnvironment({ agents }: OfficeEnvironmentProps) {
  // Líneas de conexión cuando un agente consulta a otro
  const activeConnections = agents
    .filter((a) => a.talkingTo)
    .map((a) => {
      const peer = agents.find((p) => p.id === a.talkingTo);
      if (!peer) return null;
      return {
        key: `${a.id}-${peer.id}`,
        from: [a.position[0], 0.08, a.position[2]] as [number, number, number],
        to: [peer.position[0], 0.08, peer.position[2]] as [number, number, number],
        color: a.color
      };
    })
    .filter(Boolean) as {
    key: string;
    from: [number, number, number];
    to: [number, number, number];
    color: string;
  }[];

  return (
    <group>
      {/* Suelo principal de la oficina */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 16]} />
        <meshStandardMaterial color="#0f172a" roughness={0.8} metalness={0.1} />
      </mesh>

      {/* Cuadrícula sutil */}
      <gridHelper args={[20, 20, '#1e293b', '#172033']} position={[0, 0.005, 0]} />

      {/* Alfombra central */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.2]} receiveShadow>
        <circleGeometry args={[3.4, 48]} />
        <meshStandardMaterial color="#1e1b4b" roughness={0.9} />
      </mesh>

      {/* Mesa de juntas central / Hub de colaboración */}
      <mesh position={[0, 0.42, 0.2]} castShadow receiveShadow>
        <cylinderGeometry args={[1.15, 1.15, 0.08, 32]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.2, 0.2]} castShadow>
        <cylinderGeometry args={[0.25, 0.35, 0.4, 24]} />
        <meshStandardMaterial color="#090d16" metalness={0.5} />
      </mesh>
      {/* Aro luminoso en la mesa central */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.465, 0.2]}>
        <ringGeometry args={[0.82, 0.92, 48]} />
        <meshBasicMaterial color="#6366f1" transparent opacity={0.6} />
      </mesh>

      {/* Pared trasera con panel luminoso */}
      <mesh position={[0, 2.2, -7.8]} receiveShadow>
        <boxGeometry args={[20, 4.5, 0.25]} />
        <meshStandardMaterial color="#0b1120" roughness={0.8} />
      </mesh>

      {/* Ventanales laterales luminosos */}
      <mesh position={[-9.8, 2.2, 0]} receiveShadow>
        <boxGeometry args={[0.25, 4.5, 16]} />
        <meshStandardMaterial color="#0b1120" roughness={0.7} />
      </mesh>
      <mesh position={[-9.65, 2.3, 0]}>
        <boxGeometry args={[0.05, 2.4, 11]} />
        <meshStandardMaterial color="#1e3a8a" emissive="#1d4ed8" emissiveIntensity={0.28} transparent opacity={0.55} />
      </mesh>

      <mesh position={[9.8, 2.2, 0]} receiveShadow>
        <boxGeometry args={[0.25, 4.5, 16]} />
        <meshStandardMaterial color="#0b1120" roughness={0.7} />
      </mesh>
      <mesh position={[9.65, 2.3, 0]}>
        <boxGeometry args={[0.05, 2.4, 11]} />
        <meshStandardMaterial color="#1e3a8a" emissive="#1d4ed8" emissiveIntensity={0.28} transparent opacity={0.55} />
      </mesh>

      {/* Letrero principal de la oficina */}
      <Text position={[0, 3.35, -7.6]} fontSize={0.55} color="#e2e8f0" anchorX="center" anchorY="middle">
        SOCIAL AI STUDIO · 3D
      </Text>
      <Text position={[0, 2.75, -7.6]} fontSize={0.22} color="#818cf8" anchorX="center" anchorY="middle">
        INSTAGRAM & TIKTOK COMMAND CENTER
      </Text>

      {/* Estaciones de trabajo de cada agente */}
      {agents.map((agent) => (
        <Workstation key={agent.id} agent={agent} />
      ))}

      {/* Plantas decorativas */}
      <Plant position={[-8.6, 0, -6.5]} />
      <Plant position={[8.6, 0, -6.5]} />
      <Plant position={[-8.6, 0, 6.4]} />
      <Plant position={[8.6, 0, 6.4]} />

      {/* Líneas de consulta activa en tiempo real */}
      {activeConnections.map((conn) => (
        <Line
          key={conn.key}
          points={[conn.from, conn.to]}
          color={conn.color}
          lineWidth={2.5}
          dashed
          dashScale={3}
          dashSize={0.35}
          gapSize={0.2}
        />
      ))}
    </group>
  );
}
