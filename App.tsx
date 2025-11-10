import React, { useState, useCallback } from 'react';
import { ContentOptimizer } from './components/features/ContentOptimizer';
import { ImageTools } from './components/features/ImageTools';
import { VoiceAssistant } from './components/features/VoiceAssistant';
import { ChatBot } from './components/features/ChatBot';
import { Search } from './components/features/Search';
import { History } from './components/features/History';
import { GifCreator } from './components/features/GifCreator';
import { Gallery } from './components/features/Gallery';
import { BarChart, Bot, Image, Mic, Search as SearchIcon, History as HistoryIcon, Film, LayoutGrid } from 'lucide-react';
import { ContentType } from './types';

type Tab = 'optimize' | 'image' | 'gif' | 'voice' | 'search' | 'history' | 'gallery';

type ImageTool = 'generate' | 'analyze' | 'edit';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('optimize');
  const [imagePromptForTool, setImagePromptForTool] = useState('');
  const [gifPromptForTool, setGifPromptForTool] = useState('');
  const [optimizerState, setOptimizerState] = useState({
    text: '',
    contentType: ContentType.TWEET,
    useThinkingMode: false,
    optimizedContent: '',
    abVariations: null as { variationA: string; variationB: string } | null,
    imagePrompt: '',
    gifPrompt: ''
  });
  const [imageToolsState, setImageToolsState] = useState({
    activeTool: 'generate' as ImageTool,
    prompt: '',
    imageFile: null as File | null,
    previewUrl: null as string | null,
    result: ''
  });
  const [gifCreatorState, setGifCreatorState] = useState({
    prompt: '',
    resultUrl: null as string | null
  });


  const navigateToImageToolsWithPrompt = useCallback((prompt: string) => {
    setImagePromptForTool(prompt);
    setActiveTab('image');
  }, []);

  const clearImagePromptForTool = useCallback(() => {
    setImagePromptForTool('');
  }, []);
  
  const navigateToGifCreatorWithPrompt = useCallback((prompt: string) => {
    setGifPromptForTool(prompt);
    setActiveTab('gif');
  }, []);

  const clearGifPromptForTool = useCallback(() => {
    setGifPromptForTool('');
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'optimize':
        return <ContentOptimizer
                  sharedState={optimizerState}
                  setSharedState={setOptimizerState}
                  onGenerateImagePrompt={navigateToImageToolsWithPrompt}
                  onGenerateGifPrompt={navigateToGifCreatorWithPrompt}
                />;
      case 'image':
        return <ImageTools
                  initialPrompt={imagePromptForTool}
                  onPromptUsed={clearImagePromptForTool}
                  sharedState={imageToolsState}
                  setSharedState={setImageToolsState}
                />;
      case 'voice':
        return <VoiceAssistant />;
      case 'gif':
        return <GifCreator
                  initialPrompt={gifPromptForTool}
                  onPromptUsed={clearGifPromptForTool}
                  sharedState={gifCreatorState}
                  setSharedState={setGifCreatorState}
                />;
      case 'search':
        return <Search />;
      case 'history':
        return <History />;
      case 'gallery':
        return <Gallery />;
      default:
        return <ContentOptimizer
                  sharedState={optimizerState}
                  setSharedState={setOptimizerState}
                  onGenerateImagePrompt={navigateToImageToolsWithPrompt}
                  onGenerateGifPrompt={navigateToGifCreatorWithPrompt}
                />;
    }
  };

  const NavItem = ({ tab, icon: Icon, label }: { tab: Tab; icon: React.ElementType, label: string }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`relative flex flex-col sm:flex-row items-center justify-center sm:justify-start w-full sm:w-auto px-4 py-2 text-sm font-medium rounded-lg transition-all duration-300 group ${
        activeTab === tab
          ? 'text-white'
          : 'text-gray-300 hover:text-white'
      }`}
    >
      {activeTab === tab && <div className="absolute inset-0 bg-white/10 border border-white/20 rounded-lg shadow-md -z-10"></div>}
      <Icon className="w-5 h-5 mb-1 sm:mb-0 sm:mr-2" />
      <span className="text-center sm:text-left text-xs sm:text-sm">{label}</span>
    </button>
  );

  return (
    <div className="h-screen w-screen flex flex-col text-gray-100 font-sans p-4 gap-4">
      <header className="flex-shrink-0 flex flex-col sm:flex-row justify-between items-center glass-card p-3">
        <h1 className="text-2xl font-bold text-white tracking-tight mb-2 sm:mb-0">
          Viral Tweet Crafter <span className="text-cyan-300">AI</span>
        </h1>
        <nav className="w-full sm:w-auto grid grid-cols-4 sm:flex gap-1 bg-black/20 p-1 rounded-lg">
          <NavItem tab="optimize" icon={BarChart} label="Optimize" />
          <NavItem tab="image" icon={Image} label="Image" />
          <NavItem tab="gif" icon={Film} label="GIF" />
          <NavItem tab="gallery" icon={LayoutGrid} label="Gallery" />
          <NavItem tab="voice" icon={Mic} label="Voice" />
          <NavItem tab="search" icon={SearchIcon} label="Search" />
          <NavItem tab="history" icon={HistoryIcon} label="History" />
        </nav>
      </header>

      <main className="flex-grow overflow-hidden relative">
          <div className="absolute inset-0 overflow-y-auto pr-2">
            {renderContent()}
          </div>
      </main>
      
      <ChatBot />
    </div>
  );
};

export default App;
