import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Trash2, Code2, Sparkles, Check, CheckCheck, RefreshCw, Smartphone, Monitor } from 'lucide-react';
import { BotConfig, ChatMessage, InlineButton } from '../types/bot';

interface SimulatorTabProps {
  config: BotConfig;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
}

export const SimulatorTab: React.FC<SimulatorTabProps> = ({
  config,
  messages,
  setMessages,
}) => {
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPayload, setShowPayload] = useState(false);
  const [selectedMessagePayload, setSelectedMessagePayload] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim() || isProcessing) return;

    const now = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: 'user-' + Date.now(),
      sender: 'user',
      text: text.trim(),
      timestamp: now,
      status: 'delivered',
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputText('');
    setIsProcessing(true);

    try {
      const response = await fetch('/api/bot/process-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userText: text.trim(),
          config,
          conversationHistory: messages,
          userInfo: { firstName: 'کاربر تست' },
        }),
      });

      const data = await response.json();
      if (data.ok && data.result?.replyMessage) {
        setMessages((prev) => [...prev, data.result.replyMessage]);
        setSelectedMessagePayload(data.result.replyMessage.metadata?.rawPayload || data.result.replyMessage);
      }
    } catch (err) {
      console.error('Error processing message:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleButtonClick = async (btn: InlineButton) => {
    if (btn.type === 'url') {
      window.open(btn.value, '_blank');
      return;
    }

    const now = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
    const userClickMsg: ChatMessage = {
      id: 'user-btn-' + Date.now(),
      sender: 'user',
      text: `[دکمه انتخاب شد]: ${btn.text}`,
      timestamp: now,
    };

    setMessages((prev) => [...prev, userClickMsg]);
    setIsProcessing(true);

    try {
      const response = await fetch('/api/bot/process-button', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          button: btn,
          config,
          userInfo: { firstName: 'کاربر تست' },
        }),
      });

      const data = await response.json();
      if (data.ok && data.replyMessage) {
        setMessages((prev) => [...prev, data.replyMessage]);
      }
    } catch (err) {
      console.error('Error handling button click:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" dir="rtl">
      {/* Telegram Mobile Phone Canvas */}
      <div className={`space-y-4 ${showPayload ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl max-w-2xl mx-auto border-t-8 border-t-sky-500">
          
          {/* Telegram Header */}
          <div className="bg-slate-800/90 border-b border-slate-700/80 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold shadow-md">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm leading-tight">{config.name}</h3>
                <p className="text-[11px] text-sky-400">bot @{config.username || 'MySmartBot'}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPayload(!showPayload)}
                className={`text-xs px-2.5 py-1 rounded-lg border transition-colors flex items-center gap-1 cursor-pointer ${
                  showPayload
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                    : 'bg-slate-700 text-slate-300 border-slate-600 hover:bg-slate-600'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>بررسی Payload</span>
              </button>

              <button
                onClick={handleClearChat}
                title="پاکسازی تاریخچه چت"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Command Bar */}
          <div className="bg-slate-950/80 border-b border-slate-800/80 px-3 py-1.5 flex gap-1.5 overflow-x-auto scrollbar-none">
            {config.commands.map((cmd) => (
              <button
                key={cmd.id}
                onClick={() => handleSendMessage(cmd.command)}
                className="bg-slate-800 hover:bg-sky-500/20 text-sky-300 hover:text-sky-200 border border-slate-700/60 rounded-full text-[11px] px-3 py-0.5 font-mono dir-ltr whitespace-nowrap transition-all cursor-pointer"
              >
                {cmd.command}
              </button>
            ))}
          </div>

          {/* Chat Messages Body */}
          <div className="bg-slate-950/90 h-[480px] overflow-y-auto p-4 space-y-4 font-sans bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500 space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400">
                  <Bot className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-300">چت خالی است</p>
                  <p className="text-xs text-slate-500 mt-1">یک پیام ارسال کنید یا روی یکی از دستورات فوق کلیک کنید</p>
                </div>
                <button
                  onClick={() => handleSendMessage('/start')}
                  className="bg-sky-500 hover:bg-sky-400 text-white text-xs px-4 py-2 rounded-xl transition-all cursor-pointer shadow-md"
                >
                  ارسال دستور /start
                </button>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-1`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 shadow-md relative text-xs sm:text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-sky-600 text-white rounded-br-none'
                        : 'bg-slate-800 text-slate-100 border border-slate-700/60 rounded-bl-none'
                    }`}
                  >
                    {/* Badge if AI response */}
                    {msg.metadata?.isAiResponse && (
                      <div className="flex items-center gap-1 text-[10px] text-purple-300 bg-purple-900/40 border border-purple-500/30 px-2 py-0.5 rounded-full mb-1.5 w-max">
                        <Sparkles className="w-3 h-3" />
                        <span>پاسخ هوش مصنوعی Gemini</span>
                        {msg.metadata.processingTimeMs && (
                          <span className="text-purple-400 font-mono mr-1">({msg.metadata.processingTimeMs}ms)</span>
                        )}
                      </div>
                    )}

                    <div className="whitespace-pre-wrap">{msg.text}</div>

                    {/* Inline Keyboard Buttons */}
                    {msg.buttons && msg.buttons.length > 0 && (
                      <div className="mt-3 space-y-1.5 pt-2 border-t border-slate-700/50">
                        {msg.buttons.map((row, rIdx) => (
                          <div key={rIdx} className="flex gap-1.5">
                            {row.map((btn) => (
                              <button
                                key={btn.id}
                                onClick={() => handleButtonClick(btn)}
                                className="flex-1 bg-slate-900/90 hover:bg-sky-500 text-sky-300 hover:text-white border border-sky-500/30 rounded-xl py-1.5 px-3 text-xs font-medium transition-all text-center truncate cursor-pointer shadow-sm active:scale-95"
                              >
                                {btn.text}
                              </button>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Footer / Timestamp */}
                    <div
                      className={`flex items-center justify-end gap-1 text-[10px] mt-1.5 ${
                        msg.sender === 'user' ? 'text-sky-200' : 'text-slate-400'
                      }`}
                    >
                      <span>{msg.timestamp}</span>
                      {msg.sender === 'user' && <CheckCheck className="w-3.5 h-3.5 text-sky-200" />}
                    </div>
                  </div>
                </div>
              ))
            )}

            {isProcessing && (
              <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 text-slate-300 px-3 py-2 rounded-2xl w-max text-xs animate-pulse">
                <Bot className="w-4 h-4 text-sky-400 animate-spin" />
                <span>ربات در حال تایپ است...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="bg-slate-900 border-t border-slate-800 p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="پیامی بنویسید..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isProcessing}
                className="w-10 h-10 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-white flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-md"
              >
                <Send className="w-4 h-4 rotate-180" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Payload Inspector Side Panel */}
      {showPayload && (
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <h4 className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
              <Code2 className="w-4 h-4" />
              بازرسی داده خام Telegram Payload
            </h4>
            <button onClick={() => setShowPayload(false)} className="text-slate-400 hover:text-white text-xs">
              بستن
            </button>
          </div>

          <p className="text-[11px] text-slate-400">
            ساختار JSON واقعی پیام‌های ارسالی یا دریافتی در وب‌هوک تلگرام
          </p>

          <pre className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] text-emerald-400 font-mono overflow-x-auto max-h-[400px]">
            {JSON.stringify(
              selectedMessagePayload || messages[messages.length - 1] || { info: 'هیچ پیامی هنوز ثبت نشده است' },
              null,
              2
            )}
          </pre>
        </div>
      )}
    </div>
  );
};
