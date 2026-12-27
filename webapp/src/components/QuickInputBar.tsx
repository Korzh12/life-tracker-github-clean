import React, { useState } from 'react';
import { Droplets, Mic, Moon, Send, Sun, Dumbbell, Sparkles } from 'lucide-react';

interface QuickInputBarProps {
  onSubmitText: (text: string) => void;
  onQuickWater: (ml: number) => void;
  onOpenSleep: () => void;
  onOpenWake: () => void;
  onQuickNavigate: (section: 'workouts' | 'skills') => void;
}

export const QuickInputBar: React.FC<QuickInputBarProps> = ({
  onSubmitText,
  onQuickWater,
  onOpenSleep,
  onOpenWake,
  onQuickNavigate,
}) => {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSubmitText(trimmed);
    setText('');
  };

  const handleVoice = () => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setText('Выпил пол-литра воды и сделал раскрытие тазобедренного сустава 15 минут');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'ru-RU';
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) setText(transcript);
        setListening(false);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const btnClass =
    'flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-medium bg-[#111622] hover:bg-[#171f30] border border-slate-800 hover:border-slate-600 text-slate-200 transition cursor-pointer active:scale-[0.98] whitespace-nowrap';

  return (
    <div className="w-full max-w-[540px] mx-auto space-y-2.5">
      {/* Uniform 3x2 / 6-col action bar (never wraps unevenly) */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        <button type="button" onClick={() => onQuickWater(250)} className={btnClass}>
          <Droplets className="w-3.5 h-3.5 text-sky-400 shrink-0" strokeWidth={1.75} />
          +250 мл
        </button>
        <button type="button" onClick={() => onQuickWater(500)} className={btnClass}>
          <Droplets className="w-3.5 h-3.5 text-sky-300 shrink-0" strokeWidth={1.75} />
          +500 мл
        </button>
        <button type="button" onClick={() => onQuickNavigate('workouts')} className={btnClass}>
          <Dumbbell className="w-3.5 h-3.5 text-orange-400 shrink-0" strokeWidth={1.75} />
          Треня
        </button>
        <button type="button" onClick={() => onQuickNavigate('skills')} className={btnClass}>
          <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" strokeWidth={1.75} />
          Скилл
        </button>
        <button type="button" onClick={onOpenSleep} className={btnClass}>
          <Moon className="w-3.5 h-3.5 text-indigo-400 shrink-0" strokeWidth={1.75} />
          Сон
        </button>
        <button type="button" onClick={onOpenWake} className={btnClass}>
          <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" strokeWidth={1.75} />
          Подъём
        </button>
      </div>

      {/* Free-text smart input */}
      <form onSubmit={handleSend} className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="200 г тыквы, 150 г селёдки | Жим 80x8 | стресс 60..."
            className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-[#0d121c] border border-slate-800 focus:border-blue-500/70 focus:outline-none text-xs sm:text-[13px] text-slate-100 placeholder:text-slate-500 transition"
          />
          <button
            type="button"
            onClick={handleVoice}
            title="Голосовой ввод"
            className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md transition cursor-pointer ${
              listening
                ? 'bg-rose-500/20 text-rose-400 animate-pulse'
                : 'text-slate-500 hover:text-slate-200'
            }`}
          >
            <Mic className="w-4 h-4" strokeWidth={1.7} />
          </button>
        </div>
        <button
          type="submit"
          className="shrink-0 w-10 h-10 rounded-lg bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center transition active:scale-[0.97] cursor-pointer"
          title="Отправить"
        >
          <Send className="w-4 h-4" strokeWidth={1.8} />
        </button>
      </form>
    </div>
  );
};
