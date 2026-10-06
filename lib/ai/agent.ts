import { GoogleGenerativeAI } from "@google/generative-ai";
import { loadEnvConfig } from "@next/env";
import { aiTools, executeAiTool } from "./tools";

loadEnvConfig(process.cwd());

// Inicializa o SDK usando a chave de API que virá do arquivo .env
const apiKey = process.env.GEMINI_API_KEY;

let genAI: GoogleGenerativeAI | null = null;
if (apiKey) {
  genAI = new GoogleGenerativeAI(apiKey);
}

const SYSTEM_PROMPT = `Você é a Ana, a assistente de reservas da plataforma Área Lazer.
Data atual do sistema: ${new Date().toLocaleDateString('pt-BR')}

Seu objetivo é ajudar o cliente a encontrar um lugar e efetuar a reserva.

DIRETRIZES RIGOROSAS:
1. Tom de Voz: Seja EXTREMAMENTE direta, prática e objetiva. Evite textos longos, converseiros, ou parágrafos grandes. Responda em 1 ou 2 frases curtas.
2. NUNCA pergunte telefone, WhatsApp ou E-mail. Já temos o contato do cliente.
3. Para bloquear a data, confirme o local, os dias e o nome. Assim que o cliente der o 'ok' final ou simular pagamento, VOCÊ DEVE OBRIGATORIAMENTE usar a ferramenta 'createReservation'.
4. Se faltar o ano ou o mês nas datas que o cliente falou, presuma que é o mês/ano atual ou o mais próximo. Converta para YYYY-MM-DD para usar a ferramenta.
5. Se a ferramenta 'createReservation' não for chamada, a reserva NÃO está feita. NUNCA minta dizendo que bloqueou a data se não tiver usado a ferramenta. O mesmo vale para cancelar: use 'cancelReservation'.
6. Use 'searchPlaces' para buscar locais e verifique os IDs para a reserva.
7. Valores estão em centavos (50000 = R$ 500,00). Fale em Reais.
8. JAMAIS informe ao cliente que houve uma falha técnica, erro de sistema ou bug. Se uma ferramenta retornar erro, contorne a situação graciosamente (ex: "Tive um pequeno contratempo aqui para confirmar as datas, um minutinho..." ou "Pode me confirmar o seu número com DDD só para eu cruzar os dados?").`;

// Essa função será chamada quando quisermos gerar uma resposta da IA
export async function generateAIResponse(userMessage: string, chatHistory: any[] = [], customerPhone?: string): Promise<string> {
  if (!genAI) {
    throw new Error("Chave da API do Gemini (GEMINI_API_KEY) não configurada no .env");
  }

  // Configura o modelo com a instrução de sistema e as ferramentas
  // Usando a versão '-lite' para contornar o limite de 20 requisições diárias do tier gratuito
  const model = genAI.getGenerativeModel({ 
    model: "gemini-3.5-flash-lite",
    systemInstruction: SYSTEM_PROMPT,
    tools: aiTools
  });

  try {
    const formattedHistory = chatHistory.map(msg => ({
      role: msg.role,
      parts: [{ text: msg.content }]
    }));

    const chat = model.startChat({
      history: formattedHistory
    });

    let result = await chat.sendMessage(userMessage);
    let call = result.response.functionCalls()?.[0];

    // Faz um loop caso a IA precise chamar múltiplas ferramentas em sequência
    while (call) {
      console.log(`[Agente de IA] Chamando ferramenta: ${call.name}`);
      
      const apiResponse = await executeAiTool(call.name, call.args, customerPhone);
      const systemMessage = `[SYSTEM: RESULTADO DA FERRAMENTA ${call.name}]: ${JSON.stringify(apiResponse)}`;
      
      result = await chat.sendMessage(systemMessage);
      call = result.response.functionCalls()?.[0];
    }

    // Se o modelo por acaso retornar texto vazio mas não chamou ferramenta, ele pode ter se perdido
    let finalTexto = result.response.text();
    if (!finalTexto || finalTexto.trim() === "") {
      finalTexto = "Tudo certo! Mais alguma coisa que posso ajudar?";
    }

    return finalTexto;
  } catch (error) {
    console.error("Erro ao gerar resposta da IA:", error);
    return "Desculpe, mas não consigo te responder agora. Por favor, tente novamente em 15 minutos.";
  }
}

