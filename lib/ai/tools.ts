import { FunctionDeclaration, SchemaType } from "@google/generative-ai";
import { placeRepository } from "@/lib/db/repositories/place.repository";
import { reservationRepository } from "@/lib/db/repositories/reservation.repository";
import { customerRepository } from "@/lib/db/repositories/customer.repository";

// 1. Definição da interface das ferramentas para o Gemini
export const searchPlacesTool: FunctionDeclaration = {
  name: "searchPlaces",
  description: "Busca na base de dados os locais/espaços de lazer disponíveis para locação. Útil para responder quais lugares estão disponíveis, preços e capacidades.",
  parameters: {
    type: SchemaType.OBJECT,
    properties: {
      minCapacity: {
        type: SchemaType.INTEGER,
        description: "Capacidade mínima de pessoas que o local precisa comportar.",
      },
    },
    required: [],
  },
};

export const createReservationTool: FunctionDeclaration = {
  name: "createReservation",
  description: "Cria uma reserva real no sistema. Deve ser chamada APENAS quando o cliente já confirmou o local, as datas e efetuou o pagamento ou confirmou definitivamente.",
  parameters: {
    type: SchemaType.OBJECT,
    properties: {
      placeId: { type: SchemaType.STRING, description: "ID do local escolhido (retornado na busca)." },
      startDate: { type: SchemaType.STRING, description: "Data de início no formato YYYY-MM-DD." },
      endDate: { type: SchemaType.STRING, description: "Data de término no formato YYYY-MM-DD." },
      startTime: { type: SchemaType.STRING, description: "Hora de início no formato HH:MM (padrão 08:00 se for diária)." },
      endTime: { type: SchemaType.STRING, description: "Hora de término no formato HH:MM (padrão 18:00 se for diária)." },
      amount: { type: SchemaType.INTEGER, description: "Valor total acordado em centavos (ex: 40000 para R$ 400,00)." },
    },
    required: ["placeId", "startDate", "endDate", "startTime", "endTime", "amount"],
  },
};

export const cancelReservationTool: FunctionDeclaration = {
  name: "cancelReservation",
  description: "Cancela uma reserva existente do cliente. Se o cliente não especificar a data, chame esta função sem parâmetros para cancelar a reserva mais recente.",
  parameters: {
    type: SchemaType.OBJECT,
    properties: {
      startDate: { type: SchemaType.STRING, description: "Opcional. Data de início (YYYY-MM-DD)." },
    },
    required: [],
  },
};

// Array de tools que será passado para o modelo
export const aiTools = [{
  functionDeclarations: [searchPlacesTool, createReservationTool, cancelReservationTool],
}];

