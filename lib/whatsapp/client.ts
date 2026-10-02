import { Client, LocalAuth } from "whatsapp-web.js";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { chats, chatMessages, autoReplies } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";

type WaState = {
  qrCodeUrl: string | null;
  isConnected: boolean;
  isInitializing: boolean;
};

const globalForWa = global as unknown as { 
  waClient: Client | undefined;
  waState: WaState | undefined;
};

export const getWaState = () => {
  if (!globalForWa.waState) {
    globalForWa.waState = {
      qrCodeUrl: null,
      isConnected: false,
      isInitializing: false,
    };
  }
  return globalForWa.waState;
};

export const getWaClient = () => {
  const state = getWaState();

  if (!globalForWa.waClient) {
    console.log("[WhatsApp] Iniciando cliente...");
    state.isInitializing = true;

    const client = new Client({
      authStrategy: new LocalAuth({ dataPath: "./.wwebjs_auth" }),
      puppeteer: {
        executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      },
    });

    client.on("qr", async (qr) => {
      console.log("[WhatsApp] QR Code recebido!");
      state.qrCodeUrl = await QRCode.toDataURL(qr);
      state.isConnected = false;
      state.isInitializing = false;
    });

    client.on("ready", () => {
      console.log("[WhatsApp] Cliente pronto e conectado!");
      state.isConnected = true;
      state.qrCodeUrl = null;
      state.isInitializing = false;
    });

    client.on("disconnected", (reason) => {
      console.log("[WhatsApp] Cliente desconectado!", reason);
      state.isConnected = false;
      state.qrCodeUrl = null;
      globalForWa.waClient = undefined;
    });

    client.on("message", async (msg) => {
      // Ignorar mensagens de status ou grupos no MVP
      if (msg.isStatus || msg.id.remote.includes("@g.us")) return;

      const chat = await msg.getChat();
      const contact = await msg.getContact();

      // Upsert do Chat no banco
      const existingChat = await db.select().from(chats).where(eq(chats.id, chat.id._serialized)).limit(1);
      
      const now = new Date().toISOString();

      if (existingChat.length === 0) {
        await db.insert(chats).values({
          id: chat.id._serialized,
          name: contact.name || contact.pushname || contact.number,
          phone: contact.number,
          unreadCount: 1,
          lastMessage: msg.body,
          lastMessageAt: now,
        });
      } else {
        await db.update(chats)
          .set({
            name: contact.name || contact.pushname || contact.number, // Atualiza nome se disponível
            unreadCount: sql`${chats.unreadCount} + 1`,
            lastMessage: msg.body,
            lastMessageAt: now,
            updatedAt: now,
          })
          .where(eq(chats.id, chat.id._serialized));
      }

      // Inserir a mensagem
      await db.insert(chatMessages).values({
        id: msg.id._serialized,
        chatId: chat.id._serialized,
        body: msg.body,
        fromMe: false,
        timestamp: now,
      });

      console.log(`[WhatsApp] Mensagem salva de ${contact.number}: ${msg.body}`);

      // Respostas Automáticas
      // 1. Puxa as regras ativas
      const activeRules = await db.select().from(autoReplies).where(eq(autoReplies.active, true));
      const bodyLower = msg.body.toLowerCase();
      
      let matchedRule = null;
      for (const rule of activeRules) {
        if (bodyLower.includes(rule.keyword.toLowerCase())) {
          matchedRule = rule;
          break; // Pega o primeiro match
        }
      }

      if (matchedRule) {
        await client.sendMessage(msg.from, matchedRule.response);
        await db.insert(chatMessages).values({
          id: `auto_${msg.id._serialized}`,
          chatId: chat.id._serialized,
          body: matchedRule.response,
          fromMe: true,
          timestamp: new Date().toISOString(),
        });
      } else if (existingChat.length === 0) {
        // Se for a primeira mensagem da pessoa (novo chat) e não bateu com nenhuma regra, 
        // manda a saudação padrão.
        const defaultGreeting = "Olá, tudo bem? Já te atendo em um minuto!";
        await client.sendMessage(msg.from, defaultGreeting);
        
        await db.insert(chatMessages).values({
          id: `auto_greet_${msg.id._serialized}`,
          chatId: chat.id._serialized,
          body: defaultGreeting,
          fromMe: true,
          timestamp: new Date().toISOString(),
        });
      }
    });

    client.initialize().catch(err => {
      console.error("[WhatsApp] Erro na inicialização:", err);
      state.isInitializing = false;
    });

    globalForWa.waClient = client;
  }

  return globalForWa.waClient;
};

// Auto-iniciar em background se estivermos no ambiente do servidor Next.js, mas não rodar no build
if (typeof window === "undefined" && process.env.NODE_ENV !== "production") {
  // Chamada inicial preguiçosa para gerar o QR/conectar logo ao ligar o Next.js
  // Descomente caso queira ligar automaticamente com o npm run dev
  // getWaClient();
}
