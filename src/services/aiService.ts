import type { Product } from '../types';
import { getAuthToken } from './apiClient';

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

function buildFallbackAnswer(query: string, products: Product[]): string {
  const q = query.toLowerCase();
  if (q.includes('ship') || q.includes('delivery') || q.includes('free')) {
    return 'LUMEN offers free standard delivery across India on orders above ₹999 (₹79 below ₹999), and express air delivery for ₹199. All prices include 18% GST itemized at checkout.';
  }
  if (q.includes('return') || q.includes('refund') || q.includes('warranty')) {
    return 'Every LUMEN order includes a 14-day hassle-free return policy and 1–2 years warranty on electronics. You can initiate returns or cancellations directly from your Account Orders tab.';
  }
  if (q.includes('coupon') || q.includes('discount') || q.includes('promo')) {
    return 'You can apply code WELCOME10 for 10% off orders above ₹1,500 (up to ₹3,000) or FLAT200 for ₹200 off orders above ₹1,200 at checkout.';
  }

  const budgetMatch = q.match(/(\d{3,6})/);
  const maxBudget = budgetMatch ? Number(budgetMatch[1]) : Infinity;

  const keywords = q.split(/\s+/).filter((w) => w.length > 2);
  const matched = products
    .filter((p) => p.basePrice <= maxBudget)
    .map((p) => {
      const hay = `${p.name} ${p.categoryName} ${p.tagline} ${p.brand}`.toLowerCase();
      const score =
        keywords.reduce((s, kw) => s + (hay.includes(kw) ? 2 : 0), 0) + (p.isFeatured ? 1 : 0);
      return { product: p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((m) => m.product);

  if (matched.length === 0) {
    return 'I could not find an exact match under that budget. Try browsing our [Shop Catalog](/shop) or ask about Audio, Wearables, Home, Fashion, Fitness, or Accessories.';
  }

  const lines = matched.map(
    (p) => `- [${p.name}](/product/${p.slug}) — ₹${p.basePrice.toLocaleString('en-IN')} (${p.tagline})`
  );
  return `Here are top picks from the LUMEN catalog:\n\n${lines.join('\n')}`;
}

export const aiService = {
  async streamAssistantChat(params: {
    message: string;
    history: ChatTurn[];
    products: Product[];
    onChunk: (chunkText: string) => void;
  }): Promise<{ usedFallback: boolean; missingKey?: boolean; errorMessage?: string }> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: params.message,
          history: params.history,
        }),
      });
      clearTimeout(timeoutId);

      if (!response.ok || !response.body) {
        let missingKey = false;
        let errorMessage: string | undefined;
        try {
          const errJson = (await response.json()) as { error?: string; message?: string };
          if (response.status === 503 && errJson.error === 'GEMINI_KEY_UNCONFIGURED') {
            missingKey = true;
            errorMessage =
              'Gemini API key (GEMINI_API_KEY) is missing on the server. Add GEMINI_API_KEY to your environment variables to enable live AI responses.';
          } else if (errJson.error || errJson.message) {
            errorMessage = errJson.message || errJson.error;
          }
        } catch {
          // ignore non-JSON error body
        }
        const fallback = buildFallbackAnswer(params.message, params.products);
        params.onChunk(fallback);
        return { usedFallback: true, missingKey, errorMessage };
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let emittedAny = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const ev of events) {
          if (!ev.startsWith('data: ')) continue;
          try {
            const payload = JSON.parse(ev.slice(6)) as {
              text?: string;
              done?: boolean;
              error?: string;
            };
            if (payload.text) {
              emittedAny = true;
              params.onChunk(payload.text);
            }
            if (payload.error && !emittedAny) {
              params.onChunk(buildFallbackAnswer(params.message, params.products));
              return { usedFallback: true };
            }
          } catch {
            // ignore malformed SSE fragment
          }
        }
      }

      if (!emittedAny) {
        params.onChunk(buildFallbackAnswer(params.message, params.products));
        return { usedFallback: true };
      }

      return { usedFallback: false };
    } catch {
      params.onChunk(buildFallbackAnswer(params.message, params.products));
      return { usedFallback: true };
    } finally {
      clearTimeout(timeoutId);
    }
  },

  async generateProductCopy(input: {
    name: string;
    category: string;
    brand: string;
    specs: Record<string, string>;
  }): Promise<{
    description: string;
    seoTitle: string;
    usedFallback: boolean;
    missingKey?: boolean;
    errorMessage?: string;
  }> {
    let missingKey = false;
    let errorMessage: string | undefined;

    try {
      const token = await getAuthToken();
      const response = await fetch('/api/ai/generate-description', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        try {
          const errJson = (await response.json()) as { error?: string; message?: string };
          if (response.status === 503 && errJson.error === 'GEMINI_KEY_UNCONFIGURED') {
            missingKey = true;
            errorMessage =
              'Gemini API key (GEMINI_API_KEY) is missing on the server. Add GEMINI_API_KEY in environment variables.';
          } else {
            errorMessage = errJson.message || errJson.error;
          }
        } catch {
          // ignore
        }
        throw new Error(errorMessage || 'AI endpoint unavailable');
      }

      const data = (await response.json()) as { description?: string; seoTitle?: string };
      if (!data.description) throw new Error('Empty response');

      return {
        description: data.description,
        seoTitle: data.seoTitle || `${input.name} | LUMEN`,
        usedFallback: false,
      };
    } catch {
      const specList = Object.entries(input.specs)
        .slice(0, 3)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
      return {
        description: `Crafted by ${input.brand || 'LUMEN'} for discerning everyday utility, ${input.name} blends refined anodized materials with dependable performance.${specList ? ` Key specifications include ${specList}.` : ''}`,
        seoTitle: `${input.name} — ${input.category} | LUMEN India`,
        usedFallback: true,
        missingKey,
        errorMessage,
      };
    }
  },
};
