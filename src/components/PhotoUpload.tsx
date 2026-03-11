import React, { useRef, useState } from 'react';
import { Camera, Plus, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { UserPhotos } from '../types';
import { processImage } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  photos: UserPhotos;
  setPhotos: React.Dispatch<React.SetStateAction<UserPhotos>>;
  onAnalyze: () => void;
}

export function PhotoUpload({ photos, setPhotos, onAnalyze }: Props) {
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, angle: keyof UserPhotos) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setError(null);
    try {
      if (files.length > 1) {
        // Handle multiple files
        const angles: (keyof UserPhotos)[] = ['front', 'left', 'right'];
        const newPhotos = { ...photos };
        
        for (let i = 0; i < Math.min(files.length, 3); i++) {
          const base64 = await processImage(files[i]);
          newPhotos[angles[i]] = base64;
        }
        setPhotos(newPhotos);
      } else {
        // Handle single file
        const base64 = await processImage(files[0]);
        setPhotos(prev => ({ ...prev, [angle]: base64 }));
      }
    } catch (err) {
      console.error('Failed to process image', err);
      setError("Failed to process image. Please ensure it's a valid photo format (JPG/PNG) and try again.");
    }
  };

  const UploadBox = ({ angle, label, desc }: { angle: keyof UserPhotos, label: string, desc: string }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const hasPhoto = !!photos[angle];

    return (
      <motion.div 
        whileTap={{ scale: 0.98 }}
        className="flex flex-col h-full w-full"
      >
        <div 
          onClick={() => fileInputRef.current?.click()}
          className={`relative flex-1 flex flex-col items-center justify-center rounded-2xl border transition-all cursor-pointer overflow-hidden group shadow-lg
            ${hasPhoto ? 'border-white/20 bg-white/5' : 'border-white/10 hover:border-white/30 bg-white/5 hover:bg-white/10'}`}
        >
          {hasPhoto ? (
            <>
              <img src={photos[angle]!} alt={label} className="absolute inset-0 w-full h-full object-cover" referrerPolicy="no-referrer" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm z-10">
                <Camera className="w-8 h-8 text-white" />
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 text-zinc-500 group-hover:text-zinc-300 transition-colors p-2 text-center z-10">
              <motion.div 
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/5 shadow-inner"
              >
                <Plus className="w-5 h-5 md:w-6 md:h-6" />
              </motion.div>
            </div>
          )}
          
          {/* Label overlay at bottom */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent pt-6 pb-2 px-2 text-center z-20">
            <div className="text-[13px] md:text-[15px] font-medium text-white drop-shadow-md">{label}</div>
            <div className="text-[9px] md:text-[10px] text-zinc-300 uppercase tracking-widest mt-0.5 drop-shadow-md">{desc}</div>
          </div>

          <input 
            type="file" 
            accept="image/*" 
            multiple
            className="hidden" 
            ref={fileInputRef}
            onChange={(e) => handleFileChange(e, angle)}
          />
        </div>
      </motion.div>
    );
  };

  return (
    <div className="flex flex-col h-full w-full max-w-md mx-auto p-4 lg:p-6 gap-4">
      
      {/* Header */}
      <div className="flex-none text-center space-y-1 pt-2">
        <motion.h2 
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-semibold text-white tracking-tight"
        >
          Build your profile
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="text-sm text-zinc-400"
        >
          Upload clear photos for your 3D canvas.
        </motion.p>
      </div>

      {/* Privacy Banner */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }}
        className="flex-none bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 flex items-start gap-2"
      >
        <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
        <p className="text-xs text-indigo-200/80 leading-relaxed">
          <strong className="text-indigo-300 font-medium">Privacy First:</strong> Photos are processed securely and never stored.
        </p>
      </motion.div>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="flex-none bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-start gap-2 overflow-hidden"
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs text-red-200/90 leading-relaxed">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid Layout - Takes remaining space */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="flex-1 min-h-0 flex flex-col gap-3"
      >
        <div className="flex-[3] min-h-0 relative">
          <UploadBox angle="front" label="Front Face" desc="Required" />
        </div>
        
        <div className="flex-[2] min-h-0 flex gap-3">
          <div className="flex-1 min-h-0 relative">
            <UploadBox angle="left" label="Left Profile" desc="Optional" />
          </div>
          <div className="flex-1 min-h-0 relative">
            <UploadBox angle="right" label="Right Profile" desc="Optional" />
          </div>
        </div>
      </motion.div>

      {/* Bottom CTA */}
      <div className="flex-none pt-2 pb-2">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onAnalyze}
          disabled={!photos.front}
          className="group relative flex items-center justify-center gap-3 w-full min-h-[56px] bg-white text-black rounded-full font-semibold text-[17px] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_0_30px_rgba(255,255,255,0.15)]"
        >
          <span>Analyze Face Structure</span>
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </motion.button>
      </div>

    </div>
  );
}
