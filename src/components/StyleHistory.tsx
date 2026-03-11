import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trash2, MessageSquare } from 'lucide-react';
import { ChatSession } from '../types';

interface Props {
  isOpen: boolean;
  sessions: ChatSession[];
  onClose: () => void;
  onDelete: (id: string) => void;
  onSelect: (id: string) => void;
}

export function StyleHistory({ isOpen, sessions, onClose, onDelete, onSelect }: Props) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 left-0 z-50 w-full max-w-sm bg-zinc-950 border-r border-white/10 flex flex-col shadow-2xl"
          >
            <header className="flex-none pt-6 pb-4 px-6 flex items-center justify-between border-b border-white/10 bg-zinc-950/80 backdrop-blur-xl z-10">
              <h2 className="text-xl font-semibold text-white">Chat History</h2>
              <button 
                onClick={onClose}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-white transition-colors active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-4 lg:p-6 hide-scrollbar">
              {sessions.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-500 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                    <MessageSquare className="w-6 h-6 opacity-50" />
                  </div>
                  <p>No chat history yet.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {sessions.map((session) => (
                    <motion.div 
                      key={session.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="group relative flex items-center gap-4 p-3 rounded-2xl overflow-hidden bg-white/5 border border-white/10 shadow-sm hover:bg-white/10 transition-colors cursor-pointer"
                      onClick={() => onSelect(session.id)}
                    >
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-black/50">
                        <img 
                          src={session.photos.front || session.photos.left || session.photos.right || ''} 
                          alt="User" 
                          className="w-full h-full object-cover" 
                          referrerPolicy="no-referrer" 
                        />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-white truncate">{session.title}</h3>
                        <p className="text-xs text-zinc-400 mt-1 truncate">
                          {new Date(session.timestamp).toLocaleString(undefined, {
                            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                          })}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5 truncate">
                          {session.messages.length} messages
                        </p>
                      </div>

                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(session.id);
                        }}
                        className="w-8 h-8 shrink-0 rounded-full bg-red-500/10 hover:bg-red-500/20 text-red-400 flex items-center justify-center transition-colors active:scale-90 opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
