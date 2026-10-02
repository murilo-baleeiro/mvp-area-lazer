import { Client, LocalAuth } from "whatsapp-web.js";
import QRCode from "qrcode";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "../lib/db/schema";
import { eq, sql } from "drizzle-orm";
import path from "path";
import crypto from "crypto";

// Inicializa DB (usamos a mesma string do .env ou fixa local)
const sqlite = new Database(path.join(process.cwd(), "data/dev.db"));
const db = drizzle(sqlite, { schema });

async function updateState(qrUrl: string | null, isConnected: boolean) {
  const stateStr = JSON.stringify({ qrCodeUrl: qrUrl, isConnected, isInitializing: false });
  const existing = await db.select().from(schema.systemSettings).where(eq(schema.systemSettings.key, "wa_state"));
  if (existing.length === 0) {
    await db.insert(schema.systemSettings).values({ key: "wa_state", value: stateStr });
  } else {
    await db
      .update(schema.systemSettings)
      .set({ value: stateStr, updatedAt: new Date().toISOString() })
      .where(eq(schema.systemSettings.key, "wa_state"));
  }
}

async function run() {
  console.log("[WhatsApp Service] Iniciando o serviço isolado...");
  await updateState(null, false);

  // Forçar Modo Manual como padrão ao iniciar/reiniciar a aplicação
  const botModeSetting = await db.select().from(schema.systemSettings).where(eq(schema.systemSettings.key, "auto_reply_mode")).limit(1);
  if (botModeSetting.length === 0) {
    await db.insert(schema.systemSettings).values({ key: "auto_reply_mode", value: "false" });
  } else {
    await db.update(schema.systemSettings).set({ value: "false", updatedAt: new Date().toISOString() }).where(eq(schema.systemSettings.key, "auto_reply_mode"));
  }

  const client = new Client({
    authStrategy: new LocalAuth({ dataPath: "./.wwebjs_auth" }),
    puppeteer: {
      executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    },
  });

  client.on("qr", async (qr) => {
    console.log("[WhatsApp Service] QR Code recebido!");
    const url = await QRCode.toDataURL(qr);
    await updateState(url, false);
  });

  client.on("ready", async () => {
    console.log("[WhatsApp Service] Cliente pronto e conectado!");
    await updateState(null, true);
  });

  client.on("disconnected", async (reason) => {
    console.log("[WhatsApp Service] Cliente desconectado!", reason);
    await updateState(null, false);
  });

  client.on("message", async (msg) => {
    if (msg.isStatus || msg.from.includes("@g.us")) return;

    try {
      const chatId = msg.from;
      const phone = chatId.split("@")[0];

      // Extração bruta segura (ignora funções vulneráveis a layout do WWebJS)
      const contactName = (msg as any)._data?.notifyName || phone;

      const existingChat = await db.select().from(schema.chats).where(eq(schema.chats.id, chatId)).limit(1);
      const now = new Date().toISOString();

      if (existingChat.length === 0) {
        await db.insert(schema.chats).values({
          id: chatId,
          name: contactName,
          phone: phone,
          unreadCount: 1,
          lastMessage: msg.body,
          lastMessageAt: now,
        });
      } else {
        await db
          .update(schema.chats)
          .set({
            name: contactName,
            unreadCount: sql`${schema.chats.unreadCount} + 1`,
            lastMessage: msg.body,
            lastMessageAt: now,
            updatedAt: now,
          })
          .where(eq(schema.chats.id, chatId));
      }

      await db.insert(schema.chatMessages).values({
        id: crypto.randomUUID(),
        chatId: chatId,
        body: msg.body,
        fromMe: false,
        timestamp: now,
      });

      console.log(`[WhatsApp Service] Mensagem salva de ${phone}: ${msg.body}`);

      // Lógica de Resposta Automática (Bot Mode)
      const botModeSetting = await db.select().from(schema.systemSettings).where(eq(schema.systemSettings.key, "auto_reply_mode")).limit(1);
      const isBotEnabled = botModeSetting.length > 0 && botModeSetting[0].value === "true";

      if (isBotEnabled) {
        const activeRules = await db.select().from(schema.autoReplies).where(eq(schema.autoReplies.active, true));
        const bodyLower = msg.body.toLowerCase();
        let matchedRule = null;
        for (const rule of activeRules) {
          if (bodyLower.includes(rule.keyword.toLowerCase())) {
            matchedRule = rule;
            break;
          }
        }

        if (matchedRule) {
          await client.sendMessage(msg.from, matchedRule.response);
          await db.insert(schema.chatMessages).values({
            id: crypto.randomUUID(),
            chatId: chatId,
            body: matchedRule.response,
            fromMe: true,
            timestamp: new Date().toISOString(),
          });
        }
      }
    } catch (err) {
      console.error("[WhatsApp Service] Erro ao processar mensagem:", err);
    }
  });

  client.initialize().catch(console.error);

  // Fila de Envio Manual (Mensagens criadas pelo atendente na plataforma)
  setInterval(async () => {
    try {
      const stateSetting = await db.select().from(schema.systemSettings).where(eq(schema.systemSettings.key, "wa_state")).limit(1);
      const stateObj = stateSetting.length > 0 && stateSetting[0].value ? JSON.parse(stateSetting[0].value) : null;
      
      if (!stateObj?.isConnected) return;

      const pending = await db.select().from(schema.outboundMessages).limit(5);
      for (const msg of pending) {
        try {
          await client.sendMessage(msg.chatId, msg.body);
          
          await db.insert(schema.chatMessages).values({
            id: crypto.randomUUID(),
            chatId: msg.chatId,
            body: msg.body,
            fromMe: true,
            timestamp: new Date().toISOString(),
          });
          
          // Atualiza a última mensagem do chat e remove da fila
          await db.update(schema.chats).set({ lastMessage: msg.body, lastMessageAt: new Date().toISOString() }).where(eq(schema.chats.id, msg.chatId));
          await db.delete(schema.outboundMessages).where(eq(schema.outboundMessages.id, msg.id));
        } catch (e) {
          console.error(`[WhatsApp Service] Falha ao enviar mensagem manual para ${msg.chatId}`, e);
          // Opcionalmente: Incrementar um campo de tentativas e excluir se falhar muito. Por hora, deleta em caso de erro para não travar a fila.
          await db.delete(schema.outboundMessages).where(eq(schema.outboundMessages.id, msg.id));
        }
      }
    } catch (err) {
      // ignore
    }
  }, 2000);

  // Tratamento para fechar o Puppeteer (Edge) corretamente quando o servidor for parado (Ctrl+C)
  process.on('SIGINT', async () => {
    console.log("[WhatsApp Service] Desligando robô e limpando processos...");
    try {
      await client.destroy();
    } catch(e) {}
    process.exit(0);
  });
}

run();
