/**
 * Conector híbrido para Instagram (Meta Graph API) y TikTok (Content Posting API).
 * Si las credenciales están configuradas en .env, intenta publicar en la API real.
 * De lo contrario, opera en modo simulación con métricas realistas y cola editable.
 */

const postsStore = [];

export function getSocialStatus() {
  const igReady = Boolean(
    (process.env.INSTAGRAM_ACCESS_TOKEN || '').trim() &&
      (process.env.INSTAGRAM_IG_USER_ID || '').trim()
  );
  const ttReady = Boolean((process.env.TIKTOK_ACCESS_TOKEN || '').trim());

  return {
    instagram: {
      configured: igReady,
      mode: igReady ? 'real' : 'simulation'
    },
    tiktok: {
      configured: ttReady,
      mode: ttReady ? 'real' : 'simulation'
    }
  };
}

export function listSocialPosts() {
  return [...postsStore].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function createSocialPost(postData) {
  const post = {
    id: `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    platform: postData.platform, // 'instagram' | 'tiktok'
    format: postData.format || (postData.platform === 'instagram' ? 'Carrusel / Reel' : 'Video Corto'),
    title: postData.title || 'Nueva publicación',
    caption: postData.caption || '',
    script: postData.script || '',
    visualPrompt: postData.visualPrompt || '',
    hashtags: Array.isArray(postData.hashtags) ? postData.hashtags : [],
    scheduledTime: postData.scheduledTime || 'Hoy 19:00',
    authorAgentId: postData.authorAgentId || 'strategist',
    mediaUrl: postData.mediaUrl || '',
    status: 'draft', // 'draft' | 'published_simulated' | 'published_real' | 'error'
    mode: 'simulation',
    metrics: {
      estimatedReach: Math.floor(1800 + Math.random() * 6500),
      estimatedEngagement: `${(3.8 + Math.random() * 4.5).toFixed(1)}%`
    },
    apiResponse: null,
    createdAt: new Date().toISOString()
  };

  postsStore.unshift(post);
  return post;
}

export function updateSocialPost(id, updates) {
  const idx = postsStore.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  postsStore[idx] = {
    ...postsStore[idx],
    ...updates,
    id: postsStore[idx].id
  };
  return postsStore[idx];
}

export async function publishSocialPost(id) {
  const post = postsStore.find((p) => p.id === id);
  if (!post) return { ok: false, error: 'Publicación no encontrada' };

  const status = getSocialStatus();

  if (post.platform === 'instagram' && status.instagram.configured) {
    try {
      const igUserId = process.env.INSTAGRAM_IG_USER_ID.trim();
      const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN.trim();
      const fullCaption = `${post.caption}\n\n${post.hashtags.join(' ')}`.trim();

      // Meta Graph API requiere una image_url o video_url pública para crear el contenedor.
      // Si el usuario aún no adjuntó una URL pública, devolvemos un aviso claro y guardamos en simulación.
      if (!post.mediaUrl) {
        post.status = 'published_simulated';
        post.mode = 'simulation';
        post.apiResponse = {
          note: 'Token de Instagram detectado, pero Meta Graph API requiere mediaUrl pública. Publicado en modo simulación.'
        };
        return { ok: true, post };
      }

      const createRes = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}/media`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image_url: post.mediaUrl,
            caption: fullCaption,
            access_token: accessToken
          })
        }
      );
      const createData = await createRes.json();
      if (!createRes.ok || !createData.id) {
        throw new Error(createData?.error?.message || 'Error creando contenedor en Instagram');
      }

      const pubRes = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}/media_publish`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            creation_id: createData.id,
            access_token: accessToken
          })
        }
      );
      const pubData = await pubRes.json();
      if (!pubRes.ok) {
        throw new Error(pubData?.error?.message || 'Error publicando en Instagram');
      }

      post.status = 'published_real';
      post.mode = 'real';
      post.apiResponse = pubData;
      return { ok: true, post };
    } catch (err) {
      post.status = 'error';
      post.apiResponse = { error: err.message };
      return { ok: false, error: err.message, post };
    }
  }

  if (post.platform === 'tiktok' && status.tiktok.configured) {
    try {
      const token = process.env.TIKTOK_ACCESS_TOKEN.trim();
      if (!post.mediaUrl) {
        post.status = 'published_simulated';
        post.mode = 'simulation';
        post.apiResponse = {
          note: 'Token de TikTok detectado, pero se requiere video_url pública para TikTok Content Posting API. Publicado en modo simulación.'
        };
        return { ok: true, post };
      }

      const res = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json; charset=UTF-8'
        },
        body: JSON.stringify({
          post_info: {
            title: `${post.title} ${post.hashtags.join(' ')}`.slice(0, 150),
            privacy_level: 'SELF_ONLY'
          },
          source_info: {
            source: 'PULL_FROM_URL',
            video_url: post.mediaUrl
          }
        })
      });
      const data = await res.json();
      if (!res.ok || data?.error?.code !== 'ok') {
        throw new Error(data?.error?.message || 'Error iniciando publicación en TikTok');
      }

      post.status = 'published_real';
      post.mode = 'real';
      post.apiResponse = data;
      return { ok: true, post };
    } catch (err) {
      post.status = 'error';
      post.apiResponse = { error: err.message };
      return { ok: false, error: err.message, post };
    }
  }

  // Modo Simulación por defecto
  post.status = 'published_simulated';
  post.mode = 'simulation';
  post.publishedAt = new Date().toISOString();
  return { ok: true, post };
}
