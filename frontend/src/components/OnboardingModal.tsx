import { useState } from 'react';
import { Wallet, Sparkles, ShieldCheck, ChevronRight, X } from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function OnboardingModal({ isOpen, onClose }: OnboardingModalProps) {
  const [step, setStep] = useState(1);

  if (!isOpen) return null;

  const stepsData = [
    {
      title: 'Connect Wallet',
      desc: 'Link your Polkadot.js or developer wallet extension to import account credentials safely. Private keys stay in your browser and are never transmitted.',
      icon: <Wallet size={32} className="text-emerald-400" />,
    },
    {
      title: 'Type Commands in Plain English',
      desc: 'Type natural language blockchain actions like "send 10 POT to Alice" or "stake 50 POT". The copilot parses your intent and drafts a structured JSON message.',
      icon: <Sparkles size={32} className="text-blue-400 animate-pulse" />,
    },
    {
      title: 'Review & Authorize',
      desc: 'Inspect the compiled transaction blueprint and gas fees in the preview card. Nothing ever submits or signs without your explicit approval click.',
      icon: <ShieldCheck size={32} className="text-purple-400" />,
    },
  ];

  const currentData = stepsData[step - 1];

  function handleNext() {
    if (step < 3) {
      setStep(step + 1);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl animate-slide-up flex flex-col items-center text-center relative overflow-hidden">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-300 transition-colors"
          type="button"
          aria-label="Close tutorial"
        >
          <X size={16} />
        </button>

        {/* Step Icon */}
        <div className="h-16 w-16 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-5 shadow-inner mt-2">
          {currentData.icon}
        </div>

        {/* Step Title & Desc */}
        <div className="space-y-2 mb-6">
          <span className="text-[9px] uppercase font-extrabold tracking-widest text-emerald-400">Step {step} of 3</span>
          <h2 className="text-lg font-bold text-zinc-100">{currentData.title}</h2>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-sm mx-auto">{currentData.desc}</p>
        </div>

        {/* Indicator dots */}
        <div className="flex gap-1.5 mb-6">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                s === step ? 'w-5 bg-emerald-500' : 'w-1.5 bg-zinc-800'
              }`}
            ></div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 w-full border-t border-zinc-900 pt-4 mt-auto text-xs font-semibold">
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-300 transition-colors py-2 px-3"
            type="button"
          >
            Skip Tutorial
          </button>
          
          <button
            onClick={handleNext}
            className="ml-auto inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 px-4 py-2 font-bold transition-all duration-200 active:scale-[0.98]"
            type="button"
          >
            {step === 3 ? 'Get Started' : 'Next'}
            {step < 3 && <ChevronRight size={13} />}
          </button>
        </div>
      </div>
    </div>
  );
}
