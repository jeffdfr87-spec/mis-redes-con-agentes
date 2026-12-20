import { useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Heart,
  Image as ImageIcon,
  Instagram,
  MessageCircle,
  Music2,
  Send,
  Share2,
  Sparkles,
  Video
} from 'lucide-react';
import type { SocialPost, SocialStatus } from '../types';

interface SocialFeedPanelProps {
  posts: SocialPost[];
  socialStatus: SocialStatus;
  onPublish: (postId: string) => Promise<{ ok: boolean; error?: string }>;
  onUpdate: (postId: string, updates: Partial<SocialPost>) => Promise<{ ok: boolean }>;
}

function PostMediaPreview({ post }: { post: SocialPost }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const isIg = post.platform === 'instagram';

  if (isIg) {
    return (
      <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-800 bg-black">
        {/* Cabecera estilo Instagram */}
        <div className="flex items-center justify-between px-3 py-2">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 p-[1.5px]">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-950 text-[10px] font-bold text-white">
                AI
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-white">tu_cuenta_ig</p>
              <p className="text-[9px] text-slate-400">{post.format}</p>
            </div>
          </div>
          <span className="text-[10px] text-slate-500">•••</span>
        </div>

        {/* Imagen 1:1 */}
        <div className="relative aspect-square w-full bg-slate-900">
          {post.mediaUrl && !failed ? (
            <>
              {!loaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-slate-400">
                  <ImageIcon className="h-6 w-6 animate-pulse text-pink-400" />
                  <span className="text-[11px]">Generando imagen con IA...</span>
                </div>
              )}
              <img
                src={post.mediaUrl}
                alt={post.title}
                onLoad={() => setLoaded(true)}
                onError={() => setFailed(true)}
                className={`h-full w-full object-cover transition-opacity duration-300 ${
                  loaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-pink-950/70 via-slate-900 to-indigo-950/70 p-4 text-center">
              <Instagram className="mb-2 h-8 w-8 text-pink-400" />
              <p className="text-xs font-medium text-slate-200">{post.title}</p>
              {post.visualPrompt && (
                <p className="mt-1 line-clamp-3 text-[10px] text-slate-400">{post.visualPrompt}</p>
              )}
            </div>
          )}
        </div>

        {/* Barra de acciones estilo Instagram */}
        <div className="flex items-center justify-between px-3 py-2 text-slate-200">
          <div className="flex items-center gap-3">
            <Heart className="h-4 w-4 hover:text-rose-500" />
            <MessageCircle className="h-4 w-4" />
            <Send className="h-4 w-4" />
          </div>
          <Bookmark className="h-4 w-4" />
        </div>
      </div>
    );
  }

  // Vista previa vertical estilo TikTok
  return (
    <div className="mx-auto mt-2.5 w-full max-w-[260px] overflow-hidden rounded-2xl border border-slate-800 bg-black shadow-lg">
      <div className="relative aspect-[9/14] w-full bg-slate-900">
        {post.mediaUrl && !failed ? (
          <>
            {!loaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-slate-400">
                <Video className="h-6 w-6 animate-pulse text-cyan-400" />
                <span className="text-[11px]">Generando portada TikTok...</span>
              </div>
            )}
            <img
              src={post.mediaUrl}
              alt={post.title}
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
              className={`h-full w-full object-cover transition-opacity duration-300 ${
                loaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-cyan-950/70 via-slate-900 to-black p-4 text-center">
            <Video className="mb-2 h-8 w-8 text-cyan-400" />
            <p className="text-xs font-medium text-white">{post.title}</p>
          </div>
        )}

        {/* Gradiente inferior */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />

        {/* Iconos laterales TikTok */}
        <div className="absolute right-2.5 bottom-14 flex flex-col items-center gap-3 text-white">
          <div className="flex flex-col items-center">
            <Heart className="h-5 w-5 fill-white/15" />
            <span className="text-[9px]">1.2K</span>
          </div>
          <div className="flex flex-col items-center">
            <MessageCircle className="h-5 w-5" />
            <span className="text-[9px]">84</span>
          </div>
          <div className="flex flex-col items-center">
            <Bookmark className="h-5 w-5" />
            <span className="text-[9px]">310</span>
          </div>
          <div className="flex flex-col items-center">
            <Share2 className="h-5 w-5" />
            <span className="text-[9px]">Compartir</span>
          </div>
        </div>

        {/* Texto superpuesto inferior */}
        <div className="absolute right-11 bottom-3 left-3 text-white">
          <p className="text-[11px] font-bold">@tu_cuenta_tiktok</p>
          <p className="mt-0.5 line-clamp-2 text-[10px] text-slate-200">{post.caption}</p>
          <p className="mt-1 flex items-center gap-1 text-[9px] text-cyan-300">
            <Music2 className="h-3 w-3" /> Sonido original · Tendencia IA
          </p>
        </div>
      </div>
    </div>
  );
}

export function SocialFeedPanel({
  posts,
  socialStatus,
  onPublish,
  onUpdate
}: SocialFeedPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCaption, setDraftCaption] = useState('');
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const startEdit = (post: SocialPost) => {
    setEditingId(post.id);
    setDraftCaption(post.caption);
  };

  const saveEdit = async (postId: string) => {
    await onUpdate(postId, { caption: draftCaption });
    setEditingId(null);
  };

  const handlePublish = async (postId: string) => {
    setPublishingId(postId);
    setFeedback(null);
    const res = await onPublish(postId);
    setPublishingId(null);
    if (!res?.ok && res?.error) {
      setFeedback(res.error);
    }
  };

  const handleCopy = async (post: SocialPost) => {
    const fullText = `${post.caption}\n\n${post.hashtags.join(' ')}`.trim();
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(post.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignorar si el navegador bloquea portapapeles
    }
  };

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto pr-1">
      {/* Estado de conectores */}
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-xs">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-2.5 py-2">
          <span className="flex items-center gap-1.5 font-medium text-pink-300">
            <Instagram className="h-3.5 w-3.5" /> Instagram
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              socialStatus.instagram.configured
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {socialStatus.instagram.configured ? 'API Real' : 'Simulado'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-2.5 py-2">
          <span className="flex items-center gap-1.5 font-medium text-cyan-300">
            <Video className="h-3.5 w-3.5" /> TikTok
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              socialStatus.tiktok.configured
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {socialStatus.tiktok.configured ? 'API Real' : 'Simulado'}
          </span>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
          {feedback}
        </div>
      )}

      {posts.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-6 text-center text-slate-400">
          <Sparkles className="mb-2 h-7 w-7 text-indigo-400/70" />
          <p className="text-sm font-medium text-slate-300">Aún no hay publicaciones</p>
          <p className="mt-1 text-xs text-slate-500">
            Pídele una campaña o contenido al equipo en el chat y aparecerán aquí con su vista
            previa visual.
          </p>
        </div>
      ) : (
        posts.map((post) => {
          const isIg = post.platform === 'instagram';
          const isPublished =
            post.status === 'published_simulated' || post.status === 'published_real';

          return (
            <div
              key={post.id}
              className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 shadow-sm transition hover:border-slate-700"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                      isIg ? 'bg-pink-500/20 text-pink-300' : 'bg-cyan-500/20 text-cyan-300'
                    }`}
                  >
                    {isIg ? <Instagram className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                  </span>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-100">{post.title}</h4>
                    <p className="text-[11px] text-slate-400">
                      {post.format} · <Clock className="inline h-3 w-3" /> {post.scheduledTime}
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    post.status === 'published_real'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : post.status === 'published_simulated'
                      ? 'bg-indigo-500/20 text-indigo-300'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {post.status === 'published_real'
                    ? 'Publicado (Real)'
                    : post.status === 'published_simulated'
                    ? 'Publicado (Simulado)'
                    : 'Borrador'}
                </span>
              </div>

              {/* Vista previa visual estilo Instagram / TikTok */}
              <PostMediaPreview post={post} />

              {editingId === post.id ? (
                <div className="mt-3 space-y-2">
                  <textarea
                    value={draftCaption}
                    onChange={(e) => setDraftCaption(e.target.value)}
                    rows={4}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingId(null)}
                      className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:bg-slate-800"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={() => saveEdit(post.id)}
                      className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-500"
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-2.5 whitespace-pre-line text-xs leading-relaxed text-slate-200">
                  {post.caption}
                </p>
              )}

              {post.script && (
                <div className="mt-2.5 rounded-lg border border-slate-800 bg-slate-950/70 p-2 text-[11px] text-cyan-200/90">
                  <span className="font-semibold text-cyan-400">Guion: </span>
                  {post.script}
                </div>
              )}

              {post.hashtags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {post.hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5">
                <div className="text-[11px] text-slate-400">
                  Alcance: <span className="text-slate-200">{post.metrics.estimatedReach}</span> ·
                  Eng.: <span className="text-emerald-300">{post.metrics.estimatedEngagement}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleCopy(post)}
                    className="flex items-center gap-1 rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                    title="Copiar texto y hashtags"
                  >
                    {copiedId === post.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copiar
                      </>
                    )}
                  </button>

                  {!isPublished && editingId !== post.id && (
                    <button
                      onClick={() => startEdit(post)}
                      className="flex items-center gap-1 rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                    >
                      <Edit3 className="h-3 w-3" /> Editar
                    </button>
                  )}

                  {isPublished ? (
                    <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Listo
                    </span>
                  ) : (
                    <button
                      disabled={publishingId === post.id}
                      onClick={() => handlePublish(post.id)}
                      className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                    >
                      <Send className="h-3 w-3" />
                      {publishingId === post.id ? 'Publicando...' : 'Publicar'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
