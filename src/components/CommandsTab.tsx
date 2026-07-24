import React, { useState } from 'react';
import { Plus, Trash2, Edit2, Zap, Sparkles, MessageSquare, Bot, Key, Check, PlusCircle, HelpCircle } from 'lucide-react';
import { BotCommand, BotConfig, InlineButton, KeywordRule } from '../types/bot';

interface CommandsTabProps {
  config: BotConfig;
  onUpdateConfig: (updated: Partial<BotConfig>) => void;
  onOpenAiGenerator: () => void;
}

export const CommandsTab: React.FC<CommandsTabProps> = ({
  config,
  onUpdateConfig,
  onOpenAiGenerator,
}) => {
  const [activeSection, setActiveSection] = useState<'commands' | 'keywords' | 'ai'>('commands');
  
  // New Command Form state
  const [editingCommand, setEditingCommand] = useState<BotCommand | null>(null);
  const [isAddingCmd, setIsAddingCmd] = useState(false);
  const [cmdName, setCmdName] = useState('');
  const [cmdDesc, setCmdDesc] = useState('');
  const [cmdText, setCmdText] = useState('');
  const [cmdButtons, setCmdButtons] = useState<InlineButton[][]>([]);

  // New Button Inputs
  const [btnText, setBtnText] = useState('');
  const [btnType, setBtnType] = useState<'url' | 'callback'>('callback');
  const [btnValue, setBtnValue] = useState('');

  // Keyword Rule state
  const [editingKeywordRule, setEditingKeywordRule] = useState<KeywordRule | null>(null);
  const [isAddingKw, setIsAddingKw] = useState(false);
  const [kwList, setKwList] = useState('');
  const [kwMatchType, setKwMatchType] = useState<'contains' | 'exact'>('contains');
  const [kwResponseText, setKwResponseText] = useState('');

  // 1. Command Handlers
  const handleSaveCommand = () => {
    if (!cmdName.trim()) return;
    const formattedCmd = cmdName.trim().startsWith('/') ? cmdName.trim() : `/${cmdName.trim()}`;

    const newCmd: BotCommand = {
      id: editingCommand ? editingCommand.id : 'cmd-' + Date.now(),
      command: formattedCmd,
      description: cmdDesc.trim() || 'توضیحات دستور',
      responseType: 'text',
      responseText: cmdText,
      buttons: cmdButtons,
      enabled: true,
    };

    let updatedCommands: BotCommand[];
    if (editingCommand) {
      updatedCommands = config.commands.map((c) => (c.id === editingCommand.id ? newCmd : c));
    } else {
      updatedCommands = [...config.commands, newCmd];
    }

    onUpdateConfig({ commands: updatedCommands });
    resetCmdForm();
  };

  const handleEditCommand = (cmd: BotCommand) => {
    setEditingCommand(cmd);
    setCmdName(cmd.command);
    setCmdDesc(cmd.description);
    setCmdText(cmd.responseText || '');
    setCmdButtons(cmd.buttons || []);
    setIsAddingCmd(true);
  };

  const handleDeleteCommand = (id: string) => {
    onUpdateConfig({
      commands: config.commands.filter((c) => c.id !== id),
    });
  };

  const handleToggleCommand = (id: string) => {
    onUpdateConfig({
      commands: config.commands.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)),
    });
  };

  const resetCmdForm = () => {
    setEditingCommand(null);
    setIsAddingCmd(false);
    setCmdName('');
    setCmdDesc('');
    setCmdText('');
    setCmdButtons([]);
    setBtnText('');
    setBtnValue('');
  };

  const handleAddInlineButton = () => {
    if (!btnText.trim() || !btnValue.trim()) return;
    const newBtn: InlineButton = {
      id: 'btn-' + Date.now(),
      text: btnText.trim(),
      type: btnType,
      value: btnValue.trim(),
    };

    // Add to first row or create row
    if (cmdButtons.length === 0) {
      setCmdButtons([[newBtn]]);
    } else {
      const lastRow = [...cmdButtons[cmdButtons.length - 1]];
      if (lastRow.length < 2) {
        lastRow.push(newBtn);
        setCmdButtons([...cmdButtons.slice(0, -1), lastRow]);
      } else {
        setCmdButtons([...cmdButtons, [newBtn]]);
      }
    }

    setBtnText('');
    setBtnValue('');
  };

  const handleDeleteInlineButton = (btnId: string) => {
    const newButtons = cmdButtons
      .map((row) => row.filter((b) => b.id !== btnId))
      .filter((row) => row.length > 0);
    setCmdButtons(newButtons);
  };

  // 2. Keyword Rule Handlers
  const handleSaveKeywordRule = () => {
    if (!kwList.trim() || !kwResponseText.trim()) return;
    const keywordsArray = kwList.split(',').map((k) => k.trim()).filter(Boolean);

    const newRule: KeywordRule = {
      id: editingKeywordRule ? editingKeywordRule.id : 'kw-' + Date.now(),
      keywords: keywordsArray,
      matchType: kwMatchType,
      responseType: 'text',
      responseText: kwResponseText,
      enabled: true,
    };

    let updatedRules: KeywordRule[];
    if (editingKeywordRule) {
      updatedRules = config.keywordRules.map((r) => (r.id === editingKeywordRule.id ? newRule : r));
    } else {
      updatedRules = [...config.keywordRules, newRule];
    }

    onUpdateConfig({ keywordRules: updatedRules });
    resetKwForm();
  };

  const handleEditKeywordRule = (rule: KeywordRule) => {
    setEditingKeywordRule(rule);
    setKwList(rule.keywords.join(', '));
    setKwMatchType(rule.matchType);
    setKwResponseText(rule.responseText || '');
    setIsAddingKw(true);
  };

  const handleDeleteKeywordRule = (id: string) => {
    onUpdateConfig({
      keywordRules: config.keywordRules.filter((r) => r.id !== id),
    });
  };

  const resetKwForm = () => {
    setEditingKeywordRule(null);
    setIsAddingKw(false);
    setKwList('');
    setKwResponseText('');
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Sub-Navigation & Quick Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSection('commands')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer ${
              activeSection === 'commands'
                ? 'bg-sky-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            دستورات ربات (/commands)
          </button>
          <button
            onClick={() => setActiveSection('keywords')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer ${
              activeSection === 'keywords'
                ? 'bg-sky-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            پاسخ‌های خودکار کلمات
          </button>
          <button
            onClick={() => setActiveSection('ai')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer ${
              activeSection === 'ai'
                ? 'bg-sky-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            تنظیمات هوش مصنوعی (Gemini)
          </button>
        </div>

        <button
          onClick={onOpenAiGenerator}
          className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs sm:text-sm font-medium px-4 py-2 rounded-xl transition-all shadow-md cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          تولید خودکار سناریو با AI
        </button>
      </div>

      {/* SECTION 1: BOT COMMANDS MANAGER */}
      {activeSection === 'commands' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Zap className="w-5 h-5 text-sky-400" />
                مدیریت دستورات ربات (Bot Commands)
              </h2>
              <p className="text-xs text-slate-400">دستوراتی که با کاراکتر / شروع می‌شوند مانند /start یا /help</p>
            </div>
            {!isAddingCmd && (
              <button
                onClick={() => {
                  resetCmdForm();
                  setIsAddingCmd(true);
                }}
                className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-white text-xs sm:text-sm font-medium px-4 py-2 rounded-xl transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                افزودن دستور جدید
              </button>
            )}
          </div>

          {/* New / Edit Command Modal or Form Box */}
          {isAddingCmd && (
            <div className="bg-slate-900 border border-sky-500/30 rounded-2xl p-5 space-y-4 shadow-xl animate-fadeIn">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <h3 className="text-sm font-bold text-sky-400">
                  {editingCommand ? 'ویرایش دستور' : 'افزودن دستور جدید'}
                </h3>
                <button onClick={resetCmdForm} className="text-slate-400 hover:text-white text-xs cursor-pointer">
                  انصراف
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    نام دستور (با / شروع شود)
                  </label>
                  <input
                    type="text"
                    value={cmdName}
                    onChange={(e) => setCmdName(e.target.value)}
                    placeholder="مثال: /services"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500 dir-ltr text-left font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    توضیحات کوتاه (در منوی تلگرام)
                  </label>
                  <input
                    type="text"
                    value={cmdDesc}
                    onChange={(e) => setCmdDesc(e.target.value)}
                    placeholder="مثال: مشاهده لیست خدمات ما"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  متن پاسخ ربات
                  <span className="text-[10px] text-slate-500 mr-2">
                    (می‌توانید از متغیرهای &#123;first_name&#125; و &#123;username&#125; استفاده کنید)
                  </span>
                </label>
                <textarea
                  rows={4}
                  value={cmdText}
                  onChange={(e) => setCmdText(e.target.value)}
                  placeholder="متنی که ربات در پاسخ به این دستور ارسال می‌کند..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-sky-500 leading-relaxed"
                />
              </div>

              {/* Inline Buttons Builder */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <PlusCircle className="w-4 h-4 text-sky-400" />
                  دکمه‌های شیشه‌ای زیر پیام (Inline Keyboards)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="عنوان دکمه (مثلا: تماس با ما)"
                    value={btnText}
                    onChange={(e) => setBtnText(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <select
                    value={btnType}
                    onChange={(e) => setBtnType(e.target.value as any)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
                  >
                    <option value="callback">Callback Data (عملیات داخلي)</option>
                    <option value="url">لینک وب‌سایت (URL)</option>
                  </select>
                  <input
                    type="text"
                    placeholder={btnType === 'url' ? 'https://example.com' : 'contact_support'}
                    value={btnValue}
                    onChange={(e) => setBtnValue(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono dir-ltr"
                  />
                </div>

                <button
                  onClick={handleAddInlineButton}
                  className="bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  + افزودن این دکمه
                </button>

                {/* Display Current Added Buttons */}
                {cmdButtons.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <span className="text-[11px] text-slate-400">پیش‌نمایش چیدمان دکمه‌ها:</span>
                    <div className="space-y-1.5 max-w-sm mx-auto">
                      {cmdButtons.map((row, rowIndex) => (
                        <div key={rowIndex} className="flex gap-2">
                          {row.map((btn) => (
                            <div
                              key={btn.id}
                              className="flex-1 bg-slate-800 border border-slate-700/80 rounded-lg py-1.5 px-3 text-xs text-center text-sky-300 flex items-center justify-between group"
                            >
                              <span className="truncate">{btn.text}</span>
                              <button
                                onClick={() => handleDeleteInlineButton(btn.id)}
                                className="text-rose-400 hover:text-rose-300 mr-1 opacity-60 group-hover:opacity-100 transition-opacity cursor-pointer"
                              >
                                &times;
                              </button>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={resetCmdForm}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:bg-slate-800 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  onClick={handleSaveCommand}
                  className="bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold px-5 py-2 rounded-xl transition-all cursor-pointer"
                >
                  ذخیره دستور
                </button>
              </div>
            </div>
          )}

          {/* Commands List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {config.commands.map((cmd) => (
              <div
                key={cmd.id}
                className={`bg-slate-900 border rounded-2xl p-4 transition-all flex flex-col justify-between space-y-3 ${
                  cmd.enabled ? 'border-slate-800 hover:border-slate-700' : 'border-slate-800/50 opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sky-400 font-bold text-base dir-ltr">{cmd.command}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleCommand(cmd.id)}
                        className={`text-[11px] px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer ${
                          cmd.enabled
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {cmd.enabled ? 'فعال' : 'غیرفعال'}
                      </button>
                      <button
                        onClick={() => handleEditCommand(cmd)}
                        className="text-slate-400 hover:text-sky-400 p-1 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCommand(cmd.id)}
                        className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{cmd.description}</p>
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mt-3 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap max-h-28 overflow-y-auto">
                    {cmd.responseText}
                  </div>
                </div>

                {/* Buttons Preview */}
                {cmd.buttons && cmd.buttons.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/80">
                    <span className="text-[10px] text-slate-500 block mb-1.5">دکمه‌های شیشه‌ای مربوطه:</span>
                    <div className="space-y-1">
                      {cmd.buttons.map((row, idx) => (
                        <div key={idx} className="flex gap-1.5">
                          {row.map((b) => (
                            <span
                              key={b.id}
                              className="bg-slate-800 text-sky-300 text-[11px] px-2 py-1 rounded-md flex-1 text-center truncate border border-slate-700/50"
                            >
                              {b.text}
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 2: KEYWORD AUTO-REPLIES */}
      {activeSection === 'keywords' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-sky-400" />
                پاسخگویی خودکار بر اساس کلمات کلیدی (Keywords)
              </h2>
              <p className="text-xs text-slate-400">اگر پیام کاربر حاوی کلمات مشخص شده باشد، ربات بلافاصله پاسخ می‌دهد</p>
            </div>
            {!isAddingKw && (
              <button
                onClick={() => {
                  resetKwForm();
                  setIsAddingKw(true);
                }}
                className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-white text-xs sm:text-sm font-medium px-4 py-2 rounded-xl transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                افزودن کلمه کلیدی
              </button>
            )}
          </div>

          {isAddingKw && (
            <div className="bg-slate-900 border border-sky-500/30 rounded-2xl p-5 space-y-4 shadow-xl animate-fadeIn">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <h3 className="text-sm font-bold text-sky-400">
                  {editingKeywordRule ? 'ویرایش قانون' : 'تعریف قانون جدید کلمات کلیدی'}
                </h3>
                <button onClick={resetKwForm} className="text-slate-400 hover:text-white text-xs cursor-pointer">
                  انصراف
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    کلمات کلیدی (با کاما جدا کنید)
                  </label>
                  <input
                    type="text"
                    value={kwList}
                    onChange={(e) => setKwList(e.target.value)}
                    placeholder="مثال: قیمت, تعرفه, هزینه, قیمت محصولات"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    نوع مطابقت پیام
                  </label>
                  <select
                    value={kwMatchType}
                    onChange={(e) => setKwMatchType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="contains">شامل کلمه باشد (Contains)</option>
                    <option value="exact">عین کلمه باشد (Exact Match)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  پاسخ خودکار ربات
                </label>
                <textarea
                  rows={3}
                  value={kwResponseText}
                  onChange={(e) => setKwResponseText(e.target.value)}
                  placeholder="متن پاسخی که برای این کلمات کلیدی ارسال می‌شود..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-sky-500 leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={resetKwForm}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:bg-slate-800 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  onClick={handleSaveKeywordRule}
                  className="bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold px-5 py-2 rounded-xl transition-all cursor-pointer"
                >
                  ذخیره قانون
                </button>
              </div>
            </div>
          )}

          {/* Keywords List */}
          <div className="space-y-3">
            {config.keywordRules.map((rule) => (
              <div
                key={rule.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-start justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-400 font-medium">کلمات ماشه:</span>
                    {rule.keywords.map((kw, i) => (
                      <span
                        key={i}
                        className="bg-sky-500/10 text-sky-300 border border-sky-500/30 text-xs px-2.5 py-0.5 rounded-lg font-medium"
                      >
                        {kw}
                      </span>
                    ))}
                    <span className="text-[10px] text-slate-500 bg-slate-800 px-2 py-0.5 rounded-md mr-2">
                      {rule.matchType === 'exact' ? 'مطابقت دقیق' : 'شامل باشد'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-200 bg-slate-950 border border-slate-800/80 p-2.5 rounded-lg">
                    {rule.responseText}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleEditKeywordRule(rule)}
                    className="text-slate-400 hover:text-sky-400 p-1 cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteKeywordRule(rule.id)}
                    className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: GEMINI AI PERSONA & SETTINGS */}
      {activeSection === 'ai' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">تنظیمات هوش مصنوعی (Gemini 3.6 Flash)</h2>
                <p className="text-xs text-slate-400">
                  اگر پیامی شامل دستور یا کلمه کلیدی نباشد، توسط هوش مصنوعی پاسخ داده می‌شود
                </p>
              </div>
            </div>

            {/* Toggle AI */}
            <label className="flex items-center gap-3 cursor-pointer">
              <span className="text-xs text-slate-300 font-medium">پاسخگویی با AI:</span>
              <div className="relative">
                <input
                  type="checkbox"
                  checked={config.aiEnabled}
                  onChange={(e) => onUpdateConfig({ aiEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </div>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-200 mb-1.5">
              پرومپت سیستم و شخصیت ربات (System Instructions)
            </label>
            <p className="text-xs text-slate-400 mb-2">
              مشخص کنید ربات چه نقشی داشته باشد، با چه لحنی صحبت کند و چه محدودیتی داشته باشد.
            </p>
            <textarea
              rows={6}
              value={config.aiSystemPrompt}
              onChange={(e) => onUpdateConfig({ aiSystemPrompt: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-purple-500 leading-relaxed font-sans"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                مدل هوش مصنوعی
              </label>
              <select
                value={config.aiModel}
                onChange={(e) => onUpdateConfig({ aiModel: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
              >
                <option value="gemini-3.6-flash">Google Gemini 3.6 Flash (سریع و هوشمند)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                پیام جایگزین (در صورت غیرفعال بودن AI)
              </label>
              <input
                type="text"
                value={config.defaultFallbackText}
                onChange={(e) => onUpdateConfig({ defaultFallbackText: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
