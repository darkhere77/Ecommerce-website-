import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { aiService, type ChatTurn } from '../../services/aiService';
import { useApp } from '../../store/AppContext';

function renderInlineBoldAndText(segment: string, keyPrefix: string) {
  const parts: Array<{ text: string; bold: boolean }> = [];
  const boldRegex = /\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = boldRegex.exec(segment)) !== null) {
    if (m.index > last) {
      parts.push({ text: segment.slice(last, m.index), bold: false });
    }
    parts.push({ text: m[1], bold: true });
    last = boldRegex.lastIndex;
  }
  if (last < segment.length) {
    parts.push({ text: segment.slice(last), bold: false });
  }
  return parts.map((p, i) =>
    p.bold ? (
      <strong key={`${keyPrefix}-${i}`} className="font-semibold">
        {p.text}
      </strong>
    ) : (
      <span key={`${keyPrefix}-${i}`}>{p.text}</span>
    )
  );
}

function renderSafeMarkdownLinks(text: string, onNavigate: () => void) {
  const normalized = text
    .replace(/(^|\n)\s*\*\s+/g, '$1• ')
    .replace(/\*\*(\[[^\]]+\]\(\/[^\s)]+\))\*\*/g, '$1');
  // Parse [Label](/product/slug) safely without dangerouslySetInnerHTML; reject protocol-relative // links
  const parts: Array<string | { label: string; href: string }> = [];
  const regex = /\[([^\]]+)\]\((\/(?!\/)[^\s)]+)\)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      parts.push(normalized.slice(lastIndex, match.index));
    }
    parts.push({ label: match[1], href: match[2] });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < normalized.length) {
    parts.push(normalized.slice(lastIndex));
  }

  return parts.map((part, idx) =>
    typeof part === 'string' ? (
      <span key={idx}>{renderInlineBoldAndText(part, `t-${idx}`)}</span>
    ) : (
      <Link
        key={idx}
        to={part.href}
        onClick={onNavigate}
        className="font-semibold text-[#1D4ED8] dark:text-blue-400 underline underline-offset-2 hover:opacity-80"
      >
        {part.label}
      </Link>
    )
  );
}

const QUICK_PROMPTS = [
  'Best ANC headphones under ₹30,000?',
  'Recommend a gift for a desk setup',
  'What are shipping & return rules?',
];

export function LumenAssistant() {
  const { products } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [configNotice, setConfigNotice] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'model',
      text: 'Hello! I am Lumen Assistant. Tell me your budget or category (Audio, Wearables, Home, Fitness, Carry) and I will recommend matching products.',
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || streaming) return;

    const history = [...messages];
    const nextWithUser: ChatTurn[] = [...history, { role: 'user', text: trimmed }, { role: 'model', text: '' }];
    setMessages(nextWithUser);
    setInput('');
    setStreaming(true);

    let accumulated = '';
    const result = await aiService.streamAssistantChat({
      message: trimmed,
      history,
      products,
      onChunk: (chunk) => {
        accumulated += chunk;
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: 'model', text: accumulated };
          return copy;
        });
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
      },
    });

    if (result.missingKey && result.errorMessage) {
      setConfigNotice(result.errorMessage);
    } else if (!result.usedFallback) {
      setConfigNotice(null);
    }

    setStreaming(false);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 no-print">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            aria-label="Lumen Assistant"
            className="mb-3 w-[calc(100vw-2rem)] sm:w-96 h-[480px] max-h-[75vh] bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-[#FAF9F7] dark:bg-[#0E1014]">
              <div>
                <h2 className="font-display text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Lumen Assistant
                </h2>
                <p className="text-[11px] text-neutral-500">
                  Catalog advisor · Shipping &amp; specs help
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Lumen Assistant"
                className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {configNotice && (
              <div
                role="alert"
                className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900 text-[11px] text-amber-900 dark:text-amber-200"
              >
                {configNotice}
              </div>
            )}

            <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100'
                    }`}
                  >
                    {msg.text ? (
                      msg.role === 'model' ? (
                        renderSafeMarkdownLinks(msg.text, () => setOpen(false))
                      ) : (
                        msg.text
                      )
                    ) : (
                      <span className="opacity-60">Thinking...</span>
                    )}
                  </div>
                </div>
              ))}

              {messages.length <= 1 && (
                <div className="pt-2 flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-left text-[11px] px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about products, budget, shipping..."
                aria-label="Ask Lumen Assistant"
                className="flex-1 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
              <button
                type="submit"
                disabled={streaming || !input.trim()}
                aria-label="Send message"
                className="p-2 rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Hide Lumen Assistant' : 'Open Lumen Assistant'}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-lg hover:bg-[#1D4ED8] dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors text-xs font-semibold"
      >
        <MessageSquare className="w-4 h-4" />
        <span>Assistant</span>
      </button>
    </div>
  );
}
