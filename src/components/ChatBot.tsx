import { useCallback, useEffect, useRef, useState, type FormEvent, type TouchEvent as ReactTouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { MessageCircle, X, Send, ArrowUpRight, Crosshair } from 'lucide-react';
import { answerFor, TOP_QUESTIONS, WELCOME, type ChatAnswer, type ChatLink } from '../data/chatbot-knowledge';

/*
 * Haviss assistant — a small, rule-based chatbot.
 *
 * Fully offline: no API calls, no analytics, no data leaves the device. The assistant
 * matches the visitor's query against intents built from the site content (services,
 * brands, FAQs, company info) and replies with the matching answer. The fallback invites
 * the visitor to call or request a quote.
 *
 * Mobile: full-width sheet pinned to the bottom. Desktop: fixed card in the lower right.
 * Lightbox-style portal so the panel sits above the Lenis scroll and the hero scene.
 */
type Message = { id: number; role: 'bot' | 'user'; text: string; links?: ChatLink[]; suggestions?: string[] };

let messageId = 0;
const nextId = () => ++messageId;

function makeMessage(role: 'bot' | 'user', answer: ChatAnswer | { text: string }): Message {
  const full = (answer as ChatAnswer);
  return { id: nextId(), role, text: full.text, links: full.links, suggestions: full.suggestions };
}

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  // Seed the welcome message on first open.
  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([makeMessage('bot', WELCOME)]);
    }
  }, [open, messages.length]);

  // Keep the newest message in view.
  useEffect(() => {
    if (!scroller.current) return;
    scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [messages, thinking]);

  // Esc closes, focus the input when opened.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); triggerRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 160);
    return () => { window.removeEventListener('keydown', onKey); window.clearTimeout(timer); };
  }, [open]);

  const send = useCallback((raw: string) => {
    const text = raw.trim();
    if (!text) return;
    const userMsg = makeMessage('user', { text });
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setThinking(true);
    // Deliberate micro-delay so the typing indicator feels natural; purely cosmetic.
    window.setTimeout(() => {
      const reply = answerFor(text);
      setMessages(prev => [...prev, makeMessage('bot', reply)]);
      setThinking(false);
    }, 400);
  }, []);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(input);
  };

  const openPanel = () => setOpen(true);
  const closePanel = () => { setOpen(false); triggerRef.current?.focus(); };

  // Swipe-down-to-close on the sheet header (mobile only). Matches the drag-grip
  // indicator so the gesture feels native.
  const dragStart = useRef<number | null>(null);
  const onHeaderTouchStart = (event: ReactTouchEvent<HTMLElement>) => {
    dragStart.current = event.touches[0].clientY;
  };
  const onHeaderTouchMove = (_event: ReactTouchEvent<HTMLElement>) => { /* visual feedback could go here */ };
  const onHeaderTouchEnd = (event: ReactTouchEvent<HTMLElement>) => {
    if (dragStart.current === null) return;
    const dy = event.changedTouches[0].clientY - dragStart.current;
    dragStart.current = null;
    if (dy > 60) closePanel();
  };

  if (!mounted) return null;

  const launcher = (
    <button
      type="button"
      ref={triggerRef}
      className={`chatbot-launcher${open ? ' is-open' : ''}`}
      aria-label={open ? 'Close Haviss assistant' : 'Open Haviss assistant'}
      aria-expanded={open}
      aria-controls="haviss-chat-panel"
      onClick={() => (open ? closePanel() : openPanel())}
    >
      {open ? <X size={22}/> : <MessageCircle size={22}/>}
      {!open && <span className="chatbot-launcher-pulse" aria-hidden="true"/>}
    </button>
  );

  const backdrop = open && (
    <div className="chatbot-backdrop" aria-hidden="true" onClick={closePanel}/>
  );
  const panel = open && (
    <div
      className="chatbot-panel"
      id="haviss-chat-panel"
      role="dialog"
      aria-modal="false"
      aria-label="Haviss assistant chat window"
    >
      <header
        className="chatbot-head"
        onTouchStart={onHeaderTouchStart}
        onTouchMove={onHeaderTouchMove}
        onTouchEnd={onHeaderTouchEnd}
      >
        <div className="chatbot-head-avatar" aria-hidden="true"><Crosshair size={18}/></div>
        <div className="chatbot-head-text">
          <strong>Haviss assistant</strong>
          <span>Answers from the Haviss team’s own notes</span>
        </div>
        <button type="button" className="chatbot-close" aria-label="Close chat" onClick={closePanel}><X size={20}/></button>
      </header>
      <div className="chatbot-scroll" ref={scroller} role="log" aria-live="polite" aria-relevant="additions">
        {messages.map(msg => (
          <ChatBubble key={msg.id} message={msg} onSend={send}/>
        ))}
        {thinking && (
          <div className="chatbot-row bot">
            <div className="chatbot-bubble chatbot-typing" aria-label="Haviss is typing">
              <span/><span/><span/>
            </div>
          </div>
        )}
      </div>
      <div className="chatbot-topbar" role="group" aria-label="Suggested questions">
        <div className="chatbot-topbar-label">Tap a question</div>
        <div className="chatbot-topbar-chips">
          {TOP_QUESTIONS.map(question => (
            <button
              key={question}
              type="button"
              className="chatbot-topchip"
              onClick={() => send(question)}
              disabled={thinking}
            >
              {question}
            </button>
          ))}
        </div>
      </div>
      <form className="chatbot-input" onSubmit={onSubmit}>
        <input
          ref={inputRef}
          type="text"
          value={input}
          placeholder="Or type your own question…"
          onChange={event => setInput(event.target.value)}
          aria-label="Type your question"
          maxLength={240}
          autoComplete="off"
        />
        <button type="submit" aria-label="Send" disabled={!input.trim() || thinking}><Send size={16}/></button>
      </form>
      <p className="chatbot-foot">Rule-based assistant. For anything specific, call <a href={`tel:${'+919962474959'}`}>+91 99624 74959</a>.</p>
    </div>
  );

  return createPortal(
    <>
      {launcher}
      {backdrop}
      {panel}
    </>,
    document.body,
  );
}

function ChatBubble({ message, onSend }: { message: Message; onSend: (q: string) => void }) {
  const isBot = message.role === 'bot';
  return (
    <div className={`chatbot-row ${isBot ? 'bot' : 'user'}`}>
      <div className="chatbot-bubble">
        {message.text.split('\n').map((line, i) => (
          <span key={i} className="chatbot-line">{line}</span>
        ))}
        {message.links && message.links.length > 0 && (
          <div className="chatbot-links">
            {message.links.map(link => (
              link.external
                ? <a key={link.to} href={link.to}>{link.label}<ArrowUpRight size={13}/></a>
                : <Link key={link.to} to={link.to}>{link.label}<ArrowUpRight size={13}/></Link>
            ))}
          </div>
        )}
        {message.suggestions && message.suggestions.length > 0 && (
          <div className="chatbot-suggestions">
            {message.suggestions.map(suggestion => (
              <button key={suggestion} type="button" className="chatbot-chip" onClick={() => onSend(suggestion)}>
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
