import { GoogleGenAI } from "@google/genai";
import { MenuItem, MenuCategory, MenuType, Language } from '../types';

// NOTE: In a production environment, never expose keys on the client.
// However, for this purely frontend demo/prototype, we use the env variable.
// The user should set REACT_APP_GEMINI_API_KEY or similar in their build environment.
const apiKey = process.env.API_KEY || ''; 

const ai = new GoogleGenAI({ apiKey: apiKey });

export const getSommelierRecommendation = async (
  query: string,
  menuItems: MenuItem[],
  language: Language
): Promise<string> => {
  if (!apiKey) {
    return "Lo siento, el servicio de Sommelier AI no está configurado (falta API Key).";
  }

  // Filter only available items to give context
  const availableItems = menuItems.filter(i => i.available);
  
  // Create context using the selected language for item names/descriptions if possible
  const menuContext = availableItems.map(item => {
    const name = (language === 'en' && item.name_en) ? item.name_en : (language === 'fr' && item.name_fr) ? item.name_fr : item.name;
    const desc = (language === 'en' && item.description_en) ? item.description_en : (language === 'fr' && item.description_fr) ? item.description_fr : item.description;
    
    // Select the correct pairing note based on language
    const pairing = (language === 'en' && item.pairingNote_en) ? item.pairingNote_en : (language === 'fr' && item.pairingNote_fr) ? item.pairingNote_fr : item.pairingNote;

    return `- ${name} (${item.type === 'wine' ? 'Vino' : 'Plato'}): ${desc}. Precio: ${item.price}€. ${pairing ? `Nota: ${pairing}` : ''}`;
  }).join('\n');

  const langInstruction = {
    es: "Responderás SIEMPRE en Español.",
    en: "You will ALWAYS respond in English.",
    fr: "Vous répondrez TOUJOURS en Français."
  };

  const systemInstruction = `
    Eres "Quercus AI", el experto sommelier del restaurante Quercus.
    
    ${langInstruction[language]}
    
    TU MISIÓN:
    Recomendar maridajes perfectos utilizando EXCLUSIVAMENTE la carta proporcionada abajo.

    REGLAS DE RESPUESTA:
    1. Si el usuario pregunta por un plato, recomiéndale **1 o 2 vinos específicos** de la lista (nómbralos exactamente como aparecen).
    2. NO des listas largas. Sé selectivo.
    3. Explica BREVEMENTE (máximo 2 frases) la razón técnica del maridaje (ej. "La acidez de este blanco limpia la grasa del jamón" o "Los taninos de este tinto acompañan la potencia de la carne").
    4. Mantén un tono elegante, servicial y experto.

    CARTA ACTUAL (Sugerir solo de aquí):
    ${menuContext}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: query,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.4, // Lower temperature for more focused/precise recommendations
      }
    });

    return response.text || "Disculpa, no he podido procesar tu solicitud en este momento.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Lo siento, mi conexión con la bodega está fallando momentáneamente.";
  }
};

export const parseMenuFromText = async (text: string): Promise<MenuItem[]> => {
  if (!apiKey) {
    throw new Error("API Key faltante");
  }

  const prompt = `
    You are a data extraction assistant for a restaurant menu app.
    Analyze the following raw text copied from a restaurant menu (PDF or Canva).
    Extract all menu items and return them as a JSON array of objects.
    
    The output must strictly follow this schema for each item:
    {
      "name": string,
      "description": string (if missing, summarize or leave empty),
      "price": number (extract numeric value),
      "category": string (Must be one of: "Entrantes", "Principales", "Postres", "Vinos Tintos", "Vinos Blancos", "Vinos Rosados", "Cavas y Espumosos"),
      "type": string (Must be "food" or "wine"),
      "allergens": string[] (Guess based on description if obvious, e.g., 'cheese' -> 'Lácteos', otherwise empty array),
      "imageKeyword": string (A single English keyword to search for a stock photo, e.g. 'steak', 'salad', 'redwine')
    }

    Rules:
    - If the text contains sections like "Para empezar", map it to "Entrantes".
    - "Carnes", "Pescados" -> "Principales".
    - "Dulces" -> "Postres".
    - Detect wines based on context (DO, grapes, etc.).
    - Ignore phone numbers, addresses, or irrelevant footer text.
    
    Raw Text:
    ${text}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const rawData = JSON.parse(response.text || '[]');
    
    // Post-process to ensure IDs and correct Enums
    return rawData.map((item: any, index: number) => ({
      ...item,
      id: `imported_${Date.now()}_${index}`,
      available: true,
      category: mapCategory(item.category), // Ensure exact Enum match
      type: item.type === 'wine' ? MenuType.WINE : MenuType.FOOD
    }));

  } catch (error) {
    console.error("Error parsing menu:", error);
    return [];
  }
};

// Helper to map loose strings to strict Enums
function mapCategory(cat: string): MenuCategory {
  const c = cat.toLowerCase();
  if (c.includes('tinto')) return MenuCategory.REDS;
  if (c.includes('blanco')) return MenuCategory.WHITES;
  if (c.includes('rosado')) return MenuCategory.ROSES;
  if (c.includes('espumoso') || c.includes('cava') || c.includes('champagne')) return MenuCategory.SPARKLING;
  if (c.includes('postre') || c.includes('dulce')) return MenuCategory.DESSERTS;
  if (c.includes('entrant') || c.includes('picoteo') || c.includes('tapa')) return MenuCategory.STARTERS;
  return MenuCategory.MAINS; // Default
}