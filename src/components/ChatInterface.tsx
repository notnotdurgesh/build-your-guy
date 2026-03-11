import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Loader2, BookmarkPlus, ScanFace } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Message, UserPhotos, ApiContent, ChatSession, AnalysisResult } from '../types';
import { ai, Type, textModel, imageModel } from '../lib/gemini';
import { motion, AnimatePresence } from 'motion/react';
import { ImagePreview } from './ImagePreview';

interface Props {
  session: ChatSession;
  onUpdateSession: (session: ChatSession) => void;
  onViewDetailedAnalysis: () => void;
}

export function ChatInterface({ session, onUpdateSession, onViewDetailedAnalysis }: Props) {
  const { photos, analysisResult, messages, apiHistory } = session;
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (textOverride?: string) => {
    const userText = (textOverride || input).trim();
    if (!userText || isLoading) return;

    setInput('');
    setIsLoading(true);

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: userText };
    const newMessages = [...messages, userMsg];
    
    const currentApiHistory = [...apiHistory];
    const newApiMsg: ApiContent = { role: 'user', parts: [{ text: userText }] };
    currentApiHistory.push(newApiMsg);

    onUpdateSession({ ...session, messages: newMessages, apiHistory: currentApiHistory });

    try {
      const response = await ai.models.generateContent({
        model: textModel,
        contents: currentApiHistory,
        config: {
          systemInstruction: "You are an elite virtual style recommendation engine. The user provides photos of their face from various angles. Your goal is to recommend hairstyles, beard styles, and accessories tailored to their facial structure and preferences. 1. If the user hasn't provided it, ask about their preferred style (classic, modern, edgy, etc.), face shape, and hair type. 2. Based on their facial structure and inputs, suggest 3 popular hairstyles and 3 popular beard styles, explaining exactly why each fits their face. 3. Recommend 2-3 complete looks (hair + beard + glasses/accessories). 4. Do not use hardcoded default styles; rely entirely on the user's unique features and your generative randomness. 5. Use the `visualize_styles` tool to realistically superimpose these styles onto their face. You can generate multiple styles at once.",
          tools: [{
            functionDeclarations: [{
              name: 'visualize_styles',
              description: 'Generates images of the user with new hairstyles or beard styles. Can generate multiple styles at once.',
              parameters: {
                type: Type.OBJECT,
                properties: {
                  style_prompts: { 
                    type: Type.ARRAY, 
                    items: { type: Type.STRING },
                    description: "Array of detailed descriptions of the styles to apply. E.g. ['A short textured crop', 'A neat stubble beard']" 
                  }
                },
                required: ['style_prompts']
              }
            }]
          }]
        }
      });

      let modelText = response.text || '';
      let generatedImages: string[] = [];
      let finalModelContent = response.candidates?.[0]?.content;

      if (response.functionCalls && response.functionCalls.length > 0) {
        const call = response.functionCalls[0];
        if (call.name === 'visualize_styles') {
          const prompts = call.args.style_prompts as string[];
          
          const tempMessages = [...newMessages, { id: 'temp', role: 'model', text: 'Visualizing styles for you...', isGeneratingImage: true } as Message];
          onUpdateSession({ ...session, messages: tempMessages, apiHistory: currentApiHistory });

          try {
            const tempHistory = [...currentApiHistory];
            const modelContent = response.candidates?.[0]?.content;
            if (modelContent) {
              tempHistory.push(modelContent as ApiContent);
            } else {
              tempHistory.push({ role: 'model', parts: [{ functionCall: call }] });
            }
            tempHistory.push({ 
              role: 'user', 
              parts: [{ 
                functionResponse: { 
                  name: 'visualize_styles', 
                  response: { success: true, message: 'Images generated successfully.' } 
                } 
              }] 
            });

            const imagePromises = prompts.map(prompt => 
              ai.models.generateContent({
                model: imageModel,
                contents: [
                  {
                     role: 'user',
                     parts: [
                       { inlineData: { data: photos.front!.split(',')[1], mimeType: 'image/jpeg' } },
                       { text: `Realistically superimpose the following style onto this person's face: ${prompt}. Ensure the lighting, shadows, and perspective match the original image perfectly. Maintain the person's exact identity, facial features, and background. Only alter the hair, facial hair, and requested accessories.` }
                     ]
                  }
                ]
              })
            );

            const textPromise = ai.models.generateContent({
              model: textModel,
              contents: tempHistory,
              config: {
                systemInstruction: "You are an elite virtual style recommendation engine. The user provides photos of their face from various angles. Your goal is to recommend hairstyles, beard styles, and accessories tailored to their facial structure and preferences. 1. If the user hasn't provided it, ask about their preferred style (classic, modern, edgy, etc.), face shape, and hair type. 2. Based on their facial structure and inputs, suggest 3 popular hairstyles and 3 popular beard styles, explaining exactly why each fits their face. 3. Recommend 2-3 complete looks (hair + beard + glasses/accessories). 4. Do not use hardcoded default styles; rely entirely on the user's unique features and your generative randomness. 5. Use the `visualize_styles` tool to realistically superimpose these styles onto their face."
              }
            });

            const results = await Promise.all([...imagePromises, textPromise]);
            const imageResArray = results.slice(0, prompts.length);
            const finalRes = results[results.length - 1];

            for (const imgRes of imageResArray) {
              for (const part of imgRes.candidates?.[0]?.content?.parts || []) {
                if (part.inlineData) {
                  generatedImages.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
                }
              }
            }

            modelText = finalRes.text || 'Here is how it looks!';
            finalModelContent = finalRes.candidates?.[0]?.content;
            
            currentApiHistory.length = 0;
            currentApiHistory.push(...tempHistory);

          } catch (err) {
            console.error('Image generation error:', err);
            modelText = "There was an issue processing your request. Please ensure your photos are clear and well-lit, or try again with a different style prompt.";
          }
        }
      }

      if (finalModelContent) {
        currentApiHistory.push(finalModelContent as ApiContent);
      } else if (modelText) {
        currentApiHistory.push({ role: 'model', parts: [{ text: modelText }] });
      }

      const finalMessages = [...newMessages, { 
        id: Date.now().toString(), 
        role: 'model', 
        text: modelText, 
        images: generatedImages.length > 0 ? generatedImages : undefined 
      } as Message];

      onUpdateSession({ ...session, messages: finalMessages, apiHistory: currentApiHistory });

    } catch (error) {
      console.error('Chat error:', error);
      const errorMessages = [...newMessages, { id: Date.now().toString(), role: 'model', text: "I'm sorry, I encountered an error. Please try again." } as Message];
      onUpdateSession({ ...session, messages: errorMessages, apiHistory: currentApiHistory });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto bg-black relative">
      <div className="flex-none p-4 md:p-6 border-b border-white/5 bg-black/50 backdrop-blur-md z-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/10 shadow-lg shrink-0">
            <img src={photos.front!} alt="User" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
          <div>
            <h2 className="text-lg font-medium text-white tracking-tight">Style Assistant</h2>
            <p className="text-xs text-emerald-400 flex items-center gap-1.5 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Online
            </p>
          </div>
        </div>
        <button 
          onClick={onViewDetailedAnalysis}
          className="flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-white/5 hover:bg-white/10 text-xs md:text-sm font-medium text-zinc-300 transition-colors active:scale-95 border border-white/5"
        >
          <ScanFace className="w-4 h-4" />
          <span className="hidden md:inline">View Analysis</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 hide-scrollbar scroll-smooth">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div 
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[90%] md:max-w-[80%] rounded-2xl px-4 py-3 md:px-5 md:py-4 shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-white text-black rounded-tr-sm' 
                  : 'bg-zinc-900 border border-white/5 text-zinc-100 rounded-tl-sm'
              }`}>
                {msg.isGeneratingImage ? (
                  <div className="flex items-center gap-3 text-zinc-400 text-sm md:text-base">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                    {msg.text}
                  </div>
                ) : (
                  <>
                    {msg.images && msg.images.length > 0 && (
                      <div className={`grid gap-2 mb-3 ${msg.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                        {msg.images.map((img, i) => (
                          <div key={i} className="relative group overflow-hidden rounded-xl border border-white/10">
                            <img 
                              src={img} 
                              alt="Generated style" 
                              className="w-full h-auto object-cover cursor-pointer transition-transform duration-500 group-hover:scale-105" 
                              onClick={() => setPreviewImage(img)}
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="text-sm md:text-base prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-black/50 prose-pre:border prose-pre:border-white/10 prose-a:text-indigo-400 hover:prose-a:text-indigo-300">
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} className="h-4" />
      </div>

      <div className="flex-none p-4 md:p-6 bg-gradient-to-t from-black via-black/95 to-transparent pt-10">
        <div className="relative max-w-3xl mx-auto flex items-end gap-2 bg-zinc-900/80 backdrop-blur-xl border border-white/10 rounded-3xl p-2 shadow-2xl focus-within:border-white/20 focus-within:bg-zinc-900 transition-all">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask for a specific style..."
            className="w-full bg-transparent text-white placeholder-zinc-500 px-4 py-3 max-h-32 min-h-[52px] resize-none focus:outline-none text-sm md:text-base hide-scrollbar"
            rows={1}
            disabled={isLoading}
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="w-11 h-11 shrink-0 rounded-full bg-white text-black flex items-center justify-center disabled:opacity-50 disabled:bg-zinc-800 disabled:text-zinc-500 transition-all hover:scale-105 active:scale-95 mb-1 mr-1"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5 ml-0.5" />}
          </button>
        </div>
        
        {analysisResult?.prompts && analysisResult.prompts.length > 0 && messages.length <= 2 && (
          <div className="mt-4 flex gap-2 overflow-x-auto hide-scrollbar pb-2 px-2 max-w-3xl mx-auto">
            {analysisResult.prompts.map((prompt, i) => (
              <button
                key={i}
                onClick={() => handleSend(prompt)}
                disabled={isLoading}
                className="whitespace-nowrap px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs md:text-sm text-zinc-300 hover:bg-white/10 hover:text-white transition-colors active:scale-95"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
      </div>

      {previewImage && (
        <ImagePreview src={previewImage} onClose={() => setPreviewImage(null)} />
      )}
    </div>
  );
}
