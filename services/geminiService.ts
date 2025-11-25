import { GoogleGenAI } from "@google/genai";
import { AspectRatio, ImageUploadState } from "../types";

export interface GlobalScenarioInputs {
  setting: string;
  anecdote: string;
  extra: string;
}

export interface PersonScenarioInput {
  action: string;
  outfit: string;
}

/**
 * Generates a new image based on source images and structured inputs using Gemini 2.5 Flash Image.
 * Supports multiple reference images with individual configurations.
 */
export const generateScenarioImage = async (
  images: ImageUploadState[],
  globalInputs: GlobalScenarioInputs,
  personInputs: Record<string, PersonScenarioInput>,
  aspectRatio: AspectRatio,
  styleElements: string[]
): Promise<string> => {
  
  // Instantiate client inside the function to ensure API_KEY is available and fresh
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Create image parts for the API
  const imageParts = images.map(img => ({
    inlineData: {
      data: img.base64,
      mimeType: img.mimeType,
    },
  }));

  // Construct Cast Description
  let castDescription = "";
  images.forEach((img, index) => {
    // Use generic identifier in prompt to avoid potential name-based safety triggers if names are famous
    const charId = `Character ${index + 1}`; 
    const pInput = personInputs[img.id] || { action: 'standing naturally', outfit: 'casual clothes' };
    
    castDescription += `
    Reference Image ${index + 1} is ${charId}.
    - Action for ${charId}: ${pInput.action}
    - Outfit for ${charId}: ${pInput.outfit}
    `;
  });

  // Construct style string from array
  const styleDescription = styleElements.length > 0 
    ? styleElements.join(", ") 
    : "Photorealistic";

  // Construct a structured prompt
  // Simplified directives to avoid IMAGE_OTHER errors caused by strict identity enforcement
  const fullPrompt = `
    Generate an image based on the provided reference images.
    
    SETTING: ${globalInputs.setting}
    SCENARIO: ${globalInputs.anecdote} ${globalInputs.extra}
    
    CHARACTERS:
    ${castDescription}

    STYLE: ${styleDescription}
    
    INSTRUCTIONS:
    - Create a coherent scene with the described setting.
    - The characters in the scene should resemble the people in the reference images.
    - Ensure characters are performing their assigned actions and wearing their assigned outfits.
    - Apply the requested visual style.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          ...imageParts,
          {
            text: fullPrompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio
        },
        // Relax safety settings to prevent blocking legitimate creative requests
        safetySettings: [
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_CIVIC_INTEGRITY', threshold: 'BLOCK_ONLY_HIGH' },
        ],
      }
    });

    const candidate = response.candidates?.[0];

    // Handle complete lack of candidates (rare, but possible on severe errors)
    if (!candidate) {
      throw new Error("De AI heeft geen antwoord gegeven. Probeer het opnieuw.");
    }

    // Handle Safety Blocks explicitly
    if (candidate.finishReason === 'SAFETY') {
      throw new Error("De afbeelding kon niet worden gegenereerd vanwege het veiligheidsfilter. Pas de prompt of de foto's aan.");
    }
    
    // Handle specific image generation refusal (IMAGE_OTHER)
    if (candidate.finishReason === 'OTHER' || (candidate.finishReason as any) === 'IMAGE_OTHER') {
        throw new Error("De afbeelding kon niet worden gegenereerd. De AI vond de combinatie van de foto en de opdracht mogelijk te complex of in strijd met het beleid. Probeer een andere omschrijving.");
    }

    const parts = candidate.content?.parts;
    
    if (!parts || parts.length === 0) {
      // If finished but no content, check finishReason
      if (candidate.finishReason && candidate.finishReason !== 'STOP') {
        throw new Error(`Generatie gestopt. Reden: ${candidate.finishReason}`);
      }
      throw new Error("De AI heeft een leeg antwoord gegeven. Probeer het opnieuw.");
    }

    // First check for image data
    for (const part of parts) {
      if (part.inlineData && part.inlineData.data) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    // If no image found, check for text (refusal reason)
    const textPart = parts.find(p => p.text);
    if (textPart && textPart.text) {
      // Clean up common refusal prefixes if possible, but showing the message is best
      throw new Error(`AI melding: "${textPart.text}"`);
    }

    throw new Error("Geen afbeeldingsdata gevonden in het antwoord.");

  } catch (error: any) {
    console.error("Gemini Generation Error:", error);
    // Propagate the error message clearly
    throw error;
  }
};