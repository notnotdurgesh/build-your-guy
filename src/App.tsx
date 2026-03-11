import React, { useState, useEffect } from 'react';
import { Onboarding } from './components/Onboarding';
import { PhotoUpload } from './components/PhotoUpload';
import { ChatInterface } from './components/ChatInterface';
import { Analyzing } from './components/Analyzing';
import { StyleHistory } from './components/StyleHistory';
import { DetailedAnalysis } from './components/DetailedAnalysis';
import { UserPhotos, ChatSession, AnalysisResult, Message, ApiContent } from './types';
import { Sparkles, Menu } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type AppState = 'onboarding' | 'upload' | 'analyzing' | 'chat' | 'detailed_analysis';

export default function App() {
  const [photos, setPhotos] = useState<UserPhotos>({
    front: null,
    left: null,
    right: null
  });
  const [appState, setAppState] = useState<AppState>(() => {
    return localStorage.getItem('hasSeenOnboarding') ? 'upload' : 'onboarding';
  });
  
  const [chatSessions, setChatSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem('styleVisionChatHistory');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    localStorage.setItem('styleVisionChatHistory', JSON.stringify(chatSessions));
  }, [chatSessions]);

  const handleAnalysisComplete = (res: AnalysisResult) => {
    const initialHistory: ApiContent[] = [];
    const userParts: any[] = [{ text: "Here are my photos. Please analyze my face and suggest some styles." }];
    
    if (photos.right) userParts.unshift({ inlineData: { data: photos.right.split(',')[1], mimeType: 'image/jpeg' } });
    if (photos.left) userParts.unshift({ inlineData: { data: photos.left.split(',')[1], mimeType: 'image/jpeg' } });
    if (photos.front) userParts.unshift({ inlineData: { data: photos.front.split(',')[1], mimeType: 'image/jpeg' } });
    
    initialHistory.push({ role: 'user', parts: userParts });
    initialHistory.push({ role: 'model', parts: [{ text: res.message }] });

    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'Style Session ' + new Date().toLocaleDateString(),
      timestamp: Date.now(),
      photos,
      analysisResult: res,
      messages: [
        {
          id: 'initial-user',
          role: 'user',
          text: 'Here is my photo.',
          images: [photos.front!]
        },
        {
          id: 'welcome',
          role: 'model',
          text: res.message
        }
      ],
      apiHistory: initialHistory
    };

    setChatSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setAppState('chat');
  };

  const handleUpdateSession = (updatedSession: ChatSession) => {
    setChatSessions(prev => prev.map(s => s.id === updatedSession.id ? updatedSession : s));
  };

  const handleDeleteSession = (id: string) => {
    setChatSessions(prev => prev.filter(s => s.id !== id));
    if (currentSessionId === id) {
      setAppState('upload');
      setCurrentSessionId(null);
    }
  };

  const handleSelectSession = (id: string) => {
    setCurrentSessionId(id);
    setAppState('chat');
    setShowHistory(false);
  };

  const handleOnboardingComplete = () => {
    localStorage.setItem('hasSeenOnboarding', 'true');
    setAppState('upload');
  };

  const currentSession = chatSessions.find(s => s.id === currentSessionId);

  return (
    <div className="h-[100dvh] bg-black text-zinc-100 font-sans flex flex-col overflow-hidden selection:bg-white/20 relative">
      {/* Dynamic Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[120px]" />
        <div className="absolute top-[60%] -right-[10%] w-[40%] h-[60%] rounded-full bg-emerald-500/10 blur-[120px]" />
      </div>

      {/* High-end minimal header */}
      <header className="flex-none pt-4 pb-3 px-6 flex items-center justify-between z-20 bg-black/80 backdrop-blur-xl border-b border-white/5">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowHistory(true)}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors active:scale-95 mr-2"
            aria-label="Open History"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.3)]">
            <Sparkles className="w-4 h-4 text-black" />
          </div>
          <h1 className="text-lg font-medium tracking-tight text-white">StyleVision</h1>
        </div>
        <div className="flex items-center gap-2">
          {(appState === 'chat' || appState === 'detailed_analysis') && (
            <button 
              onClick={() => {
                setAppState('upload');
                setCurrentSessionId(null);
              }}
              className="text-xs font-medium text-zinc-400 hover:text-white transition-colors px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 active:scale-95"
            >
              Start Over
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 relative overflow-hidden flex flex-col">
        <AnimatePresence mode="wait">
          {appState === 'onboarding' && (
            <motion.div 
              key="onboarding"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="absolute inset-0 z-10 bg-black"
            >
              <Onboarding onComplete={handleOnboardingComplete} />
            </motion.div>
          )}

          {appState === 'upload' && (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="absolute inset-0 z-10 bg-black"
            >
              <PhotoUpload photos={photos} setPhotos={setPhotos} onAnalyze={() => setAppState('analyzing')} />
            </motion.div>
          )}
          
          {appState === 'analyzing' && (
            <motion.div 
              key="analyzing"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="absolute inset-0 z-20 bg-black"
            >
              <Analyzing 
                photos={photos} 
                onComplete={handleAnalysisComplete} 
              />
            </motion.div>
          )}

          {appState === 'chat' && currentSession && (
            <motion.div 
              key="chat"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute inset-0 z-10"
            >
              <ChatInterface 
                session={currentSession}
                onUpdateSession={handleUpdateSession}
                onViewDetailedAnalysis={() => setAppState('detailed_analysis')}
              />
            </motion.div>
          )}

          {appState === 'detailed_analysis' && currentSession && (
            <motion.div 
              key="detailed_analysis"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="absolute inset-0 z-30 bg-black"
            >
              <DetailedAnalysis 
                photos={currentSession.photos} 
                onBack={() => setAppState('chat')} 
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <StyleHistory 
        isOpen={showHistory}
        sessions={chatSessions} 
        onClose={() => setShowHistory(false)} 
        onDelete={handleDeleteSession} 
        onSelect={handleSelectSession}
      />
    </div>
  );
}
