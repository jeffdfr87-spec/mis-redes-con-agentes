import { useState } from 'react';
import {
  Activity,
  Bot,
  Cpu,
  MessageSquare,
  Send,
  Share2,
  Sparkles,
  Users,
  Wifi,
  WifiOff
} from 'lucide-react';
import { OfficeScene } from './components/OfficeScene';
import { SocialFeedPanel } from './components/SocialFeedPanel';
import { useOfficeSocket } from './hooks/useOfficeSocket';

const QUICK_PROMPTS = [
  'Crea una campaña de lanzamiento para mi marca de café artesanal en Instagram y TikTok',
  'Necesito un Reel y un TikTok viral explicando 3 beneficios de usar IA en negocios',
  'Mi alcance bajó en Instagram esta semana, analiza qué publicar hoy y arma los posts'
];

const LOG_BADGE: Record<string, string> = {
  start: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300',
  plan: 'border-purple-500/40 bg-purple-500/10 text-purple-300',
  blocked: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
  consultation: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  resolution: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  deliverable: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  completed: 'border-teal-500/50 bg-teal-500/15 text-teal-300'
};

export function App() {
  const {
    connected,
    isBusy,
    geminiConfigured,
    openaiConfigured,
    externalProvider,
    agents,
    logs,
    posts,
    tasks,
    socialStatus,
    sendRequest,
    publishPost,
    updatePost
  } = useOfficeSocket();

  const [prompt, setPrompt] = useState('');
  const [activeTab, setActiveTab] = useState<'activity' | 'social' | 'team'>('activity');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedAgent = agents.find((a) => a.id === selectedAgentId) || null;
  const latestTask = tasks[0] || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = prompt.trim();
    if (!clean || isBusy) return;
    setErrorMsg(null);
    const res = await sendRequest(clean);
    if (!res?.ok) {
      setErrorMsg(res?.error || 'No se pudo enviar la solicitud');
    } else {
      setPrompt('');
      setActiveTab('activity');
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-950 text-slate-100">
      {/* Barra superior */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-800/90 bg-slate-950/90 px-4 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/30">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">
              Oficina Virtual 3D · Agentes IA Redes Sociales
            </h1>
            <p className="text-[11px] text-slate-400">
              Colaboración autónoma en tiempo real para Instagram & TikTok
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <span
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
              geminiConfigured
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            }`}
            title="Configura GEMINI_API_KEY en Render para activar respuestas reales con Gemini"
          >
            <Cpu className="h-3.5 w-3.5" />
            {geminiConfigured ? 'Gemini API Activa' : 'Modo Simulación IA'}
          </span>

          <span
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 sm:flex ${
              openaiConfigured
                ? 'border-teal-500/30 bg-teal-500/10 text-teal-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
            title="Agrega OPENCODE_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY u OPENAI_API_KEY en Render"
          >
            <Bot className="h-3.5 w-3.5" />
            {externalProvider ? `${externalProvider} Activo` : '2ª IA (Respaldo)'}
          </span>

          <span
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
              connected
                ? 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {connected ? 'En vivo' : 'Reconectando'}
          </span>
        </div>
      </header>

      {/* Contenido principal: Escena 3D a la izquierda + Panel de control a la derecha */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Escena 3D */}
        <div className="relative min-h-[340px] flex-1">
          <OfficeScene
            agents={agents}
            selectedAgentId={selectedAgentId}
            onSelectAgent={setSelectedAgentId}
          />

          {/* Leyenda flotante */}
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
            {agents.map((ag) => (
              <div
                key={ag.id}
                className="flex items-center gap-1.5 rounded-full border border-slate-800/90 bg-slate-950/80 px-2.5 py-1 text-[11px] backdrop-blur-md"
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: ag.color }} />
                <span className="font-medium text-slate-200">{ag.name}</span>
                <span className="text-slate-400">({ag.shortRole})</span>
              </div>
            ))}
          </div>

          {/* Ficha de agente seleccionado */}
          {selectedAgent && (
            <div className="absolute bottom-3 left-3 max-w-xs rounded-xl border border-slate-700/80 bg-slate-950/90 p-3 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: selectedAgent.color }}
                  />
                  <div>
                    <p className="text-xs font-bold text-white">{selectedAgent.name}</p>
                    <p className="text-[11px] text-slate-400">{selectedAgent.role}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedAgentId(null)}
                  className="text-[11px] text-slate-400 hover:text-white"
                >
                  Cerrar
                </button>
              </div>
              <p className="mt-2 text-[11px] text-indigo-300">
                Estado: <span className="text-slate-200">{selectedAgent.currentTask}</span>
              </p>
              <ul className="mt-2 space-y-1 text-[11px] text-slate-400">
                {selectedAgent.expertise.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Tip de cámara */}
          <div className="pointer-events-none absolute right-3 bottom-3 rounded-lg border border-slate-800/80 bg-slate-950/75 px-2.5 py-1 text-[11px] text-slate-400 backdrop-blur">
            Arrastra para rotar · Rueda para zoom · Clic en un agente para inspeccionar
          </div>
        </div>

        {/* Panel lateral derecho */}
        <aside className="flex h-[48vh] w-full shrink-0 flex-col border-t border-slate-800 bg-slate-950/95 lg:h-full lg:w-[430px] lg:border-t-0 lg:border-l">
          {/* Caja de solicitud al equipo */}
          <div className="border-b border-slate-800 p-3.5">
            <form onSubmit={handleSubmit} className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <MessageSquare className="h-3.5 w-3.5 text-indigo-400" />
                ¿Qué necesitas que haga tu equipo hoy?
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  disabled={isBusy}
                  placeholder="Ej: Crea una campaña en Instagram y TikTok para..."
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isBusy || !prompt.trim()}
                  className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isBusy ? 'Trabajando...' : 'Enviar'}
                </button>
              </div>
            </form>

            {errorMsg && <p className="mt-2 text-xs text-rose-400">{errorMsg}</p>}

            {/* Sugerencias rápidas */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isBusy}
                  onClick={() => setPrompt(q)}
                  className="rounded-lg border border-slate-800 bg-slate-900/90 px-2 py-1 text-left text-[10px] text-slate-300 transition hover:border-indigo-500/40 hover:text-white disabled:opacity-50"
                >
                  <Sparkles className="mr-1 inline h-2.5 w-2.5 text-indigo-400" />
                  {q.length > 46 ? `${q.slice(0, 44)}...` : q}
                </button>
              ))}
            </div>
          </div>

          {/* Pestañas */}
          <div className="grid grid-cols-3 border-b border-slate-800 text-xs font-medium">
            <button
              onClick={() => setActiveTab('activity')}
              className={`flex items-center justify-center gap-1.5 py-2.5 transition ${
                activeTab === 'activity'
                  ? 'border-b-2 border-indigo-500 bg-slate-900/60 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Colaboración
            </button>
            <button
              onClick={() => setActiveTab('social')}
              className={`flex items-center justify-center gap-1.5 py-2.5 transition ${
                activeTab === 'social'
                  ? 'border-b-2 border-indigo-500 bg-slate-900/60 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Share2 className="h-3.5 w-3.5" />
              Redes ({posts.length})
            </button>
            <button
              onClick={() => setActiveTab('team')}
              className={`flex items-center justify-center gap-1.5 py-2.5 transition ${
                activeTab === 'team'
                  ? 'border-b-2 border-indigo-500 bg-slate-900/60 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Equipo ({agents.length || 6})
            </button>
          </div>

          {/* Contenido de la pestaña */}
          <div className="min-h-0 flex-1 p-3.5">
            {activeTab === 'activity' && (
              <div className="flex h-full flex-col gap-2.5 overflow-y-auto pr-1">
                {latestTask && (
                  <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/25 p-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-indigo-300">Última Solicitud</span>
                      <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] text-indigo-200">
                        {latestTask.status === 'running'
                          ? 'En progreso'
                          : latestTask.status === 'completed'
                          ? 'Completada'
                          : 'Error'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-200">{latestTask.request}</p>
                    {latestTask.report && (
                      <p className="mt-2 border-t border-indigo-500/20 pt-2 text-[11px] text-emerald-300">
                        {latestTask.report}
                      </p>
                    )}
                  </div>
                )}

                {logs.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center text-center text-slate-500">
                    <Activity className="mb-2 h-6 w-6 text-slate-600" />
                    <p className="text-xs">
                      Aquí verás en vivo cuando un agente se bloquee, camine hacia otro escritorio y
                      se consulten entre sí.
                    </p>
                  </div>
                ) : (
                  logs.map((log) => (
                    <div
                      key={log.id}
                      className={`rounded-xl border p-2.5 text-xs ${
                        LOG_BADGE[log.kind] || 'border-slate-800 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{log.title}</span>
                        <span className="text-[10px] opacity-70">
                          {new Date(log.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit'
                          })}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed opacity-90">{log.message}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'social' && (
              <SocialFeedPanel
                posts={posts}
                socialStatus={socialStatus}
                onPublish={publishPost}
                onUpdate={updatePost}
              />
            )}

            {activeTab === 'team' && (
              <div className="flex h-full flex-col gap-2.5 overflow-y-auto pr-1">
                {agents.map((ag) => (
                  <button
                    key={ag.id}
                    onClick={() => setSelectedAgentId(ag.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      selectedAgentId === ag.id
                        ? 'border-indigo-500 bg-slate-900'
                        : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: ag.color }}
                        />
                        <span className="text-xs font-bold text-white">{ag.name}</span>
                        <span className="text-[11px] text-slate-400">· {ag.role}</span>
                      </div>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                        {ag.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-300">{ag.currentTask}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;
