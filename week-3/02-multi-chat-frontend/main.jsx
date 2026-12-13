import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from '../../shared/client.js';
import '../../shared/style.css';
const newChat = () => ({ id: crypto.randomUUID(), title: 'New chat', messages: [] });
function App() {
  const [chats, setChats] = useState(() => [newChat()]);
  const [active, setActive] = useState(null),
    [prompt, setPrompt] = useState(''),
    [pending, setPending] = useState(true),
    [error, setError] = useState(''),
    [mode, setMode] = useState('');
  const lock = useRef(false);
  const id = active || chats[0]?.id;
  const current = chats.find((c) => c.id === id);
  useEffect(() => {
    (async () => {
      try {
        const { mode } = await api('/mode');
        setMode(mode);
        if (mode === 'mongo') {
          const saved = await api('/conversations');
          if (saved.length) {
            setChats(saved.map((c) => ({ ...c, messages: [], loaded: false })));
            const first = saved[0].id;
            const history = await api(`/conversations/${first}/messages`);
            setChats((old) =>
              old.map((c) =>
                c.id === first ? { ...c, messages: history.messages, loaded: true } : c,
              ),
            );
            setActive(first);
          }
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setPending(false);
      }
    })();
  }, []);
  async function select(chat) {
    if (pending || lock.current) return;
    setError('');
    setPrompt('');
    setPending(true);
    lock.current = true;
    try {
      if (mode === 'mongo' && chat.loaded === false) {
        const history = await api(`/conversations/${chat.id}/messages`);
        setChats((old) =>
          old.map((c) =>
            c.id === chat.id ? { ...c, messages: history.messages, loaded: true } : c,
          ),
        );
      }
      setActive(chat.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
      lock.current = false;
    }
  }
  async function send(e) {
    e.preventDefault();
    if (pending || lock.current || !prompt.trim()) return;
    const origin = id,
      question = prompt.trim();
    lock.current = true;
    setPending(true);
    setError('');
    try {
      const result = await api('/tutor/chat', 'POST', { conversationId: origin, prompt: question });
      if (result.conversationId !== origin) throw new Error('Unexpected conversation ID');
      setChats((old) =>
        old.map((c) =>
          c.id === origin
            ? {
                ...c,
                title: c.messages.length ? c.title : question.slice(0, 100),
                messages: [
                  ...c.messages,
                  { role: 'user', content: question },
                  { role: 'assistant', content: result.response },
                ],
              }
            : c,
        ),
      );
      setPrompt('');
    } catch (e) {
      setError(e.message);
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  async function clear() {
    if (pending || lock.current) return;
    lock.current = true;
    setPending(true);
    setError('');
    try {
      await api(`/tutor/conversations/${id}`, 'DELETE');
      setChats((old) =>
        old.map((c) => (c.id === id ? { ...c, title: 'New chat', messages: [] } : c)),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  return (
    <main>
      <header>
        <span className="badge">AI Engineering · Week 3</span>
        <h1>Coding tutor</h1>
        <p>
          {mode === 'mongo'
            ? 'MongoDB history · saved chats reopen after refresh.'
            : `Memory mode: ${mode || 'connecting'} · local chat list resets on refresh.`}
        </p>
        {mode === 'array' && (
          <p role="alert">Demonstration mode: one shared array mixes all conversations.</p>
        )}
      </header>
      <div className="columns">
        <aside>
          <button
            disabled={pending}
            onClick={() => {
              const c = newChat();
              setChats((old) => [c, ...old]);
              setActive(c.id);
              setPrompt('');
              setError('');
            }}
          >
            + New chat
          </button>
          {chats.map((c) => (
            <button
              key={c.id}
              disabled={pending}
              className={c.id === id ? 'active' : ''}
              onClick={() => select(c)}
            >
              {c.title}
            </button>
          ))}
        </aside>
        <section>
          <h2>{current?.title}</h2>
          <small>Conversation: {id}</small>
          {current?.messages.map((m, i) => (
            <div key={i} className={`message ${m.role}`}>
              <strong>{m.role === 'user' ? 'You' : 'Tutor'}</strong>
              <pre>{m.content}</pre>
            </div>
          ))}
          {!current?.messages.length && (
            <p>Start with a coding question. Follow-ups in this chat share its history.</p>
          )}
          {error && <p role="alert">{error}</p>}
          {pending && <p role="status">Working…</p>}
          <form onSubmit={send}>
            <label>
              Your message
              <textarea
                value={prompt}
                maxLength={10000}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={pending}
                required
              />
            </label>
            <div className="actions">
              <button type="submit" disabled={pending || !prompt.trim()}>
                Send
              </button>
              <button type="button" disabled={pending} onClick={clear}>
                Clear selected history
              </button>
            </div>
          </form>
        </section>
      </div>
      <small>
        Local classroom app. Conversation IDs separate history; they do not establish ownership.
      </small>
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
