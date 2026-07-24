import React, { useState } from 'react';
import { X, Sparkles, Wand2, RefreshCw, CheckCircle2 } from 'lucide-react';
import { BotConfig } from '../types/bot';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyGeneratedConfig: (generated: Partial<BotConfig>) => void;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  onApplyGeneratedConfig,
}) => {
  const [promptInput, setPromptInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedData, setGeneratedData] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const samplePrompts = [
    'یک ربات پشتیبانی مشتریان برای فروشگاه اینترنتی پوشاک با لیست قیمت، خریدهای قبلی و سوالات متداول',
    'یک ربات دستیار برنامه‌نویس و کدنویسی پایتون و ری‌اکت به زبان فارسی',
    'یک ربات رزرو آنلاین نوبت برای مطب پزشکی همراه با آدرس و لیست پزشکان',
    'یک ربات یادگیری زبان انگلیسی با کوویزهای روزانه و تلفظ کلمات',
  ];

  const handleGenerate = async () => {
    if (!promptInput.trim()) return;
    setIsGenerating(true);
    setErrorMsg('');
    setGeneratedData(null);

    try {
      const res = await fetch('/api/ai/generate-commands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userRequirement: promptInput.trim() }),
      });

      const data = await res.json();
      if (data.ok && data.data) {
        setGeneratedData(data.data);
      } else {
        setErrorMsg(data.error || 'خطا در ساخت سناریو توسط هوش مصنوعی.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'خطا در ارتباط با سرور.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    if (!generatedData) return;

    const formattedCommands = (generatedData.commands || []).map((c: any, index: number) => ({
      id: 'cmd-ai-' + Date.now() + '-' + index,
      command: c.command.startsWith('/') ? c.command : `/${c.command}`,
      description: c.description || 'دستور هوشمند',
      responseType: 'text' as const,
      responseText: c.responseText || 'پاسخ سناریو',
      enabled: true,
    }));

    const formattedKeywords = (generatedData.keywordRules || []).map((k: any, index: number) => ({
      id: 'kw-ai-' + Date.now() + '-' + index,
      keywords: Array.isArray(k.keywords) ? k.keywords : [k.keywords],
      matchType: 'contains' as const,
      responseType: 'text' as const,
      responseText: k.responseText || 'پاسخ',
      enabled: true,
    }));

    onApplyGeneratedConfig({
      name: generatedData.botName || 'ربات هوشمند',
      aiSystemPrompt: generatedData.aiSystemPrompt || 'شما یک دستیار هوشمند هستید.',
      commands: formattedCommands,
      keywordRules: formattedKeywords,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn" dir="rtl">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative space-y-5">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">ساخت هوشمند سناریو ربات با AI</h3>
            <p className="text-xs text-slate-400">نوع ربات مورد نیاز خود را توصیف کنید تا تمام دستورات و پرومپت خودکار ساخته شوند</p>
          </div>
        </div>

        {/* Input */}
        <div className="space-y-3">
          <textarea
            rows={3}
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="مثال: یک ربات پشتیبانی برای یک آکادمی آموزشی برنامه‌نویسی با دستورات دوره، قیمت، نمونه کارها..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-purple-500 leading-relaxed"
          />

          {/* Sample Prompts Chips */}
          <div className="space-y-1.5">
            <span className="text-[11px] text-slate-400 block">نمونه‌های پیشنهادی برای ایده:</span>
            <div className="flex flex-wrap gap-1.5">
              {samplePrompts.map((sp, idx) => (
                <button
                  key={idx}
                  onClick={() => setPromptInput(sp)}
                  className="bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-purple-500/40 text-slate-300 text-[11px] px-2.5 py-1 rounded-lg text-right transition-all cursor-pointer"
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={isGenerating || !promptInput.trim()}
          className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-md"
        >
          {isGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
          تولید ساختار و دستورات ربات با AI
        </button>

        {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}

        {/* Preview Generated Result */}
        {generatedData && (
          <div className="bg-slate-950 border border-purple-500/30 rounded-xl p-4 space-y-3 text-xs animate-fadeIn">
            <h4 className="font-bold text-purple-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              سناریوی پیشنهادی تولید شد!
            </h4>
            <div className="space-y-1 text-slate-300">
              <p>
                <strong className="text-slate-400">نام ربات:</strong> {generatedData.botName}
              </p>
              <p>
                <strong className="text-slate-400">تعداد دستورات:</strong> {generatedData.commands?.length || 0} دستور
              </p>
              <p>
                <strong className="text-slate-400">قوانین کلمات کلیدی:</strong> {generatedData.keywordRules?.length || 0} قانون
              </p>
            </div>

            <button
              onClick={handleApply}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 rounded-xl transition-colors cursor-pointer"
            >
              اعمال این سناریو روی ربات
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