// 2. Execução real da função no nosso banco de dados
export async function executeAiTool(name: string, args: any, customerPhone?: string) {
  if (name === "searchPlaces") {
    try {
      const allPlaces = await placeRepository.findAll();
      
      let filtered = allPlaces;
      if (args.minCapacity) {
        filtered = allPlaces.filter(p => p.maxCapacity >= args.minCapacity);
      }

      return {
        places: filtered.map(p => ({
          id: p.id,
          nome: p.name,
          capacidade_maxima: p.maxCapacity,
          preco_centavos: p.price,
          tipo_cobranca: p.priceType,
          endereco: p.address
        }))
      };
    } catch (error) {
      console.error("Erro ao buscar locais:", error);
      return { error: "Não foi possível consultar os locais no momento." };
    }
  }

  if (name === "createReservation") {
    try {
      if (!customerPhone) return { error: "Telefone do cliente não identificado para criar a reserva." };

      // Precisamos do ID do cliente no banco
      const customer = await customerRepository.findByPhone(customerPhone);
      if (!customer) {
        return { error: "Cliente não encontrado no sistema. Peça para ele confirmar o telefone com DDD." };
      }

      // Cria a reserva
      const novaReserva = await reservationRepository.create({
        placeId: args.placeId,
        customerId: customer.id,
        startDate: args.startDate,
        endDate: args.endDate,
        startTime: args.startTime || "08:00",
        endTime: args.endTime || "18:00",
        amount: args.amount,
        status: "CONFIRMADA",
        paymentStatus: "TOTAL_PAGO", // Se a IA só chama aqui depois do "pagamento" simulado
      });

      console.log(`[Agente de IA] Reserva criada com sucesso! ID: ${novaReserva.id}`);

      // Dispara as mensagens de notificação (Cliente e Proprietário)
      try {
        const { db } = await import("@/lib/db");
        const { outboundMessages, owners } = await import("@/lib/db/schema");
        const { eq } = await import("drizzle-orm");

        const place = await placeRepository.findById(args.placeId);
        if (place) {
          const ownerRecord = await db.select().from(owners).where(eq(owners.id, place.ownerId)).limit(1);
          const formatCurrency = (val: any) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val / 100);
          const formatDate = (dateStr: string) => dateStr.split('-').reverse().join('/');

          if (ownerRecord.length > 0) {
            const owner = ownerRecord[0];
            const msgOwner = `🎊 *Nova Reserva Realizada (via IA)!*\n\nOlá ${owner.name}, a assistente virtual agendou uma nova locação!\n\n🏡 *Local:* ${place.name}\n👤 *Cliente:* ${customer.name}\n📅 *Data:* ${formatDate(args.startDate)} a ${formatDate(args.endDate)}\n⏰ *Horário:* ${args.startTime || "08:00"} às ${args.endTime || "18:00"}\n💰 *Valor Acordado:* ${formatCurrency(args.amount)}\n\n🔑 *Atenção:* Organize a entrega das chaves ou o acesso ao local.`;
            
            let cleanPhone = owner.phone.replace(/\D/g, "");
            if (cleanPhone.length <= 11) cleanPhone = "55" + cleanPhone;
            await db.insert(outboundMessages).values({ chatId: cleanPhone + "@c.us", body: msgOwner });
          }

          if (customer.phone) {
            let customerCleanPhone = customer.phone.replace(/\D/g, "");
            if (customerCleanPhone.length <= 11) customerCleanPhone = "55" + customerCleanPhone;
            const customerMsg = `✅ *Reserva Confirmada!*\n\nOlá ${customer.name}! Passando para confirmar os detalhes oficiais da sua reserva:\n\n🏡 *Local:* ${place.name}\n📍 *Endereço:* ${place.address}\n📅 *Data:* ${formatDate(args.startDate)} a ${formatDate(args.endDate)}\n⏰ *Horário:* ${args.startTime || "08:00"} às ${args.endTime || "18:00"}\n💰 *Valor:* ${formatCurrency(args.amount)}\n\nQualquer dúvida, é só me chamar aqui!`;
            await db.insert(outboundMessages).values({ chatId: customerCleanPhone + "@c.us", body: customerMsg });
          }
        }
      } catch (notifyErr) {
        console.error("Erro ao agendar notificações automáticas da IA:", notifyErr);
      }
      
      return { 
        success: true, 
        message: "Reserva criada com sucesso no banco de dados!", 
        reservationId: novaReserva.id 
      };
    } catch (error) {
      console.error("Erro ao criar reserva:", error);
      return { error: "Falha ao criar reserva no banco de dados." };
    }
  }

  if (name === "cancelReservation") {
    try {
      if (!customerPhone) return { error: "Telefone do cliente não identificado." };

      const customer = await customerRepository.findByPhone(customerPhone);
      if (!customer) {
        return { error: "Cliente não encontrado no sistema." };
      }

      const { db } = await import("@/lib/db");
      const { reservations } = await import("@/lib/db/schema");
      const { eq, and, sql } = await import("drizzle-orm");

      let query = db.select().from(reservations).where(and(
        eq(reservations.customerId, customer.id),
        eq(reservations.status, "CONFIRMADA")
      )).orderBy(sql`${reservations.createdAt} DESC`);

      const ativas = await query;

      if (ativas.length === 0) {
        return { error: "Nenhuma reserva confirmada foi encontrada para cancelar." };
      }

      // Se a IA passou data, tenta achar a exata, senao cancela a mais recente
      let alvo = ativas[0];
      if (args.startDate) {
        const exata = ativas.find(r => r.startDate === args.startDate);
        if (exata) alvo = exata;
      }

      await reservationRepository.update(alvo.id, { status: "CANCELADA" });
      console.log(`[Agente de IA] Reserva ${alvo.id} cancelada com sucesso!`);

      return { success: true, message: `Reserva do dia ${alvo.startDate} cancelada com sucesso!` };
    } catch (error) {
      console.error("Erro ao cancelar reserva:", error);
      return { error: "Falha ao cancelar reserva no banco de dados." };
    }
  }

  return { error: `Função ${name} desconhecida.` };
}
