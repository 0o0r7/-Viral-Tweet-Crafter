import { GoogleGenAI, Type, Modality } from "@google/genai";
import { ContentType } from '../types';

// IMPORTANT: This key is automatically injected by the environment. Do not change this.
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.warn("API_KEY environment variable not set. App will not function correctly.");
}

const getAIClient = () => new GoogleGenAI({ apiKey: API_KEY });

export const geminiService = {
  optimizeContent: async (text: string, type: ContentType, useThinkingMode: boolean) => {
    const ai = getAIClient();
    const model = useThinkingMode ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
    const config = useThinkingMode ? { thinkingConfig: { thinkingBudget: 32768 } } : {};
    
    const prompt = `You are a world-class Twitter growth expert specializing in Web3. Rewrite the following content to maximize engagement and viral potential.
    Content Type: ${type}
    Content Idea: "${text}"

    Your task:
    1.  Create a strong, scroll-stopping hook.
    2.  Simplify any jargon for a broader audience.
    3.  Incorporate relevant and trending Web3 hashtags.
    4.  Mention 1-2 relevant projects or influencers if applicable.
    5.  Add strategic emojis to increase readability and appeal.
    6.  End with a clear and compelling call-to-action (e.g., ask a question, encourage retweets).
    7.  Format as a single tweet or a short, numbered thread (2-3 tweets) if the content is longer.
    
    Return ONLY the rewritten content.`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config,
    });
    return response.text;
  },
  
  generateABVariations: async (optimizedText: string) => {
    const ai = getAIClient();
    const prompt = `You are an expert A/B tester for social media content.
    Given the following optimized tweet/thread, generate 2 distinct variations to test.

    Original Content:
    ---
    ${optimizedText}
    ---

    Create two variations with different approaches:
    -   **Variation A (More Direct & Punchy):** Use a more assertive tone. Get straight to the point.
    -   **Variation B (More Inquisitive & Engaging):** Use a question as a hook. Encourage more conversation.

    Format your response as a JSON object with two keys: "variationA" and "variationB".
    {
      "variationA": "Your direct and punchy version here...",
      "variationB": "Your inquisitive and engaging version here..."
    }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                variationA: { type: Type.STRING },
                variationB: { type: Type.STRING }
            },
            required: ['variationA', 'variationB']
        }
      }
    });
    
    try {
      return JSON.parse(response.text);
    } catch(e) {
      console.error("Failed to parse A/B variations JSON:", e);
      return { variationA: "Error generating variation A.", variationB: "Error generating variation B." };
    }
  },

  generateImagePrompt: async (textContent: string) => {
    const ai = getAIClient();
    const prompt = `Based on the following tweet content, create a short, visually descriptive prompt for an AI image generator (like Imagen or DALL-E). The prompt should capture the essence and mood of the tweet. Focus on objects, atmosphere, and style. Don't describe the tweet itself, but the image it would be paired with.

    Tweet Content:
    ---
    ${textContent}
    ---

    Return ONLY the image generation prompt.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    return response.text;
  },

  generateGifPrompt: async (textContent: string) => {
    const ai = getAIClient();
    const prompt = `Based on the following tweet content, create a short, visually descriptive prompt for an AI video generator to create a looping GIF-like video. The prompt should describe a scene, action, and mood.

    Tweet Content:
    ---
    ${textContent}
    ---

    Return ONLY the video generation prompt.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    return response.text;
  },

  analyzeImage: async (base64Image: string, mimeType: string) => {
    const ai = getAIClient();
    const imagePart = {
      inlineData: { data: base64Image, mimeType },
    };
    const textPart = {
      text: "Analyze this image and describe it in a way that would be compelling for a tweet. What is happening? What is the mood? What are the key objects? Suggest 1-2 relevant hashtags."
    };
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [imagePart, textPart] },
    });
    return response.text;
  },
  
  generateImage: async (prompt: string) => {
    const ai = getAIClient();
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: `A high-detail, visually stunning image for a twitter post about web3. ${prompt}`,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: '16:9',
        },
    });
    const base64ImageBytes = response.generatedImages[0].image.imageBytes;
    return `data:image/jpeg;base64,${base64ImageBytes}`;
  },

  editImage: async (base64Image: string, mimeType: string, prompt: string) => {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: { data: base64Image, mimeType } },
                { text: prompt },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE],
        },
    });
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }
    throw new Error("No image was generated from the edit request.");
  },
  
  generateGif: async (prompt: string) => {
    const ai = getAIClient();
    
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: `A short, looping, silent, visually engaging video suitable for a social media post, in the style of a GIF. Prompt: ${prompt}`,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '1:1'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }
    
    if (operation.error) {
        throw new Error(`Video generation failed: ${operation.error.message}`);
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    
    if (!downloadLink) {
      throw new Error("Video generation failed, no download link found.");
    }
    
    return `${downloadLink}&key=${API_KEY}`;
  },

  chat: async (history: { role: string, parts: { text: string }[] }[], newMessage: string) => {
    const ai = getAIClient();
    const chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      history: history,
    });
    const response = await chat.sendMessage({ message: newMessage });
    return response.text;
  },

  search: async (query: string) => {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Provide a concise and up-to-date summary for the following query: "${query}". Include key facts, figures, and recent developments. Format your response as clean markdown.`,
      config: {
        tools: [{googleSearch: {}}],
      },
    });
    
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    return {
      summary: response.text,
      sources: groundingChunks
        .map((chunk: any) => chunk.web)
        .filter((web: any) => web && web.uri)
    };
  },
  
  quickResponse: async (prompt: string) => {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: prompt,
    });
    return response.text;
  }
};