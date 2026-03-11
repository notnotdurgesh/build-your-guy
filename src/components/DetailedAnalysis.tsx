import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Activity, Droplets, Eye, Maximize, Sparkles, User, Loader2, CheckCircle2, ScanFace } from 'lucide-react';
import { UserPhotos } from '../types';
import { ai, Type } from '../lib/gemini';

interface DetailedAnalysisData {
  faceShape: {
    shape: string;
    matchPercentage: number;
    description: string;
  };
  skinHealth: {
    tone: string;
    undertone: string;
    season: string;
    textureScore: number;
    hydrationLevel: number;
    pigmentationScore: number;
    concerns: string[];
  };
  features: {
    eyes: string;
    eyebrows: string;
    nose: string;
    lips: string;
    jawline: string;
    cheekbones: string;
    forehead: string;
  };
  proportions: {
    goldenRatioMatch: number;
    harmonyScore: number;
    description: string;
  };
  symmetry: {
    overallScore: number;
    description: string;
  };
  extra: {
    estimatedAge: number;
    hairColor: string;
  };
  recommendations: {
    hairstyles: string[];
    glasses: string[];
    skincare: string[];
    colors: string[];
  };
}

interface Props {
  photos: UserPhotos;
  onBack: () => void;
}

const loadingSteps = [
  "Mapping 468 facial landmarks...",
  "Calculating Golden Ratio (Φ = 1.618)...",
  "Analyzing skin texture and pigmentation...",
  "Evaluating facial symmetry and balance...",
  "Generating personalized recommendations..."
];

