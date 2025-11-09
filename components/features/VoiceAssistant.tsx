import React, { useState, useRef, useEffect, useCallback } from 'react';
// FIX: `LiveSession` is not an exported member of `@google/genai`.
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Mic, MicOff, Square, AlertTriangle } from 'lucide-react';
import { encode, decode, decodeAudioData } from '../../utils/audioUtils';

// IMPORTANT: This key is automatically injected by the environment. Do not change this.
const API_KEY = process.env.API_KEY;

enum ConnectionState {
  IDLE,
  CONNECTING,
  CONNECTED,
  DISCONNECTED,
  ERROR,
}

export const VoiceAssistant: React.FC = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.IDLE);
  const [transcription, setTranscription] = useState<{ user: string, model: string, history: {speaker: string, text: string}[] }>({ user: '', model: '', history: [] });
  const [error, setError] = useState<string | null>(null);

  // FIX: Replaced `LiveSession` with `any` as it is not an exported type.
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const nextStartTimeRef = useRef<number>(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const currentUserTranscriptionRef = useRef<string>('');
  const currentModelTranscriptionRef = useRef<string>('');

  const stopConversation = useCallback(() => {
    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => {
            session.close();
        });
        sessionPromiseRef.current = null;
    }

    if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
    }

    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }

    if(mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current = null;
    }

    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
        inputAudioContextRef.current.close();
        inputAudioContextRef.current = null;
    }
     if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
        outputAudioContextRef.current.close();
        outputAudioContextRef.current = null;
    }
    
    audioSourcesRef.current.forEach(source => source.stop());
    audioSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    
    setConnectionState(ConnectionState.IDLE);
    currentUserTranscriptionRef.current = '';
    currentModelTranscriptionRef.current = '';
  }, []);

  const startConversation = async () => {
    if (connectionState !== ConnectionState.IDLE) return;
    setConnectionState(ConnectionState.CONNECTING);
    setError(null);
    setTranscription({ user: '', model: '', history: [] });

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const ai = new GoogleGenAI({ apiKey: API_KEY });
      
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction: 'You are a friendly and helpful AI assistant for brainstorming viral tweet ideas. Keep your answers concise and creative.'
        },
        callbacks: {
          onopen: () => {
            setConnectionState(ConnectionState.CONNECTED);
            const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
            mediaStreamSourceRef.current = source;
            const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const pcmBlob: Blob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              if (sessionPromiseRef.current) {
                sessionPromiseRef.current.then((session) => {
                  session.sendRealtimeInput({ media: pcmBlob });
                });
              }
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            handleServerMessage(message);
          },
          onerror: (e: ErrorEvent) => {
            setError(`Connection error: ${e.message}`);
            setConnectionState(ConnectionState.ERROR);
            stopConversation();
          },
          onclose: () => {
            setConnectionState(ConnectionState.DISCONNECTED);
          },
        },
      });

    } catch (err: any) {
      setError(`Failed to start conversation: ${err.message}`);
      setConnectionState(ConnectionState.ERROR);
      stopConversation();
    }
  };

  const handleServerMessage = async (message: LiveServerMessage) => {
    if (message.serverContent?.inputTranscription) {
      currentUserTranscriptionRef.current += message.serverContent.inputTranscription.text;
      setTranscription(prev => ({...prev, user: currentUserTranscriptionRef.current}));
    }
    if (message.serverContent?.outputTranscription) {
      currentModelTranscriptionRef.current += message.serverContent.outputTranscription.text;
      setTranscription(prev => ({...prev, model: currentModelTranscriptionRef.current}));
    }
    if(message.serverContent?.turnComplete) {
      setTranscription(prev => ({
        user: '',
        model: '',
        history: [
            ...prev.history,
            { speaker: 'user', text: currentUserTranscriptionRef.current },
            { speaker: 'model', text: currentModelTranscriptionRef.current },
        ]
      }));
      currentUserTranscriptionRef.current = '';
      currentModelTranscriptionRef.current = '';
    }

    const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
    if (base64Audio && outputAudioContextRef.current) {
      const outputCtx = outputAudioContextRef.current;
      nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
      
      const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
      const source = outputCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(outputCtx.destination);
      
      source.addEventListener('ended', () => {
        audioSourcesRef.current.delete(source);
      });

      source.start(nextStartTimeRef.current);
      nextStartTimeRef.current += audioBuffer.duration;
      audioSourcesRef.current.add(source);
    }

    if (message.serverContent?.interrupted) {
        audioSourcesRef.current.forEach(source => source.stop());
        audioSourcesRef.current.clear();
        nextStartTimeRef.current = 0;
    }
  };

  useEffect(() => {
    return () => {
      stopConversation();
    };
  }, [stopConversation]);

  const renderStatus = () => {
    switch(connectionState) {
        case ConnectionState.IDLE: return <span className="text-gray-300">Ready</span>
        case ConnectionState.CONNECTING: return <span className="text-yellow-400">Connecting...</span>
        case ConnectionState.CONNECTED: return <span className="text-green-400">Connected & Listening</span>
        case ConnectionState.DISCONNECTED: return <span className="text-gray-400">Disconnected</span>
        case ConnectionState.ERROR: return <span className="text-red-400">Error</span>
    }
  }

  return (
    <Card className="flex flex-col h-full">
      <div className="flex justify-between items-start mb-4">
        <div>
            <h2 className="text-2xl font-bold text-white">Live Voice Assistant</h2>
            <p className="text-gray-300 text-sm">Brainstorm ideas out loud with a real-time AI assistant.</p>
        </div>
        <div className="text-right glass-card px-3 py-1 text-sm">
            <div className="font-semibold">{renderStatus()}</div>
        </div>
      </div>
     
      <div className="my-4 flex justify-center">
        {connectionState === ConnectionState.CONNECTED ? (
          <Button onClick={stopConversation} variant="danger" className="w-48">
            <Square className="mr-2 h-5 w-5" />
            Stop Conversation
          </Button>
        ) : (
          <Button onClick={startConversation} className="w-48" disabled={connectionState === ConnectionState.CONNECTING}>
            <Mic className="mr-2 h-5 w-5" />
            Start Conversation
          </Button>
        )}
      </div>

       {error && (
        <div className="my-4 p-3 bg-red-900/50 border border-red-700 rounded-lg flex items-center">
          <AlertTriangle className="h-5 w-5 text-red-400 mr-3"/>
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      )}
      
      <div className="glass-input flex-grow rounded-lg p-4 overflow-y-auto space-y-4">
          {transcription.history.map((turn, index) => (
             <div key={index} className={`flex flex-col ${turn.speaker === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-xl p-3 rounded-lg ${turn.speaker === 'user' ? 'bg-cyan-800/70' : 'bg-gray-700/70'}`}>
                      <p className="text-sm">{turn.text}</p>
                  </div>
             </div>
          ))}
          {transcription.user && (
             <div className="flex flex-col items-end">
                  <div className="max-w-xl p-3 rounded-lg bg-cyan-800/40 italic">
                      <p className="text-sm text-gray-300">{transcription.user}</p>
                  </div>
             </div>
          )}
          {transcription.model && (
            <div className="flex flex-col items-start">
                  <div className="max-w-xl p-3 rounded-lg bg-gray-700/40 italic">
                      <p className="text-sm text-gray-300">{transcription.model}</p>
                  </div>
             </div>
          )}
           {connectionState !== ConnectionState.IDLE && transcription.history.length === 0 && !transcription.user && !transcription.model && (
              <div className="text-center text-gray-400 h-full flex items-center justify-center">
                {connectionState === ConnectionState.CONNECTED ? "Start speaking..." : "Waiting for connection..."}
              </div>
          )}
      </div>
    </Card>
  );
};
