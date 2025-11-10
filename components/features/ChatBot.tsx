import React, { useState, useRef, useEffect } from 'react';
import { geminiService } from '../../services/geminiService';
import { Bot, X, Send, MessageSquare } from 'lucide-react';

type Message = {
    role: 'user' | 'model';
    parts: { text: string }[];
};

export const ChatBot: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        { role: 'model', parts: [{ text: "Hello! How can I help you brainstorm today?" }] }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [messages]);

    useEffect(() => {
        const fetchResponse = async () => {
            const lastMessage = messages[messages.length - 1];
            if (lastMessage?.role === 'user') {
                setIsLoading(true);
                try {
                    const history = messages.slice(0, -1).map(msg => ({ role: msg.role, parts: msg.parts }));
                    const responseText = await geminiService.chat(history, lastMessage.parts[0].text);
                    const modelMessage: Message = { role: 'model', parts: [{ text: responseText }] };
                    setMessages(prev => [...prev, modelMessage]);
                } catch (error) {
                    console.error("Chatbot error:", error);
                    const errorMessage: Message = { role: 'model', parts: [{ text: "Sorry, I'm having trouble connecting. Please try again later." }] };
                    setMessages(prev => [...prev, errorMessage]);
                } finally {
                    setIsLoading(false);
                }
            }
        };

        fetchResponse();
    }, [messages]);

    const handleSend = () => {
        if (!input.trim()) return;

        const userMessage: Message = { role: 'user', parts: [{ text: input }] };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
    };
    
    return (
        <>
            <div className="fixed bottom-5 right-5 z-50">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="bg-cyan-500 text-white rounded-full p-4 shadow-lg hover:bg-cyan-600 transition-transform transform hover:scale-110"
                >
                    {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
                </button>
            </div>

            {isOpen && (
                <div className="fixed bottom-20 right-5 w-80 h-[28rem] glass-card flex flex-col z-40">
                    <div className="p-4 border-b border-white/20 flex items-center">
                        <Bot className="text-cyan-300 mr-2" />
                        <h3 className="font-bold text-white">AI Assistant</h3>
                    </div>
                    <div className="flex-1 p-4 overflow-y-auto space-y-4">
                        {messages.map((msg, index) => (
                            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] p-3 rounded-lg text-sm ${msg.role === 'user' ? 'bg-cyan-800/70 text-white' : 'bg-gray-700/70 text-gray-200'}`}>
                                    <p>{msg.parts[0].text}</p>
                                </div>
                            </div>
                        ))}
                         {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-gray-700/70 text-gray-200 p-3 rounded-lg">
                                    <div className="flex items-center space-x-1">
                                      <span className="h-2 w-2 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                      <span className="h-2 w-2 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                      <span className="h-2 w-2 bg-cyan-400 rounded-full animate-bounce"></span>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                    <div className="p-2 border-t border-white/20">
                        <div className="flex items-center">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleSend()}
                                placeholder="Ask anything..."
                                className="flex-1 glass-input border-none rounded-lg px-4 py-2 text-sm text-white focus:ring-2 focus:ring-cyan-400 focus:outline-none"
                                disabled={isLoading}
                            />
                            <button onClick={handleSend} disabled={isLoading} className="ml-2 p-2 text-white bg-cyan-600/80 rounded-full hover:bg-cyan-600 disabled:bg-gray-600">
                                <Send size={18} />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
