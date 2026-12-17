import { BUILD_SUPABASE_ANON_KEY, BUILD_SUPABASE_URL } from './worker-env.generated';

interface Env {
  ASSETS: { fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response> };
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const response = await env.ASSETS.fetch(request);

    const contentType = response.headers.get('content-type') || '';
    const guestSlug = url.searchParams.get('to') || url.searchParams.get('guest');
    const supabaseUrl = env.VITE_SUPABASE_URL || BUILD_SUPABASE_URL;
    const supabaseKey = env.VITE_SUPABASE_ANON_KEY || BUILD_SUPABASE_ANON_KEY;

    if (!contentType.includes('text/html') || !guestSlug || !supabaseUrl || !supabaseKey) {
      return response;
    }

    try {
      const apiUrl = `${supabaseUrl}/rest/v1/guests?slug=eq.${encodeURIComponent(
        guestSlug
      )}&select=name,custom_message&limit=1`;

      const res = await fetch(apiUrl, {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      });

      if (!res.ok) return response;
      const rows = (await res.json()) as Array<{ name: string; custom_message?: string }>;
      const guest = rows?.[0];
      if (!guest?.name) return response;

      const ogTitle = escapeHtml(`Mời ${guest.name} đến chung vui`);
      const ogDesc = escapeHtml(
        guest.custom_message?.trim() ||
          `Trân trọng kính mời ${guest.name} đến chung vui ngày hạnh phúc cùng Đức Hùng & Cô Dâu.`
      );

      let html = await response.text();
      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${ogTitle}</title>`)
        .replace(
          /<meta[^>]*property="og:title"[^>]*>/i,
          `<meta property="og:title" content="${ogTitle}" />`
        )
        .replace(
          /<meta[^>]*property="og:description"[^>]*>/i,
          `<meta property="og:description" content="${ogDesc}" />`
        );

      const headers = new Headers(response.headers);
      headers.delete('content-length');
      headers.set('Cache-Control', 'no-store');
      return new Response(html, { status: response.status, headers });
    } catch {
      return response;
    }
  },
};
