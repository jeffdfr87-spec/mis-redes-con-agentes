import { useState } from 'react';
import { CheckCircle2, Clock, Edit3, Instagram, Send, Sparkles, Video } from 'lucide-react';
import type { SocialPost, SocialStatus } from '../types';

interface SocialFeedPanelProps {
  posts: SocialPost[];
  socialStatus: SocialStatus;
  onPublish: (postId: string) => Promise<{ ok: boolean; error?: string }>;
  onUpdate: (postId: string, updates: Partial<SocialPost>) => Promise<{ ok: boolean }>;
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
            Pídele una campaña o contenido al equipo en el chat y aparecerán aquí listas para
            revisar y publicar.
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

              {post.visualPrompt && (
                <div className="mt-2 rounded-lg border border-slate-800 bg-slate-950/70 p-2 text-[11px] text-amber-200/90">
                  <span className="font-semibold text-amber-400">Concepto Visual: </span>
                  {post.visualPrompt}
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
                  Alcance est.: <span className="text-slate-200">{post.metrics.estimatedReach}</span> ·
                  Eng.: <span className="text-emerald-300">{post.metrics.estimatedEngagement}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {!isPublished && editingId !== post.id && (
                    <button
                      onClick={() => startEdit(post)}
                      className="flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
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
