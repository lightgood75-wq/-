import React, { useState, useEffect } from 'react';
import { BotConfig, ChatMessage, TelegramMe } from './types/bot';
import { INITIAL_BOT_CONFIG } from './utils/defaultBotConfig';
import { Header } from './components/Header';
import { CommandsTab } from './components/CommandsTab';
import { SimulatorTab } from './components/SimulatorTab';
import { WebhookTab } from './components/WebhookTab';
import { BroadcastTab } from './components/BroadcastTab';
import { LogsTab } from './components/LogsTab';
import { CodeExportTab } from './components/CodeExportTab';
import { PasarguardTab } from './components/PasarguardTab';
import { TokenModal } from './components/TokenModal';
import { AiAssistantModal } from './components/AiAssistantModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<'simulator' | 'commands' | 'webhook' | 'broadcast' | 'logs' | 'export' | 'pasarguard'>('pasarguard');
  
  // Load initial bot config from localStorage if available
  const [config, setConfig] = useState<BotConfig>(() => {
    try {
      const saved = localStorage.getItem('tg_bot_config');
      return saved ? JSON.parse(saved) : INITIAL_BOT_CONFIG;
    } catch {
      return INITIAL_BOT_CONFIG;
    }
  });

  // State for connected Telegram Bot info
  const [telegramMe, setTelegramMe] = useState<TelegramMe | null>(null);
  
  // State for simulated chat messages
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Modals
  const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  // Persist config updates to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('tg_bot_config', JSON.stringify(config));
    } catch (err) {
      console.error('Failed to save bot config to localStorage:', err);
    }
  }, [config]);

  // Auto test token on load if present
  useEffect(() => {
    if (config.token) {
      fetch('/api/telegram/test-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: config.token }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.ok) {
            setTelegramMe(data.result);
          }
        })
        .catch(() => {});
    }
  }, []);

  const handleUpdateConfig = (updated: Partial<BotConfig>) => {
    setConfig((prev) => ({ ...prev, ...updated }));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-sky-500 selection:text-white flex flex-col">
      {/* App Header & Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        config={config}
        isConnected={!!telegramMe}
        onOpenTokenModal={() => setIsTokenModalOpen(true)}
        onOpenAiGenerator={() => setIsAiModalOpen(true)}
      />

      {/* Main Workspace View */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'commands' && (
          <CommandsTab
            config={config}
            onUpdateConfig={handleUpdateConfig}
            onOpenAiGenerator={() => setIsAiModalOpen(true)}
          />
        )}

        {activeTab === 'simulator' && (
          <SimulatorTab
            config={config}
            messages={messages}
            setMessages={setMessages}
          />
        )}

        {activeTab === 'webhook' && (
          <WebhookTab
            config={config}
            onUpdateConfig={handleUpdateConfig}
            telegramMe={telegramMe}
            setTelegramMe={setTelegramMe}
          />
        )}

        {activeTab === 'broadcast' && <BroadcastTab config={config} />}

        {activeTab === 'logs' && <LogsTab />}

        {activeTab === 'export' && <CodeExportTab config={config} />}

        {activeTab === 'pasarguard' && <PasarguardTab />}
      </main>

      {/* Token Modal */}
      <TokenModal
        isOpen={isTokenModalOpen}
        onClose={() => setIsTokenModalOpen(false)}
        config={config}
        onSaveConfig={handleUpdateConfig}
        telegramMe={telegramMe}
        setTelegramMe={setTelegramMe}
      />

      {/* AI Assistant Modal */}
      <AiAssistantModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onApplyGeneratedConfig={(generated) => {
          handleUpdateConfig(generated);
        }}
      />
    </div>
  );
}
