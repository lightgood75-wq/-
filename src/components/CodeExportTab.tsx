import React, { useState } from 'react';
import { Code, Copy, Check, Download, Terminal, Server, Sparkles } from 'lucide-react';
import { BotConfig } from '../types/bot';

interface CodeExportTabProps {
  config: BotConfig;
}

export const CodeExportTab: React.FC<CodeExportTabProps> = ({ config }) => {
  const [activeFile, setActiveFile] = useState<'bot.ts' | 'package.json' | '.env'>('bot.ts');
  const [copied, setCopied] = useState(false);

  // Generate bot.ts code based on active bot configuration
  const generatedBotTsCode = `import { Bot, InlineKeyboard } from "grammy";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "${config.token || 'YOUR_TELEGRAM_BOT_TOKEN'}";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!BOT_TOKEN) {
  console.error("❌ Error: TELEGRAM_BOT_TOKEN is missing in .env file.");
  process.exit(1);
}

const bot = new Bot(BOT_TOKEN);

// Initialize Gemini AI
const ai = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

const AI_SYSTEM_PROMPT = \`${config.aiSystemPrompt.replace(/`/g, '\\`')}\`;

// 1. Registered Commands
${config.commands
  .map((cmd) => {
    const cleanCmd = cmd.command.replace(/^\//, '');
    let btnCode = '';
    if (cmd.buttons && cmd.buttons.length > 0) {
      btnCode = `\n  const keyboard = new InlineKeyboard();\n` +
        cmd.buttons
          .map((row) =>
            `  keyboard` +
            row
              .map((b) =>
                b.type === 'url'
                  ? `.url("${b.text.replace(/"/g, '\\"')}", "${b.value}")`
                  : `.text("${b.text.replace(/"/g, '\\"')}", "${b.value}")`
              )
              .join('') +
            `.row();`
          )
          .join('\n');
    }

    return `bot.command("${cleanCmd}", async (ctx) => {
${btnCode}
  const firstName = ctx.from?.first_name || "دوست عزیز";
  const replyText = \`${(cmd.responseText || '')
    .replace(/\{first_name\}/g, '${firstName}')
    .replace(/`/g, '\\`')}\`;
  
  await ctx.reply(replyText, {
    parse_mode: "Markdown",
    ${cmd.buttons && cmd.buttons.length > 0 ? 'reply_markup: keyboard,' : ''}
  });
});`;
  })
  .join('\n\n')}

// 2. Keyword Auto-Reply Rules
bot.on("message:text", async (ctx) => {
  const text = ctx.message.text.trim();
  const lowerText = text.toLowerCase();
  const firstName = ctx.from?.first_name || "دوست عزیز";

  // Check keywords
${config.keywordRules
  .map((rule) => {
    const kwChecks = rule.keywords
      .map((k) => `lowerText.includes("${k.toLowerCase()}")`)
      .join(' || ');
    return `  if (${kwChecks}) {
    return ctx.reply(\`${(rule.responseText || '').replace(/\{first_name\}/g, '${firstName}').replace(/`/g, '\\`')}\`);
  }`;
  })
  .join('\n\n')}

  // Fallback to Gemini AI if enabled
  if (ai) {
    try {
      await ctx.replyWithChatAction("typing");
      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: text,
        config: {
          systemInstruction: AI_SYSTEM_PROMPT,
        }
      });
      const aiReply = response.text || "متأسفانه پاسخی تولید نشد.";
      return ctx.reply(aiReply);
    } catch (err) {
      console.error("Gemini AI error:", err);
      return ctx.reply("${config.defaultFallbackText.replace(/"/g, '\\"')}");
    }
  }

  return ctx.reply("${config.defaultFallbackText.replace(/"/g, '\\"')}");
});

// Start bot in long-polling mode or webhook
console.log("🚀 Starting Telegram Bot @${config.username || 'MyBot'}...");
bot.start();
`;

  const packageJsonCode = `{
  "name": "telegram-bot-app",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "tsx bot.ts",
    "dev": "tsx watch bot.ts"
  },
  "dependencies": {
    "grammy": "^1.36.0",
    "@google/genai": "^2.4.0",
    "dotenv": "^17.2.3"
  },
  "devDependencies": {
    "tsx": "^4.21.0",
    "typescript": "^5.8.2"
  }
}`;

  const envCode = `TELEGRAM_BOT_TOKEN="${config.token || 'YOUR_BOT_TOKEN_FROM_BOTFATHER'}"
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
`;

  const getCode = () => {
    if (activeFile === 'bot.ts') return generatedBotTsCode;
    if (activeFile === 'package.json') return packageJsonCode;
    return envCode;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getCode());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Overview */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Code className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">خروجی کامل کد پروژه‌ی ربات تلگرام (Node.js + grammY)</h2>
            <p className="text-xs text-slate-400">
              کد آماده اجرا بر روی سیستم شخصی، سرور مجازی (VPS)، ریلووی یا سرور ابری
            </p>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-slate-300 space-y-2">
          <h4 className="font-bold text-sky-400 flex items-center gap-1.5">
            <Terminal className="w-4 h-4" />
            نحوه اجرا روی سیستم شما:
          </h4>
          <ol className="list-decimal list-inside space-y-1 text-slate-400 leading-relaxed">
            <li>فایل‌های زیر را در یک پوشه جدید ذخیره کنید.</li>
            <li>
              دستور <code className="bg-slate-900 text-sky-300 px-1.5 py-0.5 rounded dir-ltr inline-block">npm install</code> را
              اجرا کنید تا کتابخانه‌ها نصب شوند.
            </li>
            <li>
              فایل <code className="bg-slate-900 text-sky-300 px-1.5 py-0.5 rounded dir-ltr inline-block">.env</code> را بسازید و
              توکن ربات تلگرام و کلید Gemini را قرار دهید.
            </li>
            <li>
              با دستور <code className="bg-slate-900 text-sky-300 px-1.5 py-0.5 rounded dir-ltr inline-block">npm start</code>{' '}
              ربات را روشن کنید!
            </li>
          </ol>
        </div>

        {/* File Tabs & Copy Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveFile('bot.ts')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                activeFile === 'bot.ts' ? 'bg-sky-500 text-white font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              bot.ts
            </button>
            <button
              onClick={() => setActiveFile('package.json')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                activeFile === 'package.json' ? 'bg-sky-500 text-white font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              package.json
            </button>
            <button
              onClick={() => setActiveFile('.env')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                activeFile === '.env' ? 'bg-sky-500 text-white font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              .env
            </button>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 bg-sky-500 hover:bg-sky-400 text-white text-xs font-medium px-4 py-2 rounded-xl transition-all cursor-pointer shadow-md"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            {copied ? 'کپی شد!' : 'کپی محتوای فایل'}
          </button>
        </div>

        {/* Code Editor Preview */}
        <pre className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-emerald-400 overflow-x-auto max-h-[480px] leading-relaxed dir-ltr text-left">
          {getCode()}
        </pre>
      </div>
    </div>
  );
};
