import React, { useState } from 'react';
import { geminiService } from '../../services/geminiService';
import { ContentType } from '../../types';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Loader } from '../ui/Loader';
import { saveHistoryItem } from '../../utils/historyUtils';
import { Wand2, TestTube2, Copy, Save, Image as ImageIcon, Film } from 'lucide-react';

interface OptimizerState {
  text: string;
  contentType: ContentType;
  useThinkingMode: boolean;
  optimizedContent: string;
  abVariations: { variationA: string; variationB: string } | null;
  imagePrompt: string;
  gifPrompt: string;
}

interface ContentOptimizerProps {
  sharedState: OptimizerState;
  setSharedState: React.Dispatch<React.SetStateAction<OptimizerState>>;
  onGenerateImagePrompt: (prompt: string) => void;
  onGenerateGifPrompt: (prompt: string) => void;
}

export const ContentOptimizer: React.FC<ContentOptimizerProps> = ({ sharedState, setSharedState, onGenerateImagePrompt, onGenerateGifPrompt }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [isGeneratingGifPrompt, setIsGeneratingGifPrompt] = useState(false);

  const handleOptimize = async () => {
    if (!sharedState.text.trim()) {
      setError('Please enter some content to optimize.');
      return;
    }
    setIsLoading(true);
    setError('');
    setSharedState(s => ({
        ...s,
        optimizedContent: '',
        abVariations: null,
        imagePrompt: '',
        gifPrompt: '',
    }));
    setIsSaved(false);

    try {
      const result = await geminiService.optimizeContent(sharedState.text, sharedState.contentType, sharedState.useThinkingMode);
      const variations = await geminiService.generateABVariations(result);
      setSharedState(s => ({
          ...s,
          optimizedContent: result,
          abVariations: variations,
      }));
    } catch (e: any) {
      setError(`An error occurred: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (content: string) => {
    navigator.clipboard.writeText(content);
  };

  const handleSaveToHistory = () => {
    saveHistoryItem({ optimizedContent: sharedState.optimizedContent, abVariations: sharedState.abVariations });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };
  
  const handleGenerateImagePrompt = async () => {
      if (!sharedState.optimizedContent) return;
      setIsGeneratingPrompt(true);
      try {
          const prompt = await geminiService.generateImagePrompt(sharedState.optimizedContent);
          setSharedState(s => ({ ...s, imagePrompt: prompt }));
      } catch (e: any) {
          setError(`Failed to generate image prompt: ${e.message}`);
      } finally {
          setIsGeneratingPrompt(false);
      }
  };
  
  const handleGenerateGifPrompt = async () => {
      if (!sharedState.optimizedContent) return;
      setIsGeneratingGifPrompt(true);
      try {
          const prompt = await geminiService.generateGifPrompt(sharedState.optimizedContent);
          setSharedState(s => ({ ...s, gifPrompt: prompt }));
      } catch (e: any) {
          setError(`Failed to generate GIF prompt: ${e.message}`);
      } finally {
          setIsGeneratingGifPrompt(false);
      }
  };

  const ResultCard = ({ title, content, children, className }: { title: string; content: string; children?: React.ReactNode; className?: string }) => (
    <div className={`glass-card p-4 flex-grow flex flex-col ${className}`}>
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-md font-semibold text-cyan-300">{title}</h3>
        <div className="flex items-center gap-2">
            {children}
            <button onClick={() => copyToClipboard(content)} className="p-2 rounded-full hover:bg-white/10 transition-colors">
              <Copy className="w-4 h-4 text-gray-300" />
            </button>
        </div>
      </div>
      <div className="text-gray-200 text-sm whitespace-pre-wrap overflow-y-auto flex-grow">
          {content}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full">
      <Card className="w-full lg:w-1/3 flex-shrink-0 flex flex-col">
          <h2 className="text-2xl font-bold mb-2 text-white">Optimize Content</h2>
          <p className="mb-4 text-gray-300 text-sm">
            Enter your raw idea, and let AI rewrite it for maximum engagement.
          </p>
          <div className="space-y-4 flex-grow flex flex-col">
            <textarea
              value={sharedState.text}
              onChange={(e) => setSharedState(s => ({...s, text: e.target.value}))}
              placeholder="What's your next viral tweet idea?"
              className="w-full flex-grow p-3 glass-input rounded-lg focus:ring-2 focus:ring-cyan-400 focus:outline-none transition-colors text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <select
                value={sharedState.contentType}
                onChange={(e) => setSharedState(s => ({...s, contentType: e.target.value as ContentType}))}
                className="w-full p-3 glass-input rounded-lg focus:ring-2 focus:ring-cyan-400 focus:outline-none text-sm"
              >
                {Object.values(ContentType).map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              <div className="flex items-center justify-center glass-input rounded-lg p-3">
                  <input 
                      type="checkbox" 
                      id="thinking-mode"
                      checked={sharedState.useThinkingMode}
                      onChange={(e) => setSharedState(s => ({...s, useThinkingMode: e.target.checked}))}
                      className="w-4 h-4 text-cyan-500 bg-gray-800 border-gray-500 rounded focus:ring-cyan-500"
                  />
                  <label htmlFor="thinking-mode" className="ml-2 text-xs font-medium text-gray-300">
                      Thinking Mode
                  </label>
              </div>
            </div>

            <Button onClick={handleOptimize} isLoading={isLoading} disabled={!sharedState.text.trim()} className="w-full">
              <Wand2 className="mr-2 h-5 w-5" />
              Optimize Content
            </Button>
          </div>
      </Card>
      
      <div className="w-full lg:w-2/3 flex-grow flex flex-col gap-4">
          {error && <p className="text-red-400">{error}</p>}
          
          {isLoading && <Card className="flex-grow flex items-center justify-center"><Loader text="Crafting viral content..." /></Card>}

          {!isLoading && !sharedState.optimizedContent && (
             <Card className="flex-grow flex items-center justify-center">
                <div className="text-center">
                    <Wand2 className="mx-auto h-12 w-12 text-gray-500"/>
                    <h3 className="mt-2 text-lg font-medium text-white">Awaiting Ideas</h3>
                    <p className="mt-1 text-sm text-gray-400">Your optimized content will appear here.</p>
                </div>
             </Card>
          )}

          {sharedState.optimizedContent && !isLoading && (
            <>
              <div className="flex flex-col md:flex-row gap-4 flex-grow">
                 <ResultCard title="Main Suggestion" content={sharedState.optimizedContent} className="w-full md:w-1/2">
                     <Button onClick={handleSaveToHistory} className={`px-3 py-1 text-xs h-7 transition-colors ${isSaved ? 'bg-green-600/50 border-green-500 hover:bg-green-600/80' : ''}`}>
                         <Save className="mr-1.5 h-3 w-3"/>
                         {isSaved ? 'Saved!' : 'Save'}
                     </Button>
                  </ResultCard>
                  
                  {sharedState.abVariations && (
                       <div className="w-full md:w-1/2 flex flex-col gap-4">
                           <h2 className="text-xl font-bold flex items-center"><TestTube2 className="mr-2 text-purple-400"/> A/B Test</h2>
                           <ResultCard title="Variation A (Direct)" content={sharedState.abVariations.variationA} />
                           <ResultCard title="Variation B (Inquisitive)" content={sharedState.abVariations.variationB} />
                       </div>
                  )}
              </div>
              
              <div className="flex flex-col md:flex-row gap-4">
                  <Card className="w-full md:w-1/2">
                    <h2 className="text-lg font-bold mb-2 flex items-center"><ImageIcon className="mr-2 text-cyan-400"/> Image Idea</h2>
                    <p className="text-gray-400 mb-3 text-xs">Generate a creative prompt for an AI image generator.</p>
                    <Button onClick={handleGenerateImagePrompt} isLoading={isGeneratingPrompt} disabled={isGeneratingPrompt} className="w-full">
                        Create Image Prompt
                    </Button>
                    {isGeneratingPrompt && <div className="mt-4"><Loader text="Generating..." /></div>}
                    {sharedState.imagePrompt && !isGeneratingPrompt && (
                        <div className="mt-3 space-y-2">
                            <p className="p-3 glass-input rounded-lg text-gray-300 text-sm italic">"{sharedState.imagePrompt}"</p>
                            <Button onClick={() => onGenerateImagePrompt(sharedState.imagePrompt)} variant="secondary" className="w-full text-xs">
                                Use Prompt & Go to Image Tools
                            </Button>
                        </div>
                    )}
                  </Card>
                  <Card className="w-full md:w-1/2">
                    <h2 className="text-lg font-bold mb-2 flex items-center"><Film className="mr-2 text-rose-400"/> GIF Idea</h2>
                     <p className="text-gray-400 mb-3 text-xs">Generate a prompt for a short, looping, GIF-style video.</p>
                    <Button onClick={handleGenerateGifPrompt} isLoading={isGeneratingGifPrompt} disabled={isGeneratingGifPrompt} className="w-full">
                        Create GIF Prompt
                    </Button>
                    {isGeneratingGifPrompt && <div className="mt-4"><Loader text="Generating..." /></div>}
                    {sharedState.gifPrompt && !isGeneratingGifPrompt && (
                        <div className="mt-3 space-y-2">
                            <p className="p-3 glass-input rounded-lg text-gray-300 text-sm italic">"{sharedState.gifPrompt}"</p>
                            <Button onClick={() => onGenerateGifPrompt(sharedState.gifPrompt)} variant="secondary" className="w-full text-xs">
                                Use Prompt & Go to GIF Creator
                            </Button>
                        </div>
                    )}
                  </Card>
              </div>
            </>
          )}
      </div>
    </div>
  );
};
