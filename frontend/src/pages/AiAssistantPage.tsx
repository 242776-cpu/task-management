import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { AiChatHistoryItem, AiTaskPreview, sendAiChatMessage } from '../api/aiApi';
import { useAuth } from '../context/AuthContext';

interface ChatEntry extends AiChatHistoryItem {
  id: string;
  timestamp: string;
  taskPreview?: AiTaskPreview;
  proposalActionTaken?: 'confirmed' | 'cancelled';
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={key++} style={{ fontWeight: 700 }}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key++}
          style={{
            padding: '1px 5px',
            borderRadius: 4,
            background: 'var(--bg-card)',
            fontSize: '0.9em',
          }}
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function FormattedChatContent({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: { text: string; indent: number; ordered: boolean }[] = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const ListTag = isOrdered ? 'ol' : 'ul';
    blocks.push(
      <ListTag
        key={key++}
        style={{
          margin: '4px 0 8px',
          paddingLeft: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        {listItems.map((item, idx) => (
          <li
            key={idx}
            style={{
              marginLeft: item.indent > 0 ? 14 : 0,
              lineHeight: 1.5,
            }}
          >
            {renderInline(item.text)}
          </li>
        ))}
      </ListTag>,
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    const boldTitleMatch = trimmed.match(/^\*\*([^*]+)\*\*:?$/);
    if (headingMatch || boldTitleMatch) {
      flushList();
      const titleText = headingMatch ? headingMatch[1] : boldTitleMatch![1];
      blocks.push(
        <div
          key={key++}
          style={{
            fontSize: 13.5,
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginTop: blocks.length > 0 ? 10 : 0,
            marginBottom: 4,
          }}
        >
          {renderInline(titleText)}
        </div>,
      );
      continue;
    }

    const bulletMatch = rawLine.match(/^(\s*)[*-]\s+(.+)$/);
    const orderedMatch = rawLine.match(/^(\s*)\d+\.\s+(.+)$/);
    if (bulletMatch || orderedMatch) {
      const indent = (bulletMatch ? bulletMatch[1] : orderedMatch![1]).length;
      const text = (bulletMatch ? bulletMatch[2] : orderedMatch![2]).trim();
      const ordered = Boolean(orderedMatch);
      if (listItems.length > 0 && listItems[0].ordered !== ordered) {
        flushList();
      }
      listItems.push({ text, indent, ordered });
      continue;
    }

    flushList();
    blocks.push(
      <p key={key++} style={{ margin: '0 0 6px', lineHeight: 1.55 }}>
        {renderInline(trimmed)}
      </p>,
    );
  }

  flushList();

  return <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{blocks}</div>;
}

const SUGGESTED_QUESTIONS = [
  'What tasks should I complete today?',
  'Which of my tasks are overdue?',
  'What is the progress of my department?',
  'Which tasks have the highest priority?',
  'What work is still pending?',
  'Give me a summary of my assigned tasks.',
];

export function AiAssistantPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const storageKey = `evernest_ai_chat_${user?.id || 'guest'}`;

  const [messages, setMessages] = useState<ChatEntry[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as ChatEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setMessages(saved ? (JSON.parse(saved) as ChatEntry[]) : []);
    } catch {
      setMessages([]);
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages, storageKey]);

  const canCreateTasks = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || user?.role === 'DEPARTMENT_HEAD';
  const suggestedList = canCreateTasks
    ? [...SUGGESTED_QUESTIONS, 'Create an e-commerce website in seven days.']
    : SUGGESTED_QUESTIONS;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleSend = async (question?: string) => {
    const text = (question ?? input).trim();
    if (!text || isSending) return;

    const userEntry: ChatEntry = {
      id: `${Date.now()}-u`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const historyToSend: AiChatHistoryItem[] = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userEntry]);
    if (!question) setInput('');
    setError(null);
    setIsSending(true);

    try {
      const res = await sendAiChatMessage({
        message: text,
        history: historyToSend,
      });

      if (res.createdTask) {
        queryClient.invalidateQueries({ queryKey: ['tasks'] });
        queryClient.invalidateQueries({ queryKey: ['departments'] });
      }

      const botEntry: ChatEntry = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        content: res.reply,
        taskPreview: res.taskPreview,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, botEntry]);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          'Failed to reach AI Assistant. Please try again in a moment.',
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleProposalAction = async (
    proposalId: string,
    action: 'confirm' | 'cancel',
    messageId: string,
  ) => {
    if (isSending) return;
    setError(null);
    setIsSending(true);

    try {
      const res = await sendAiChatMessage({
        message: action === 'confirm' ? 'Confirm task creation' : 'Cancel task creation',
        confirmProposalId: action === 'confirm' ? proposalId : undefined,
        cancelProposalId: action === 'cancel' ? proposalId : undefined,
      });

      if (res.createdTask) {
        queryClient.invalidateQueries({ queryKey: ['tasks'] });
        queryClient.invalidateQueries({ queryKey: ['departments'] });
      }

      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === messageId
            ? { ...m, proposalActionTaken: (action === 'confirm' ? 'confirmed' : 'cancelled') as 'confirmed' | 'cancelled' }
            : m,
        ),
        {
          id: `${Date.now()}-a`,
          role: 'assistant',
          content: res.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          'Failed to process task confirmation. Please try again.',
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSend();
  };

  const handleClear = () => {
    setMessages([]);
    setError(null);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 960, margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 'var(--radius-sm)',
              background: 'linear-gradient(135deg, var(--accent), var(--purple))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--neu-extrude-sm), 0 4px 14px var(--accent-glow)',
            }}
          >
            <Bot size={22} color="var(--accent-contrast)" />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              AI Assistant
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
              Ask about your tasks, deadlines, and progress ({user?.role.replace(/_/g, ' ')})
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClear}
          disabled={messages.length === 0 || isSending}
          className="neu-btn"
          style={{
            fontSize: 12.5,
            cursor: messages.length === 0 || isSending ? 'not-allowed' : 'pointer',
            opacity: messages.length === 0 ? 0.5 : 1,
          }}
        >
          <Trash2 size={14} /> Clear
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {suggestedList.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isSending}
            onClick={() => void handleSend(q)}
            className="neu-btn"
            style={{
              padding: '6px 12px',
              borderRadius: 'var(--radius-pill)',
              color: 'var(--text-accent)',
              fontSize: 12,
              fontWeight: 500,
              cursor: isSending ? 'not-allowed' : 'pointer',
            }}
          >
            <Sparkles size={12} />
            {q}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="neu-alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <div
        className="neu-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '62vh',
          minHeight: 420,
          padding: 0,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {messages.length === 0 ? (
            <div
              style={{
                margin: 'auto',
                textAlign: 'center',
                maxWidth: 420,
                color: 'var(--text-muted)',
              }}
            >
              <Bot size={38} style={{ opacity: 0.45, marginBottom: 10 }} />
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                How can I help with your tasks?
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.5 }}>
                Choose a suggested question above or type your own below.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    justifyContent: isUser ? 'flex-end' : 'flex-start',
                    gap: 10,
                    alignItems: 'flex-start',
                  }}
                >
                  {!isUser && (
                    <div
                      className="neu-btn"
                      style={{
                        width: 32,
                        height: 32,
                        padding: 0,
                        borderRadius: 'var(--radius-sm)',
                        flexShrink: 0,
                        cursor: 'default',
                      }}
                    >
                      <Bot size={16} color="var(--accent)" />
                    </div>
                  )}

                  <div
                    className={isUser ? undefined : 'neu-inset'}
                    style={{
                      maxWidth: '78%',
                      padding: '12px 16px',
                      borderRadius: 'var(--radius-md)',
                      background: isUser
                        ? 'linear-gradient(135deg, var(--accent), var(--accent-hover))'
                        : 'var(--bg-input)',
                      boxShadow: isUser ? 'var(--neu-extrude-sm), 0 4px 12px var(--accent-glow)' : undefined,
                      color: isUser ? 'var(--accent-contrast)' : 'var(--text-primary)',
                      fontSize: 13.5,
                      lineHeight: 1.55,
                    }}
                  >
                    {isUser ? <div>{msg.content}</div> : <FormattedChatContent content={msg.content} />}
                    {msg.taskPreview && (
                      <div
                        className="neu-card"
                        style={{
                          marginTop: 12,
                          padding: 12,
                          borderRadius: 'var(--radius-sm)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 10,
                        }}
                      >
                        {msg.proposalActionTaken ? (
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: 700,
                              color: msg.proposalActionTaken === 'confirmed' ? 'var(--green)' : 'var(--text-muted)',
                            }}
                          >
                            {msg.proposalActionTaken === 'confirmed' ? 'Confirmed & Created' : 'Cancelled'}
                          </span>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <button
                              type="button"
                              disabled={isSending}
                              onClick={() => void handleProposalAction(msg.taskPreview!.proposalId, 'confirm', msg.id)}
                              className="neu-btn-primary"
                              style={{ padding: '7px 14px', fontSize: 12.5 }}
                            >
                              <CheckCircle2 size={14} /> Confirm & Create Task
                            </button>
                            <button
                              type="button"
                              disabled={isSending}
                              onClick={() => void handleProposalAction(msg.taskPreview!.proposalId, 'cancel', msg.id)}
                              className="neu-btn"
                              style={{ padding: '7px 12px', fontSize: 12.5, color: 'var(--red)' }}
                            >
                              <XCircle size={14} /> Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                    <div
                      style={{
                        fontSize: 10.5,
                        marginTop: 6,
                        opacity: 0.7,
                        textAlign: isUser ? 'right' : 'left',
                      }}
                    >
                      {msg.timestamp}
                    </div>
                  </div>

                  {isUser && (
                    <div
                      className="neu-btn"
                      style={{
                        width: 32,
                        height: 32,
                        padding: 0,
                        borderRadius: 'var(--radius-sm)',
                        flexShrink: 0,
                        cursor: 'default',
                      }}
                    >
                      <UserIcon size={16} color="var(--text-secondary)" />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {isSending && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)', fontSize: 13 }}>
              <Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite', color: 'var(--accent)' }} />
              <span>Thinking...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            gap: 10,
            padding: 14,
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-surface)',
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about tasks, deadlines, or progress..."
            disabled={isSending}
            className="neu-input"
            style={{
              flex: 1,
              padding: '11px 14px',
              fontSize: 13.5,
            }}
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className="neu-btn-primary"
            style={{
              padding: '0 18px',
              fontSize: 13.5,
              cursor: !input.trim() || isSending ? 'not-allowed' : 'pointer',
              opacity: !input.trim() || isSending ? 0.6 : 1,
            }}
          >
            <Send size={15} />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
