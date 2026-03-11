import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Camera, Sparkles, UserCircle } from 'lucide-react';

interface Props {
  onComplete: () => void;
}

export function Onboarding({ onComplete }: Props) {
  const [step, setStep] = useState(0);

  const steps = [
    {
      icon: <Sparkles className="w-10 h-10 text-indigo-400" />,
      title: "Welcome to StyleVision",
      desc: "Your elite virtual style recommendation engine. Discover hairstyles, beards, and accessories tailored to your unique facial structure."
    },
    {
      icon: <Camera className="w-10 h-10 text-emerald-400" />,
      title: "Upload Clear Photos",
      desc: "For the best results, upload well-lit photos of your front face and side profiles. Look straight ahead with a neutral expression."
    },
    {
      icon: <UserCircle className="w-10 h-10 text-blue-400" />,
      title: "Get Personalized Styles",
      desc: "Chat with your AI stylist to generate realistic, personalized looks superimposed directly onto your photos."
    }
  ];

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-md mx-auto p-6 justify-center relative bg-black">
      <button 
        onClick={onComplete} 
        className="absolute top-6 right-6 text-sm font-medium text-zinc-500 hover:text-white transition-colors z-10"
      >
        Skip
      </button>
      
      <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="flex flex-col items-center space-y-8 w-full"
          >
            <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center border border-white/10 shadow-2xl relative">
              <div className="absolute inset-0 rounded-full bg-white/5 animate-ping opacity-20" />
              {steps[step].icon}
            </div>
            <div className="space-y-4 px-4">
              <h2 className="text-2xl font-bold text-white tracking-tight">{steps[step].title}</h2>
              <p className="text-zinc-400 text-[15px] leading-relaxed max-w-[280px] mx-auto">
                {steps[step].desc}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex-none pb-8 space-y-8">
        <div className="flex justify-center gap-2">
          {steps.map((_, i) => (
            <div 
              key={i} 
              className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-white' : 'w-2 bg-white/20'}`} 
            />
          ))}
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleNext}
          className="w-full py-4 bg-white text-black rounded-full font-semibold text-[16px] flex items-center justify-center gap-2 shadow-[0_0_30px_rgba(255,255,255,0.15)] transition-all"
        >
          {step === steps.length - 1 ? "Get Started" : "Next"}
          <ArrowRight className="w-5 h-5" />
        </motion.button>
      </div>
    </div>
  );
}
