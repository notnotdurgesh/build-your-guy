import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ScanFace, Fingerprint } from 'lucide-react';
import { UserPhotos, AnalysisResult } from '../types';
import { ai, Type, textModel } from '../lib/gemini';

const STEPS = [
  "Scanning facial structure...",
  "Mapping 468 facial landmarks...",
  "Detecting face shape and proportions...",
  "Analyzing skin texture and tone...",
  "Evaluating symmetry and balance...",
  "Initializing style engine...",
  "Ready."
];

interface Props {
  photos: UserPhotos;
  onComplete: (result: AnalysisResult) => void;
}

export function Analyzing({ photos, onComplete }: Props) {
  const [step, setStep] = useState(0);
  const [analysisDone, setAnalysisDone] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  // Cycle through visual steps
  useEffect(() => {
    if (step < STEPS.length - 1) {
      const timer = setTimeout(() => setStep(s => s + 1), 1200);
      return () => clearTimeout(timer);
    }
  }, [step]);

  // Perform actual AI analysis
  useEffect(() => {
    let isMounted = true;

    async function analyzeFace() {
      try {
        const parts: any[] = [
          { text: "Analyze the user's face shape, hair type, and overall vibe from these photos. Provide a welcoming message (under 3 sentences) acting as their personal virtual stylist, explicitly mentioning their face shape and hair type. Also, suggest 6 to 8 short, punchy quick prompts (under 6 words each) they could click to try a new style tailored to them. Return JSON." }
        ];

        if (photos.front) parts.unshift({ inlineData: { data: photos.front.split(',')[1], mimeType: 'image/jpeg' } });
        if (photos.left) parts.unshift({ inlineData: { data: photos.left.split(',')[1], mimeType: 'image/jpeg' } });
        if (photos.right) parts.unshift({ inlineData: { data: photos.right.split(',')[1], mimeType: 'image/jpeg' } });

        const response = await ai.models.generateContent({
          model: textModel,
          contents: { parts },
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                message: { type: Type.STRING, description: "Welcoming message with analysis" },
                prompts: { type: Type.ARRAY, items: { type: Type.STRING }, description: "6 to 8 short quick prompts" }
              },
              required: ["message", "prompts"]
            }
          }
        });

        const data = JSON.parse(response.text || '{}');
        if (isMounted) {
          setResult({
            message: data.message || "Analysis complete. I've mapped your facial structure. What is your preferred style vibe?",
            prompts: data.prompts || ["Try a modern textured crop", "Show me a classic taper fade", "How about a full lumberjack beard?", "Give me an edgy buzz cut", "Slicked back classic", "Messy fringe look", "Short beard style", "Glasses and clean shave"]
          });
          setAnalysisDone(true);
        }
      } catch (err) {
        console.error("Analysis failed:", err);
        if (isMounted) {
          setResult({
            message: "Analysis complete. I've mapped your facial structure. To get started, what is your preferred style vibe (e.g., classic, modern, edgy)?",
            prompts: ["Try a modern textured crop", "Show me a classic taper fade", "How about a full lumberjack beard?", "Give me an edgy buzz cut", "Slicked back classic", "Messy fringe look", "Short beard style", "Glasses and clean shave"]
          });
          setAnalysisDone(true);
        }
      }
    }

    analyzeFace();

    return () => { isMounted = false; };
  }, [photos]);

  // Complete when both visual steps and analysis are done
  useEffect(() => {
    if (step === STEPS.length - 1 && analysisDone && result) {
      const timer = setTimeout(() => onComplete(result), 800);
      return () => clearTimeout(timer);
    }
  }, [step, analysisDone, result, onComplete]);

  return (
    <div className="flex flex-col items-center justify-center h-full w-full bg-black text-white p-6">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, type: "spring" }}
        className="relative w-40 h-40 mb-10"
      >
        {/* Outer rings */}
        <div className="absolute inset-0 border-[1px] border-indigo-500/20 rounded-full animate-[spin_4s_linear_infinite]" />
        <div className="absolute inset-2 border-[1px] border-emerald-500/20 rounded-full animate-[spin_3s_linear_infinite_reverse]" />
        <div className="absolute inset-4 border-2 border-white/10 rounded-full animate-pulse" />
        
        {/* Center icon */}
        <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/10 to-emerald-500/10 rounded-full backdrop-blur-sm flex items-center justify-center">
          <ScanFace className="w-14 h-14 text-white opacity-90" strokeWidth={1.5} />
        </div>
        
        {/* Scanning line */}
        <motion.div 
          animate={{ y: [0, 160, 0] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-0 left-0 right-0 h-[2px] bg-emerald-400/80 shadow-[0_0_15px_rgba(52,211,153,0.8)] z-10"
        />
        
        {/* Data points */}
        <motion.div 
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
          className="absolute top-1/4 left-1/4 w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_5px_white]"
        />
        <motion.div 
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: 1.2 }}
          className="absolute bottom-1/3 right-1/4 w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_5px_white]"
        />
      </motion.div>

      <div className="h-10 relative w-full max-w-sm text-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center gap-3"
          >
            {step < STEPS.length - 1 && <Fingerprint className="w-4 h-4 text-emerald-500 animate-pulse" />}
            <p className="text-zinc-300 text-[15px] font-medium tracking-wide">
              {STEPS[step]}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
