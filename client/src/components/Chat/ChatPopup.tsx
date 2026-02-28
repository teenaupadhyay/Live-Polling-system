import { useState, useEffect, useRef } from 'react';
import type { Socket } from 'socket.io-client';
import { usePollContext } from '../../context/PollContext';

interface Message {
  from: string;
  text: string;
  timestamp: number;
  role: string;
}

interface Props {
  role: 'teacher' | 'student';
  name: string;
  socket: Socket | null;
}

export default function ChatPopup({ role, name, socket }: Props) {
  const { state } = usePollContext();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'participants'>('chat');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const messagesEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!socket) return;
    const handler = (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    };
    socket.on('chat:message', handler);
    return () => { socket.off('chat:message', handler); };
  }, [socket]);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = () => {
    if (!input.trim() || !socket) return;
    socket.emit('chat:send', { from: name, text: input.trim(), role });
    setInput('');
  };

  const handleKick = (sessionId: string) => {
    socket?.emit('student:kick', { sessionId });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 badge-gradient text-white rounded-full flex items-center justify-center shadow-lg transition-all cursor-pointer z-50"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
        </svg>
      </button>

      {isOpen && (
        <div className="fixed bottom-24 right-6 bg-white rounded-lg shadow-xl border border-border z-50 flex flex-col" style={{ maxHeight: '420px', width: '320px' }}>
          <div className="flex border-b border-border">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-3 text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'chat' ? 'text-dark border-b-2 border-dark' : 'text-muted'
              }`}
            >
              Chat
            </button>
            <button
              onClick={() => setActiveTab('participants')}
              className={`flex-1 py-3 text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'participants' ? 'text-dark border-b-2 border-dark' : 'text-muted'
              }`}
            >
              Participants
            </button>
          </div>

          {activeTab === 'chat' ? (
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-3" style={{ minHeight: '250px', maxHeight: '300px' }}>
                {messages.length === 0 && (
                  <p className="text-center text-muted text-xs mt-8">No messages yet</p>
                )}
                {messages.map((msg, i) => {
                  const isMe = msg.from === name;
                  return (
                    <div key={i} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <span className={`text-xs font-medium mb-1 ${msg.role === 'teacher' ? 'text-primary' : 'text-dark'}`}>
                        {msg.from}
                      </span>
                      <div
                        className={`px-3 py-2 rounded-lg text-sm max-w-[75%] ${
                          isMe
                            ? 'bg-primary text-white rounded-br-none'
                            : 'bg-light-bg text-dark rounded-bl-none'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEnd} />
              </div>

              <div className="border-t border-border p-2 flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                  placeholder="Type a message..."
                  className="flex-1 px-3 py-2 bg-light-bg rounded-lg text-sm text-dark focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  onClick={send}
                  className="px-3 py-2 btn-gradient text-white rounded-lg text-sm font-medium cursor-pointer"
                >
                  Send
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto" style={{ minHeight: '250px', maxHeight: '340px' }}>
              <div className="px-4 py-2 flex items-center justify-between text-xs text-muted border-b border-border">
                <span>Name</span>
                {role === 'teacher' && <span>Action</span>}
              </div>
              {(!state.students || state.students.length === 0) ? (
                <p className="text-center text-muted text-xs mt-8">No participants yet</p>
              ) : (
                state.students.map((s) => (
                  <div key={s.sessionId} className="px-4 py-3 flex items-center justify-between border-b border-border last:border-b-0">
                    <span className="text-sm text-dark">{s.name}</span>
                    {role === 'teacher' && (
                      <button
                        onClick={() => handleKick(s.sessionId)}
                        className="text-xs text-primary font-medium hover:text-accent cursor-pointer"
                      >
                        Kick out
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}