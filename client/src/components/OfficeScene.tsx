import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { AgentState } from '../types';
import { OfficeEnvironment } from './OfficeEnvironment';
import { AgentAvatar } from './AgentAvatar';

interface OfficeSceneProps {
  agents: AgentState[];
  selectedAgentId: string | null;
  onSelectAgent: (id: string | null) => void;
}

export function OfficeScene({ agents, selectedAgentId, onSelectAgent }: OfficeSceneProps) {
  return (
    <div className="relative h-full w-full bg-slate-950">
      <Canvas
        shadows
        camera={{ position: [0, 9.2, 13.8], fov: 46 }}
        onPointerMissed={() => onSelectAgent(null)}
      >
        <color attach="background" args={['#060b16']} />
        <fog attach="fog" args={['#060b16', 18, 34]} />

        <ambientLight intensity={0.65} />
        <directionalLight
          position={[8, 14, 10]}
          intensity={1.35}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-far={35}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
        />
        <pointLight position={[-6, 4.5, -2]} intensity={0.7} color="#ec4899" distance={14} />
        <pointLight position={[6, 4.5, -2]} intensity={0.7} color="#06b6d4" distance={14} />
        <pointLight position={[0, 4.5, 2]} intensity={0.6} color="#6366f1" distance={14} />

        <OfficeEnvironment agents={agents} />

        {agents.map((agent) => (
          <AgentAvatar
            key={agent.id}
            agent={agent}
            allAgents={agents}
            isSelected={selectedAgentId === agent.id}
            onSelect={(id) => onSelectAgent(id)}
          />
        ))}

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.07}
          minDistance={5.5}
          maxDistance={22}
          maxPolarAngle={Math.PI / 2.15}
          target={[0, 0.7, 0]}
        />
      </Canvas>
    </div>
  );
}
