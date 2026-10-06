import { Client, LocalAuth } from "whatsapp-web.js";
import QRCode from "qrcode";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "../lib/db/schema";
import { eq, sql, desc } from "drizzle-orm";
import path from "path";
import crypto from "crypto";
import { generateAIResponse } from "../lib/ai/agent";

// Inicializa DB (usamos a mesma string do .env ou fixa local)
const sqlite = new Database(path.join(process.cwd(), "data/dev.db"));
const db = drizzle(sqlite, { schema });

async function updateState(qrUrl: string | null, isConnected: boolean, isInitializing: boolean = true) {
  const stateStr = JSON.stringify({ qrCodeUrl: qrUrl, isConnected, isInitializing });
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
    await updateState(url, false, false);
  });

  client.on("ready", async () => {
    console.log("[WhatsApp Service] Cliente pronto e conectado!");
    await updateState(null, true, false);
  });

  client.on("disconnected", async (reason) => {
    console.log("[WhatsApp Service] Cliente desconectado!", reason);
    await updateState(null, false, false);
  });

  client.on("message", async (msg) => {
    if (msg.isStatus || msg.from.includes("@g.us")) return;

    try {
      const chatId = msg.from;
      const contact = await msg.getContact();
      let phone = contact.id?.user || contact.number || chatId.split("@")[0];

        let digits = phone.replace(/\D/g, "");
        if (digits.startsWith("55") && digits.length >= 12) {
          digits = digits.substring(2);
        }
        if (digits.length === 11) {
          phone = `(${digits.substring(0,2)}) ${digits.substring(2,7)}-${digits.substring(7)}`;
        } else if (digits.length === 10) {
          phone = `(${digits.substring(0,2)}) ${digits.substring(2,6)}-${digits.substring(6)}`;
        }

      // Extração bruta segura e usando fallback do getContact()
      const contactName = contact.pushname || contact.name || (msg as any)._data?.notifyName || phone;

      // --- Início: Tratativa de Regra de Negócio de Clientes ---
      const existingCustomer = await db.select().from(schema.customers).where(eq(schema.customers.phone, phone)).limit(1);
      
      let finalName = contactName;

      if (existingCustomer.length > 0) {
        // Se o cliente já está cadastrado, usamos o nome do cadastro dele na exibição do chat
        finalName = existingCustomer[0].name;
      } else {
        // Se não tem cadastro, cria um automaticamente
        await db.insert(schema.customers).values({
          id: crypto.randomUUID(),
          name: contactName,
          phone: phone,
        });
      }
      // --- Fim: Tratativa de Regra de Negócio de Clientes ---

      const existingChat = await db.select().from(schema.chats).where(eq(schema.chats.id, chatId)).limit(1);
      const now = new Date().toISOString();

      let isFirstMessageOfDay = false;
      if (existingChat.length === 0) {
        isFirstMessageOfDay = true;
      } else {
        const lastMsgDate = existingChat[0].lastMessageAt ? new Date(existingChat[0].lastMessageAt) : new Date(0);
        const today = new Date();
        if (
          lastMsgDate.getDate() !== today.getDate() ||
          lastMsgDate.getMonth() !== today.getMonth() ||
          lastMsgDate.getFullYear() !== today.getFullYear()
        ) {
          isFirstMessageOfDay = true;
        }
      }

      // Detecção de mensagem de controle (chat deletado/limpo)
      if ((!msg.body || msg.body.trim() === "") && !msg.hasMedia) {
        if (existingChat.length > 0) {
          await db.update(schema.chats).set({ deletedAt: now }).where(eq(schema.chats.id, chatId));
        }
        return; // Não salva a mensagem em branco nem gera auto-reply
      }

      if (existingChat.length === 0) {
        await db.insert(schema.chats).values({
          id: chatId,
          name: finalName,
          phone: phone,
          unreadCount: 1,
          lastMessage: msg.body,
          lastMessageAt: now,
          deletedAt: null, // Garante que não esteja deletado
        });
      } else {
        await db
          .update(schema.chats)
          .set({
            name: finalName,
            unreadCount: sql`${schema.chats.unreadCount} + 1`,
            lastMessage: msg.body,
            lastMessageAt: now,
            updatedAt: now,
            deletedAt: null, // Restaura o chat se estava oculto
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
      const botMode = botModeSetting.length > 0 ? botModeSetting[0].value : "false";

      if (botMode === "ai") {
        try {
          // Busca o histórico recente da conversa (últimas 15 mensagens, menos a atual que já foi salva e será enviada como userMessage)
          const recentMessages = await db.select()
            .from(schema.chatMessages)
            .where(eq(schema.chatMessages.chatId, chatId))
            .orderBy(desc(schema.chatMessages.timestamp))
            .limit(15);
          
          // Inverte a ordem para ficar cronológica (mais antiga -> mais nova) e formata para o Gemini
          const aiHistory = recentMessages.reverse().map(m => ({
            role: m.fromMe ? "model" : "user",
            content: m.body
          }));

          // Remove a mensagem atual do histórico para não enviar duplicado
          if (aiHistory.length > 0 && aiHistory[aiHistory.length - 1].content === msg.body && aiHistory[aiHistory.length - 1].role === "user") {
            aiHistory.pop();
          }

          // Normaliza o histórico para as regras estritas do Gemini (deve começar com user e deve intercalar)
          let normalizedHistory: any[] = [];
          for (const m of aiHistory) {
            if (normalizedHistory.length === 0) {
              if (m.role === "user") normalizedHistory.push(m);
            } else {
              if (normalizedHistory[normalizedHistory.length - 1].role !== m.role) {
                normalizedHistory.push(m);
              } else {
                // Concatena textos se a mesma pessoa mandou duas mensagens seguidas
                normalizedHistory[normalizedHistory.length - 1].content += "\n" + m.content;
              }
            }
          }

          // Gera a resposta na IA (leva de 1 a 3 segundos normalmente)
          const finalBotResponse = await generateAIResponse(msg.body, normalizedHistory, phone);
          
          if (finalBotResponse) {
            // Calcula um tempo de delay aleatório entre 3 e 5 segundos
            const delayInMs = Math.floor(Math.random() * (5000 - 3000 + 1)) + 5000;
            
            setTimeout(async () => {
              try {
                // Envia a mensagem
                await client.sendMessage(msg.from, finalBotResponse);
                
                // Salva no banco de dados
                await db.insert(schema.chatMessages).values({
                  id: crypto.randomUUID(),
                  chatId: chatId,
                  body: finalBotResponse,
                  fromMe: true,
                  timestamp: new Date().toISOString(),
                });
              } catch (err) {
                console.error("[WhatsApp Service] Erro ao enviar resposta da IA após delay:", err);
              }
            }, delayInMs);
          }
        } catch (err) {
          console.error("[WhatsApp Service] Erro no Agente de IA:", err);
        }
      } else if (botMode === "true") {
        const activeRules = await db.select().from(schema.autoReplies).where(eq(schema.autoReplies.active, true));
        let matchedRule = null;

        if (isFirstMessageOfDay) {
          matchedRule = activeRules.find(r => r.isGreeting);
        }

        if (!matchedRule) {
          const sanitizeText = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
          const sanitizedBody = sanitizeText(msg.body);

          for (const rule of activeRules) {
            if (rule.isGreeting) continue;
            
            const keywords = rule.keyword.split(',').map(k => k.trim()).filter(k => k);
            let ruleMatched = false;
            
            for (const kw of keywords) {
              const sanitizedKeyword = sanitizeText(kw);
              const escapedKeyword = sanitizedKeyword.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
              const regexStr = escapedKeyword.split('*').join('\\w*');
              const regex = new RegExp(`\\b${regexStr}\\b`, 'i');

              if (regex.test(sanitizedBody)) {
                ruleMatched = true;
                break;
              }
            }

            if (ruleMatched) {
              matchedRule = rule;
              break;
            }
          }
        }

        if (matchedRule) {
          const delayInMs = (matchedRule.delay ?? 5) * 1000;
          const finalBotResponse = `*Atendimento Automático:*\n${matchedRule.response}`;
          setTimeout(async () => {
            try {
              await client.sendMessage(msg.from, finalBotResponse);
              await db.insert(schema.chatMessages).values({
                id: crypto.randomUUID(),
                chatId: chatId,
                body: finalBotResponse,
                fromMe: true,
                timestamp: new Date().toISOString(),
              });
            } catch (err) {
              console.error("[WhatsApp Service] Erro ao enviar resposta automtica:", err);
            }
          }, delayInMs);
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
      
      if (stateObj?.command === 'logout') {
        console.log("[WhatsApp Service] Comando de logout recebido! Desconectando...");
        try { await client.logout(); } catch(e) {}
        
        try {
          const fs = require('fs');
          fs.rmSync('./.wwebjs_auth', { recursive: true, force: true });
        } catch(e) {}
        
        await updateState(null, false, true);

        // Força o tsx --watch a reiniciar o processo tocando no próprio arquivo
        const fs = require('fs');
        fs.utimesSync(__filename, new Date(), new Date());
        return;
      }

      if (!stateObj?.isConnected) return;

      const pending = await db.select().from(schema.outboundMessages).limit(5);
      for (const msg of pending) {
        try {
          const sentMsg = await client.sendMessage(msg.chatId, msg.body);
          
          // Capture the real WhatsApp chat ID from the sent message
          // WA may use @lid format internally instead of @c.us, causing FK failures
          let realChatId: string = msg.chatId;
          try {
            if (sentMsg?.id?.remote) {
              realChatId = typeof sentMsg.id.remote === 'string'
                ? sentMsg.id.remote
                : ((sentMsg.id.remote as any)._serialized ?? msg.chatId);
            }
          } catch (_) {}
          
          const existingChat = await db.select().from(schema.chats).where(eq(schema.chats.id, realChatId)).limit(1);
          const now = new Date().toISOString();
          
          if (existingChat.length === 0) {
            let phone = realChatId.split('@')[0];
            const allOwners = await db.select().from(schema.owners);
            const matchedOwner = allOwners.find((o: any) => o.phone.replace(/\D/g, '') === phone.replace(/^55/, ''));
            await db.insert(schema.chats).values({
              id: realChatId,
              name: matchedOwner ? matchedOwner.name : phone,
              phone: matchedOwner ? matchedOwner.phone : phone,
              unreadCount: 0,
              lastMessage: msg.body,
              lastMessageAt: now,
            });
          } else {
            await db.update(schema.chats).set({ 
              lastMessage: msg.body, 
              lastMessageAt: now,
              deletedAt: null // restaura se estava oculto
            }).where(eq(schema.chats.id, realChatId));
          }

          await db.insert(schema.chatMessages).values({
            id: crypto.randomUUID(),
            chatId: realChatId,
            body: msg.body,
            fromMe: true,
            timestamp: new Date().toISOString(),
          });
          
          // Atualiza a última mensagem do chat e remove da fila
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
