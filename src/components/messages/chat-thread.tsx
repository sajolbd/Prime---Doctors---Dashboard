'use client';

import { forwardRef } from 'react';
import type { ChatMessage } from '@/types';

export const ChatThread = forwardRef<
  HTMLDivElement,
  { messages: ChatMessage[]; contextProblem: string }
>(function ChatThread({ messages, contextProblem }, ref) {
  return (
    <div ref={ref} className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
      <div className="mx-auto max-w-md rounded-xl bg-background px-3 py-2 text-center text-xs text-muted">
        Patient's problem: {contextProblem}
      </div>

      {messages.map((message) => {
        const mine = message.from === 'agent';
        return (
          <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                mine ? 'rounded-br-md bg-primary text-primary-foreground' : 'rounded-bl-md bg-background'
              }`}
            >
              <p className="whitespace-pre-wrap">{message.text}</p>
              <p className={`mt-1 text-[10px] ${mine ? 'text-primary-foreground/70' : 'text-muted'}`}>
                {mine ? 'You' : 'Patient'} · {new Date(message.at).toLocaleTimeString()}
              </p>
            </div>
          </div>
        );
      })}

      {messages.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted">No messages yet.</p>
      ) : null}
    </div>
  );
});
