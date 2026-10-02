import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ─── Usuários ────────────────────────────────────────────────────────────────
export const users = sqliteTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role", { enum: ["ADMIN", "OPERATOR"] })
    .notNull()
    .default("OPERATOR"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

// ─── Grupos de acesso ────────────────────────────────────────────────────────
export const groups = sqliteTable("groups", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull().unique(),
  description: text("description"),
  icon: text("icon").notNull().default("Shield"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

// ─── Permissões por grupo (M:N) ───────────────────────────────────────────────
// As permissões são chaves estáticas definidas em lib/auth/permissions.ts
export const groupPermissions = sqliteTable(
  "group_permissions",
  {
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    permission: text("permission").notNull(),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.permission] })]
);

// ─── Usuários em grupos (M:N) ─────────────────────────────────────────────────
export const userGroups = sqliteTable(
  "user_groups",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.groupId] })]
);

// ─── Types ───────────────────────────────────────────────────────────────────
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserRole = "ADMIN" | "OPERATOR";

export type Group = typeof groups.$inferSelect;
export type NewGroup = typeof groups.$inferInsert;


// — Locais (Estabelecimentos) —
export const places = sqliteTable("places", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  address: text("address").notNull(),
  maxCapacity: integer("max_capacity").notNull(),
  price: integer("price").notNull(),
  ownerName: text("owner_name").notNull(),
  ownerPhone: text("owner_phone").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export type Place = typeof places.$inferSelect;
export type NewPlace = typeof places.$inferInsert;

// — Clientes —
export const customers = sqliteTable("customers", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  document: text("document"), // CPF ou CNPJ
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;

// — Reservas —
export const reservations = sqliteTable("reservations", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  placeId: text("place_id")
    .notNull()
    .references(() => places.id, { onDelete: "restrict" }),
  customerId: text("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "restrict" }),
  date: text("date").notNull(), // Formato YYYY-MM-DD
  startTime: text("start_time").notNull(), // HH:MM
  endTime: text("end_time").notNull(), // HH:MM
  status: text("status", { enum: ["PENDENTE", "CONFIRMADA", "CANCELADA", "CONCLUIDA"] })
    .notNull()
    .default("PENDENTE"),
  paymentStatus: text("payment_status", { enum: ["PENDENTE", "SINAL_PAGO", "TOTAL_PAGO", "REEMBOLSADO"] })
    .notNull()
    .default("PENDENTE"),
  amount: integer("amount").notNull(), // Valor acordado em centavos
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export type Reservation = typeof reservations.$inferSelect;
export type NewReservation = typeof reservations.$inferInsert;

// — Atendimento (WhatsApp) —
export const chats = sqliteTable("chats", {
  id: text("id").primaryKey(), // ID do WhatsApp (ex: 5511999999999@c.us)
  name: text("name"), // Nome no WhatsApp ou nome do cliente vinculado
  phone: text("phone"), // Número de telefone
  unreadCount: integer("unread_count").notNull().default(0),
  lastMessage: text("last_message"),
  lastMessageAt: text("last_message_at"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const chatMessages = sqliteTable("chat_messages", {
  id: text("id").primaryKey(), // ID da mensagem no WhatsApp
  chatId: text("chat_id")
    .notNull()
    .references(() => chats.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  fromMe: integer("from_me", { mode: "boolean" }).notNull(),
  timestamp: text("timestamp").notNull(),
});

export type Chat = typeof chats.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;

// — Regras de Respostas Automáticas (WhatsApp) —
export const autoReplies = sqliteTable("auto_replies", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  keyword: text("keyword").notNull(),
  response: text("response").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export type AutoReply = typeof autoReplies.$inferSelect;

export const systemSettings = sqliteTable("system_settings", {
  key: text("key").primaryKey(),
  value: text("value"),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const outboundMessages = sqliteTable("outbound_messages", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  chatId: text("chat_id").notNull(),
  body: text("body").notNull(),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

