import React, { useState, useEffect, useRef } from 'react';
import { geminiService } from '../../services/geminiService';
import { saveHistoryItem } from '../../utils/historyUtils';
import { blobToBase64 } from '../../utils/fileUtils';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Loader } from '../ui/Loader';
import { Film, Sparkles, AlertTriangle } from 'lucide-react';

interface GifCreatorState {
    prompt: string;
    resultUrl: string | null;
}

interface GifCreatorProps {
  initialPrompt?: string;
  onPromptUsed?: () => void;
  sharedState: GifCreatorState;
  setSharedState: React.Dispatch<React.SetStateAction<GifCreatorState>>;
}

// Reassuring messages for video generation
const loadingMessages = [
  "Warming up the digital canvas...",
  "Mixing the pixels...",
  "Choreographing the animation...",
  "This can take a few minutes, good things come to those who wait!",
  "Rendering the final frames...",
  "Almost there, preparing for the big reveal!"
];

export const GifCreator: React.FC<GifCreatorProps> = ({ initialPrompt, onPromptUsed, sharedState, setSharedState }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isKeySelected, setIsKeySelected] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(loadingMessages[0]);
  
  const loadingIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialPrompt) {
        setSharedState(s => ({...s, prompt: initialPrompt}));
      onPromptUsed?.();
    }
  }, [initialPrompt, onPromptUsed, setSharedState]);
  
  const checkApiKey = async () => {
      if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setIsKeySelected(hasKey);
      }
  };

  useEffect(() => {
    checkApiKey();
    const interval = setInterval(checkApiKey, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isLoading) {
      loadingIntervalRef.current = window.setInterval(() => {
        setLoadingMessage(prev => {
          const currentIndex = loadingMessages.indexOf(prev);
          const nextIndex = (currentIndex + 1) % loadingMessages.length;
          return loadingMessages[nextIndex];
        });
      }, 4000);
    } else if (loadingIntervalRef.current) {
      clearInterval(loadingIntervalRef.current);
      loadingIntervalRef.current = null;
    }
    return () => {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current);
      }
    };
  }, [isLoading]);
  
  useEffect(() => {
    return () => {
      if (sharedState.resultUrl && sharedState.resultUrl.startsWith('blob:')) {
        URL.revokeObjectURL(sharedState.resultUrl);
      }
    };
  }, [sharedState.resultUrl]);

  const handleSelectKey = async () => {
    if(window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
        await window.aistudio.openSelectKey();
        setIsKeySelected(true); 
    } else {
        setError("API Key selection is not available in this environment.");
    }
  };

  const handleSubmit = async () => {
    if (!sharedState.prompt.trim()) {
      setError('Please enter a prompt.');
      return;
    }
    setIsLoading(true);
    if (sharedState.resultUrl) {
      URL.revokeObjectURL(sharedState.resultUrl);
    }
    setSharedState(s => ({...s, resultUrl: null}));
    setError('');
    setLoadingMessage(loadingMessages[0]);

    try {
      const videoUrlWithKey = await geminiService.generateGif(sharedState.prompt);
      const response = await fetch(videoUrlWithKey);
      if (!response.ok) {
        const errorText = await response.text();
        if(errorText.includes("API key not valid")) {
            throw new Error("Requested entity was not found"); // Standardize error for key issues
        }
        throw new Error(`Failed to fetch video: ${response.status} ${errorText}`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      setSharedState(s => ({...s, resultUrl: objectUrl}));
      const base64Url = await blobToBase64(blob);
      saveHistoryItem({ type: 'gif', prompt: sharedState.prompt, url: base64Url });
    } catch (e: any) {
      if (e.message?.includes("Requested entity was not found")) {
        setError("Your API key is invalid or missing required permissions. Please select a valid key.");
        setIsKeySelected(false);
      } else {
        setError(`An error occurred: ${e.message}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const ApiKeyCard = () => (
    <Card className="text-center flex flex-col items-center justify-center h-full">
        <div className="max-w-md">
            <h2 className="text-2xl font-bold mb-4 text-white">API Key Required</h2>
            <p className="mb-6 text-gray-300">
              The GIF Creator uses the Veo model, which requires you to select your own API key and enable billing.
            </p>
            <Button onClick={handleSelectKey}>Select API Key</Button>
            {error && <p className="mt-4 text-red-400">{error}</p>}
            <p className="mt-4 text-sm text-gray-400">
              For more information, see the <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">billing documentation</a>.
            </p>
        </div>
    </Card>
  )

  if (!isKeySelected) {
    return <ApiKeyCard />;
  }

  return (
     <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
        <Card className="flex flex-col">
            <h2 className="text-2xl font-bold mb-2 text-white flex items-center">
              <Film className="mr-3 text-cyan-400" /> GIF Creator
            </h2>
            <p className="mb-4 text-gray-300 text-sm">
              Describe a short, looping animation, and our AI will bring it to life as a GIF-style video.
            </p>

            <div className="space-y-4 flex-grow flex flex-col">
              <textarea
                value={sharedState.prompt}
                onChange={(e) => setSharedState(s => ({...s, prompt: e.target.value}))}
                placeholder="e.g., A cute cat typing furiously on a laptop, code on screen..."
                className="w-full flex-grow p-3 glass-input rounded-lg focus:ring-2 focus:ring-cyan-400 focus:outline-none transition-colors text-sm"
              />
              <Button onClick={handleSubmit} isLoading={isLoading} className="w-full" disabled={!sharedState.prompt.trim()}>
                <Sparkles className="mr-2 h-5 w-5" />
                Generate GIF
              </Button>
            </div>
        </Card>
        <Card className="flex flex-col items-center justify-center">
             {error && !isLoading && (
              <div className="p-4 bg-red-900/50 border border-red-700 rounded-lg flex items-center max-w-md text-center">
                <AlertTriangle className="h-5 w-5 text-red-400 mr-3 flex-shrink-0"/>
                <p className="text-red-300 text-sm">{error}</p>
              </div>
            )}

            {isLoading && <Loader text={loadingMessage} />}
            
            {!sharedState.resultUrl && !isLoading && !error && (
                 <div className="text-center">
                    <Film className="mx-auto h-12 w-12 text-gray-500"/>
                    <h3 className="mt-2 text-lg font-medium text-white">GIF Preview</h3>
                    <p className="mt-1 text-sm text-gray-400">Your generated GIF will appear here.</p>
                </div>
            )}

            {sharedState.resultUrl && !isLoading && (
              <div className="w-full h-full flex flex-col items-center justify-center">
                <h3 className="text-xl font-bold mb-4 text-white">Your GIF is Ready!</h3>
                <div className="flex justify-center rounded-lg p-2 w-full max-w-md aspect-square">
                  <video
                    src={sharedState.resultUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="rounded-md w-full h-full object-contain"
                  />
                </div>
              </div>
            )}
        </Card>
    </div>
  );
};
