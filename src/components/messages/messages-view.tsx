'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { MessageSquare, Send, XOctagon } from 'lucide-react';
import type { ChatMessage, ChatSession } from '@/types';
import { closeChat, getChatMessages, getChatSessions, markChatRead, replyToChat } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { EmptyState, PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Textarea } from '@/components/ui/field';
import { SessionList } from './session-list';
import { ChatThread } from './chat-thread';

const POLL_MS = 4000;

export function MessagesView() {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);

  const loadSessions = useCallback(async () => {
    const list = await getChatSessions().catch(() => []);
    setSessions(list);
    return list;
  }, []);

  useEffect(() => {
    loadSessions()
      .then((list) => {
        if (list.length > 0) setActiveId((current) => current ?? list[0].id);
      })
      .finally(() => setLoading(false));
  }, [loadSessions]);

  const loadMessages = useCallback(async (sessionId: string) => {
    const items = await getChatMessages(sessionId).catch(() => []);
    setMessages(items);
  }, []);

  useEffect(() => {
    if (!activeId) return;
    markChatRead(activeId);
    loadMessages(activeId);

    const timer = window.setInterval(() => {
      loadSessions();
      loadMessages(activeId);
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [activeId, loadMessages, loadSessions]);

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
  }, [messages]);

  const active = sessions.find((session) => session.id === activeId) ?? null;

  const handleSend = async () => {
    if (!activeId || !reply.trim()) return;
    setSending(true);
    try {
      await replyToChat(activeId, reply.trim());
      setReply('');
      await loadMessages(activeId);
      await loadSessions();
    } catch {
      toast.error('Could not send reply');
    } finally {
      setSending(false);
    }
  };

  const handleClose = async () => {
    if (!activeId) return;
    const updated = await closeChat(activeId);
    if (updated) {
      toast.success('Session closed');
      await loadSessions();
    } else {
      toast.error('Could not close session');
    }
  };

  if (loading) {
    return (
      <>
        <PageHeader title="Messages" subtitle="Patient support conversations" />
        <SkeletonRows rows={6} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Messages" subtitle="Patient support conversations — replies appear on the website instantly" />

      {sessions.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              title="No conversations yet"
              hint="When a patient starts a chat on the website it will appear here."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr]">
          <SessionList
            sessions={sessions}
            activeId={activeId}
            onSelect={(id) => setActiveId(id)}
          />

          <Card className="flex min-h-[60dvh] flex-col">
            {active ? (
              <>
                <CardHeader
                  title={active.patientName}
                  subtitle={`${active.phone} · started ${new Date(active.createdAt).toLocaleString()}`}
                  action={
                    <div className="flex items-center gap-2">
                      <Badge value={active.status} />
                      {active.status === 'open' ? (
                        <Button variant="outline" size="sm" onClick={handleClose}>
                          <XOctagon size={14} /> Close
                        </Button>
                      ) : null}
                    </div>
                  }
                />
                <ChatThread ref={threadRef} messages={messages} contextProblem={active.contextProblem} />
                {active.status === 'open' ? (
                  <CardContent className="border-t border-border">
                    <div className="flex items-end gap-2">
                      <Textarea
                        value={reply}
                        onChange={(event) => setReply(event.target.value)}
                        placeholder="Type your reply… (Enter to send, Shift+Enter for new line)"
                        rows={2}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            handleSend();
                          }
                        }}
                      />
                      <Button onClick={handleSend} disabled={sending || !reply.trim()}>
                        <Send size={15} />
                        {sending ? 'Sending…' : 'Send'}
                      </Button>
                    </div>
                  </CardContent>
                ) : (
                  <CardContent className="border-t border-border bg-background text-center text-xs text-muted">
                    This session is closed — open a new one from the patient's next chat.
                  </CardContent>
                )}
              </>
            ) : (
              <CardContent>
                <EmptyState title="Pick a conversation" hint="Select a patient from the left." />
              </CardContent>
            )}
          </Card>
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 text-xs text-muted">
        <MessageSquare size={14} />
        Auto-refreshes every {POLL_MS / 1000} seconds.
      </div>
    </>
  );
}
