import { GoogleGenAI, Modality, Part } from '@google/genai';
import { UploadedImage, GeneratedResult, BackgroundInput, StyleInput, Framing, AspectRatio } from '../types';

const MODEL_NAME = 'gemini-2.5-flash-image-preview';
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const buildMasterPrompt = (
    productCount: number,
    background: BackgroundInput,
    style: StyleInput,
    framing: Framing,
    aspectRatio: AspectRatio
): string => {
    let step = 1;
    let imageCounter = 1; // To keep track of image order
    const promptParts: string[] = [];
  
    const ordinal = (num: number): string => {
        const s = ["th", "st", "nd", "rd"];
        const v = num % 100;
        return num + (s[(v - 20) % 10] || s[v] || s[0]);
    };

    promptParts.push(`Create a new, photorealistic image based on these elements:`);
  
    // 1. Model
    promptParts.push(`${step}. **Primary Subject:** Use the person from the *${ordinal(imageCounter)} image* provided. It is crucial to maintain their exact face, hair, and body features. Pay close attention to how they are wearing any existing accessories or headwear (like a hijab) and replicate that style unless a new item replaces it. Do not change the person. Adapt their pose to fit the new clothing and background naturally.`);
    step++;
    imageCounter++;
  
    // 2. Apparel
    if (productCount > 0) {
      const plural = productCount > 1;
      promptParts.push(`${step}. **Clothes (Apparel & Accessories):** Dress the primary subject in the following item${plural ? 's' : ''}:`);
      for (let i = 0; i < productCount; i++) {
          promptParts.push(`  - The item from the *${ordinal(imageCounter)} image*.`);
          imageCounter++;
      }
      step++;
    }
  
    // 3. Background
    if (background.type === 'text' && typeof background.value === 'string' && background.value.trim()) {
      promptParts.push(`${step}. **Background Setting:** Place the fully dressed subject in a new setting described as: "${background.value}".`);
      step++;
    } else if (background.type === 'image' && background.value) {
      promptParts.push(`${step}. **Background Setting:** Use the *${ordinal(imageCounter)} image* as the background for the scene.`);
      step++;
      imageCounter++;
    }
  
    // 4. Style
    if ((style.type === 'text' && style.value.trim()) || (style.type === 'image' && style.value)) {
        if (style.type === 'text' && typeof style.value === 'string' && style.value.trim()) {
            promptParts.push(`${step}. **Image Style:** Adopt the following style: "${style.value}".`);
        } else if (style.type === 'image' && style.value) {
            promptParts.push(`${step}. **Image Style:** Adopt the style, lighting, and mood from the *${ordinal(imageCounter)} image*.`);
            imageCounter++;
        }
        step++;
    }

    // 5. Output Format
    const framingText = framing === 'full-body' ? 'full-body' : 'half-body (waist-up)';
    promptParts.push(`${step}. **Final Output Instructions:**`);
    promptParts.push(`  - **Realism:** The final image must be photorealistic.`);
    promptParts.push(`  - **Framing:** The subject should be framed as a ${framingText} shot.`);
    promptParts.push(`  - **Aspect Ratio:** The final image **must** have a strict aspect ratio of ${aspectRatio}. It is critical that you ignore the aspect ratios of the input images and generate a new image with the specified ${aspectRatio} ratio.`);
  
    return promptParts.join('\n\n');
};

const handleApiError = (error: unknown): Error => {
    console.error('Error with Gemini API:', error);
    let errorMessage = "An unexpected error occurred. Please try again.";
    if (error instanceof Error) {
        if (error.message.toLowerCase().includes('quota') || error.message.includes('RESOURCE_EXHAUSTED')) {
            errorMessage = "You have exceeded the request limit. Please wait a moment and try again.";
        } else {
            errorMessage = error.message;
        }
    }
    return new Error(errorMessage);
};

export const editStyledImage = async (
  imageToEdit: UploadedImage,
  prompt: string
): Promise<GeneratedResult> => {
  try {
    const allParts: Part[] = [
      { inlineData: { data: imageToEdit.base64, mimeType: imageToEdit.mimeType } },
      { text: prompt },
    ];

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: { parts: allParts },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    const result: GeneratedResult = { imageUrl: null, text: null };

    if (response.candidates && response.candidates.length > 0) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64ImageBytes = part.inlineData.data;
          result.imageUrl = `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        } else if (part.text) {
          result.text = part.text;
        }
      }
    }

    if (!result.imageUrl) {
      throw new Error("The AI did not return an edited image. Please try adjusting your prompt.");
    }

    return result;

  } catch (error) {
    throw handleApiError(error);
  }
};


export const generateStyledImage = async (
  modelImage: UploadedImage,
  productImages: UploadedImage[],
  background: BackgroundInput,
  style: StyleInput,
  framing: Framing,
  aspectRatio: AspectRatio
): Promise<GeneratedResult> => {
  try {
    const allParts: Part[] = [];

    // 1. Model Image
    allParts.push({ inlineData: { data: modelImage.base64, mimeType: modelImage.mimeType } });

    // 2. Product Images
    productImages.forEach(img => {
      allParts.push({ inlineData: { data: img.base64, mimeType: img.mimeType } });
    });

    // 3. Background Image (if provided)
    if (background.type === 'image' && background.value) {
      const img = background.value as UploadedImage;
      allParts.push({ inlineData: { data: img.base64, mimeType: img.mimeType } });
    }

    // 4. Style Image (if provided)
    if (style.type === 'image' && style.value) {
      const img = style.value as UploadedImage;
      allParts.push({ inlineData: { data: img.base64, mimeType: img.mimeType } });
    }

    const masterPrompt = buildMasterPrompt(productImages.length, background, style, framing, aspectRatio);

    // 5. Text Prompt
    allParts.push({ text: masterPrompt });


    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: { parts: allParts },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    const result: GeneratedResult = { imageUrl: null, text: null };

    if (response.candidates && response.candidates.length > 0) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64ImageBytes = part.inlineData.data;
          result.imageUrl = `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        } else if (part.text) {
          result.text = part.text;
        }
      }
    }

    if (!result.imageUrl) {
        throw new Error("The AI did not return an image. Please try adjusting your inputs.");
    }
    
    return result;

  } catch (error) {
    throw handleApiError(error);
  }
};