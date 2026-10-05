import { GoogleGenerativeAI } from "@google/generative-ai";

// Inicializa o SDK usando a chave de API que virá do arquivo .env
const apiKey = process.env.GEMINI_API_KEY;

let genAI: GoogleGenerativeAI | null = null;
if (apiKey) {
  genAI = new GoogleGenerativeAI(apiKey);
}

// Essa função será chamada quando quisermos gerar uma resposta da IA
export async function generateAIResponse(userMessage: string, chatHistory: any[] = []): Promise<string> {
  if (!genAI) {
    throw new Error("Chave da API do Gemini (GEMINI_API_KEY) não configurada no .env");
  }

  // Aqui estamos escolhendo o modelo 'gemini-1.5-flash', que é rápido e tem tier gratuito
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  try {
    const result = await model.generateContent(userMessage);
    const response = result.response;
    return response.text();
  } catch (error) {
    console.error("Erro ao gerar resposta da IA:", error);
    return "Desculpe, estou com instabilidade no sistema no momento. Por favor, tente novamente mais tarde.";
  }
}