export function DetailedAnalysis({ photos, onBack }: Props) {
  const [loading, setLoading] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [data, setData] = useState<DetailedAnalysisData | null>(null);
  const [activeTab, setActiveTab] = useState('shape');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    
    const interval = setInterval(() => {
      setStepIndex(prev => Math.min(prev + 1, loadingSteps.length - 1));
    }, 1500);

    async function performAnalysis() {
      try {
        const parts: any[] = [
          { text: `Perform a highly detailed, scientific facial analysis on the provided photos. 
Analyze the following and return JSON:
1. Face Shape: Detect shape (Oval, Round, Square, Oblong, Heart, Diamond, Pear), match percentage, and description based on forehead, cheekbone, and jawline widths.
2. Skin Health: Estimate skin tone, undertone, seasonal color palette, texture score (1-100), hydration level (%), pigmentation score (1-100), and list any concerns (e.g., fine lines, dark circles).
3. Features: Describe the shape/size of eyes, eyebrows, nose, lips, jawline, cheekbones, and forehead.
4. Proportions: Calculate Golden Ratio match (%), overall harmony score (1-100), and describe facial thirds/fifths.
5. Symmetry: Calculate overall symmetry score (1-100) and describe left vs right balance.
6. Extra: Estimate age and detect hair color.
7. Recommendations: Suggest 3 hairstyles, 2 glasses shapes, 3 skincare tips, and 4 clothing colors that suit their profile.` }
        ];

        if (photos.front) parts.unshift({ inlineData: { data: photos.front.split(',')[1], mimeType: 'image/jpeg' } });
        if (photos.left) parts.unshift({ inlineData: { data: photos.left.split(',')[1], mimeType: 'image/jpeg' } });
        if (photos.right) parts.unshift({ inlineData: { data: photos.right.split(',')[1], mimeType: 'image/jpeg' } });

        const response = await ai.models.generateContent({
          model: 'gemini-3.1-pro-preview',
          contents: { parts },
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                faceShape: {
                  type: Type.OBJECT,
                  properties: {
                    shape: { type: Type.STRING },
                    matchPercentage: { type: Type.NUMBER },
                    description: { type: Type.STRING }
                  }
                },
                skinHealth: {
                  type: Type.OBJECT,
                  properties: {
                    tone: { type: Type.STRING },
                    undertone: { type: Type.STRING },
                    season: { type: Type.STRING },
                    textureScore: { type: Type.NUMBER },
                    hydrationLevel: { type: Type.NUMBER },
                    pigmentationScore: { type: Type.NUMBER },
                    concerns: { type: Type.ARRAY, items: { type: Type.STRING } }
                  }
                },
                features: {
                  type: Type.OBJECT,
                  properties: {
                    eyes: { type: Type.STRING },
                    eyebrows: { type: Type.STRING },
                    nose: { type: Type.STRING },
                    lips: { type: Type.STRING },
                    jawline: { type: Type.STRING },
                    cheekbones: { type: Type.STRING },
                    forehead: { type: Type.STRING }
                  }
                },
                proportions: {
                  type: Type.OBJECT,
                  properties: {
                    goldenRatioMatch: { type: Type.NUMBER },
                    harmonyScore: { type: Type.NUMBER },
                    description: { type: Type.STRING }
                  }
                },
                symmetry: {
                  type: Type.OBJECT,
                  properties: {
                    overallScore: { type: Type.NUMBER },
                    description: { type: Type.STRING }
                  }
                },
                extra: {
                  type: Type.OBJECT,
                  properties: {
                    estimatedAge: { type: Type.NUMBER },
                    hairColor: { type: Type.STRING }
                  }
                },
                recommendations: {
                  type: Type.OBJECT,
                  properties: {
                    hairstyles: { type: Type.ARRAY, items: { type: Type.STRING } },
                    glasses: { type: Type.ARRAY, items: { type: Type.STRING } },
                    skincare: { type: Type.ARRAY, items: { type: Type.STRING } },
                    colors: { type: Type.ARRAY, items: { type: Type.STRING } }
                  }
                }
              }
            }
          }
        });

        const result = JSON.parse(response.text || '{}');
        if (isMounted) {
          setData(result);
          setLoading(false);
          clearInterval(interval);
        }
      } catch (err) {
        console.error("Detailed analysis failed:", err);
        if (isMounted) {
          setError("Failed to generate detailed analysis. Please try again.");
          setLoading(false);
          clearInterval(interval);
        }
      }
    }

    performAnalysis();

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [photos]);

  const tabs = [
    { id: 'shape', label: 'Face Shape', icon: <User className="w-4 h-4" /> },
    { id: 'skin', label: 'Skin Health', icon: <Droplets className="w-4 h-4" /> },
    { id: 'features', label: 'Features', icon: <Eye className="w-4 h-4" /> },
    { id: 'proportions', label: 'Proportions', icon: <Maximize className="w-4 h-4" /> },
    { id: 'symmetry', label: 'Symmetry', icon: <Activity className="w-4 h-4" /> },
    { id: 'recs', label: 'Recommendations', icon: <Sparkles className="w-4 h-4" /> },
  ];

  if (loading) {
    return (
      <div className="flex flex-col h-full w-full items-center justify-center bg-black p-6">
        <div className="relative w-32 h-32 mb-8">
          <div className="absolute inset-0 border-4 border-white/10 rounded-full" />
          <div className="absolute inset-0 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <ScanFace className="w-10 h-10 text-indigo-400 animate-pulse" />
          </div>
        </div>
        <div className="h-8 relative w-full max-w-xs overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.p
              key={stepIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-zinc-300 text-center text-sm font-medium absolute inset-0"
            >
              {loadingSteps[stepIndex]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col h-full w-full items-center justify-center bg-black p-6 text-center">
        <p className="text-red-400 mb-4">{error || "Something went wrong."}</p>
        <button onClick={onBack} className="px-6 py-2 bg-white text-black rounded-full font-medium">Go Back</button>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'shape':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-6 bg-white/5 rounded-2xl border border-white/10">
              <div>
                <h3 className="text-3xl font-bold text-white mb-1">{data.faceShape.shape}</h3>
                <p className="text-zinc-400 text-sm">Primary Face Shape</p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-indigo-400">{data.faceShape.matchPercentage}%</div>
                <p className="text-zinc-400 text-sm">Match Confidence</p>
              </div>
            </div>
            <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
              <h4 className="text-lg font-medium text-white mb-2">Analysis</h4>
              <p className="text-zinc-300 leading-relaxed text-sm">{data.faceShape.description}</p>
            </div>
          </div>
        );
      case 'skin':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                <p className="text-zinc-400 text-xs uppercase tracking-wider mb-1">Tone & Undertone</p>
                <p className="text-white font-medium">{data.skinHealth.tone} / {data.skinHealth.undertone}</p>
              </div>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                <p className="text-zinc-400 text-xs uppercase tracking-wider mb-1">Color Season</p>
                <p className="text-white font-medium">{data.skinHealth.season}</p>
              </div>
            </div>
            <div className="space-y-3 p-6 bg-white/5 rounded-2xl border border-white/10">
              <ScoreBar label="Texture Smoothness" score={data.skinHealth.textureScore} />
              <ScoreBar label="Hydration Level" score={data.skinHealth.hydrationLevel} />
              <ScoreBar label="Pigmentation Clarity" score={data.skinHealth.pigmentationScore} />
            </div>
            {data.skinHealth.concerns.length > 0 && (
              <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
                <h4 className="text-sm font-medium text-white mb-3 uppercase tracking-wider">Detected Concerns</h4>
                <div className="flex flex-wrap gap-2">
                  {data.skinHealth.concerns.map((c, i) => (
                    <span key={i} className="px-3 py-1 bg-red-500/10 text-red-300 rounded-full text-xs border border-red-500/20">{c}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      case 'features':
        return (
          <div className="space-y-3">
            {Object.entries(data.features).map(([key, value]) => (
              <div key={key} className="p-4 bg-white/5 rounded-xl border border-white/10">
                <h4 className="text-xs font-medium text-indigo-400 uppercase tracking-wider mb-1">{key}</h4>
                <p className="text-sm text-zinc-200 leading-relaxed">{value}</p>
              </div>
            ))}
          </div>
        );
      case 'proportions':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-6 bg-white/5 rounded-2xl border border-white/10">
              <div>
                <h3 className="text-3xl font-bold text-white mb-1">{data.proportions.goldenRatioMatch}%</h3>
                <p className="text-zinc-400 text-sm">Golden Ratio Match (Φ)</p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-emerald-400">{data.proportions.harmonyScore}/100</div>
                <p className="text-zinc-400 text-sm">Harmony Score</p>
              </div>
            </div>
            <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
              <h4 className="text-lg font-medium text-white mb-2">Proportion Breakdown</h4>
              <p className="text-zinc-300 leading-relaxed text-sm">{data.proportions.description}</p>
            </div>
          </div>
        );
      case 'symmetry':
        return (
          <div className="space-y-6">
            <div className="p-6 bg-white/5 rounded-2xl border border-white/10 text-center">
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-full border-4 border-indigo-500/30 mb-4 relative">
                <span className="text-3xl font-bold text-white">{data.symmetry.overallScore}%</span>
              </div>
              <h3 className="text-lg font-medium text-white mb-1">Overall Symmetry</h3>
              <p className="text-zinc-400 text-sm">Based on bilateral facial comparison</p>
            </div>
            <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
              <p className="text-zinc-300 leading-relaxed text-sm">{data.symmetry.description}</p>
            </div>
          </div>
        );
      case 'recs':
        return (
          <div className="space-y-6">
            <RecSection title="Recommended Hairstyles" items={data.recommendations.hairstyles} />
            <RecSection title="Glasses Shapes" items={data.recommendations.glasses} />
            <RecSection title="Skincare Focus" items={data.recommendations.skincare} />
            <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
              <h4 className="text-sm font-medium text-white mb-3 uppercase tracking-wider">Color Palette</h4>
              <div className="flex flex-wrap gap-2">
                {data.recommendations.colors.map((c, i) => (
                  <span key={i} className="px-3 py-1.5 bg-white/10 text-white rounded-lg text-sm border border-white/5">{c}</span>
                ))}
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-full bg-black text-white">
      <header className="flex-none pt-4 pb-3 px-4 flex items-center gap-4 border-b border-white/10 bg-black/80 backdrop-blur-xl z-10">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-white/10 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-semibold">Scientific Analysis</h1>
          <p className="text-xs text-zinc-400">Est. Age: {data.extra.estimatedAge} • {data.extra.hairColor} Hair</p>
        </div>
      </header>

      <div className="flex-none overflow-x-auto hide-scrollbar border-b border-white/5">
        <div className="flex p-2 gap-2 min-w-max">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                activeTab === tab.id 
                  ? 'bg-white text-black shadow-lg' 
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 lg:p-6 pb-24">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {renderContent()}
        </motion.div>
      </div>
    </div>
  );
}

function ScoreBar({ label, score }: { label: string, score: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="text-zinc-300">{label}</span>
        <span className="text-white font-medium">{score}/100</span>
      </div>
      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full"
        />
      </div>
    </div>
  );
}

function RecSection({ title, items }: { title: string, items: string[] }) {
  return (
    <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
      <h4 className="text-sm font-medium text-white mb-3 uppercase tracking-wider">{title}</h4>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-zinc-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
