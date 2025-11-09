
import React, { useState, useCallback } from 'react';
import { ContentOptimizer } from './components/features/ContentOptimizer';
import { ImageTools } from './components/features/ImageTools';
import { VoiceAssistant } from './components/features/VoiceAssistant';
import { ChatBot } from './components/features/ChatBot';
import { Search } from './components/features/Search';
import { History } from './components/features/History';
import { BarChart, Bot, Image, Mic, Search as SearchIcon, History as HistoryIcon } from 'lucide-react';

type Tab = 'optimize' | 'image' | 'voice' | 'search' | 'history';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('optimize');
  const [imagePromptForTool, setImagePromptForTool] = useState('');

  const navigateToImageToolsWithPrompt = useCallback((prompt: string) => {
    setImagePromptForTool(prompt);
    setActiveTab('image');
  }, []);

  const clearImagePromptForTool = useCallback(() => {
    setImagePromptForTool('');
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'optimize':
        return <ContentOptimizer onGenerateImagePrompt={navigateToImageToolsWithPrompt} />;
      case 'image':
        return <ImageTools initialPrompt={imagePromptForTool} onPromptUsed={clearImagePromptForTool} />;
      case 'voice':
        return <VoiceAssistant />;
      case 'search':
        return <Search />;
      case 'history':
          return <History />;
      default:
        return <ContentOptimizer onGenerateImagePrompt={navigateToImageToolsWithPrompt} />;
    }
  };

  const NavItem = ({ tab, icon: Icon, label }: { tab: Tab; icon: React.ElementType, label: string }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`flex flex-col sm:flex-row items-center justify-center sm:justify-start w-full sm:w-auto px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
        activeTab === tab
          ? 'bg-blue-600 text-white shadow-lg'
          : 'text-gray-300 hover:bg-gray-700 hover:text-white'
      }`}
    >
      <Icon className="w-5 h-5 mb-1 sm:mb-0 sm:mr-2" />
      <span className="text-center sm:text-left">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      <div className="container mx-auto p-4 max-w-7xl">
        <header className="flex flex-col sm:flex-row justify-between items-center mb-6 pb-4 border-b border-gray-700">
          <h1 className="text-3xl font-bold text-white tracking-tight mb-4 sm:mb-0">
            Viral Tweet Crafter <span className="text-blue-500">AI</span>
          </h1>
          <nav className="w-full sm:w-auto grid grid-cols-3 sm:flex gap-2">
            <NavItem tab="optimize" icon={BarChart} label="Optimize" />
            <NavItem tab="image" icon={Image} label="Image Tools" />
            <NavItem tab="voice" icon={Mic} label="Voice Assistant" />
            <NavItem tab="search" icon={SearchIcon} label="Search" />
            <NavItem tab="history" icon={HistoryIcon} label="History" />
          </nav>
        </header>

        <main>{renderContent()}</main>
      </div>
      <ChatBot />
    </div>
  );
};

export default App;
