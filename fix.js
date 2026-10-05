const fs = require('fs');
const path = require('path');

function fixChatsIndex(filepath, isOwner) {
  let content = fs.readFileSync(filepath, 'utf8');
  let newQuery;
  
  if (isOwner) {
    newQuery = `
function normalizePhone(phone) {
  if (!phone) return "";
  let num = phone.replace(/\\D/g, "");
  if (num.startsWith("55") && num.length > 11) {
    num = num.substring(2);
  }
  return num;
}

export default async function ChatsIndexPage() {
  await requirePermission("ATENDIMENTOS_VER");

  const allOwners = await db.select({ phone: owners.phone }).from(owners);
  const ownerPhones = new Set(allOwners.map(o => normalizePhone(o.phone)));

  const rawChats = await db
    .select({ chat: chats, customerDeletedAt: customers.deletedAt })
    .from(chats)
    .leftJoin(customers, eq(chats.phone, customers.phone))
    .where(isNull(chats.deletedAt))
    .orderBy(desc(chats.lastMessageAt));

  const chatListRaw = rawChats.filter(c => ownerPhones.has(normalizePhone(c.chat.phone)));`;
  } else {
    newQuery = `
function normalizePhone(phone) {
  if (!phone) return "";
  let num = phone.replace(/\\D/g, "");
  if (num.startsWith("55") && num.length > 11) {
    num = num.substring(2);
  }
  return num;
}

export default async function ChatsIndexPage() {
  await requirePermission("ATENDIMENTOS_VER");

  const allOwners = await db.select({ phone: owners.phone }).from(owners);
  const ownerPhones = new Set(allOwners.map(o => normalizePhone(o.phone)));

  const rawChats = await db
    .select({ chat: chats, customerDeletedAt: customers.deletedAt })
    .from(chats)
    .leftJoin(customers, eq(chats.phone, customers.phone))
    .where(isNull(chats.deletedAt))
    .orderBy(desc(chats.lastMessageAt));

  const chatListRaw = rawChats.filter(c => !ownerPhones.has(normalizePhone(c.chat.phone)));`;
  }
  
  content = content.replace(/export default async function ChatsIndexPage\(\) \{[\s\S]*?\.orderBy\(desc\(chats\.lastMessageAt\)\);/, newQuery.trim());
  
  fs.writeFileSync(filepath, content);
  console.log('Modified index', filepath);
}

fixChatsIndex('c:/Projetos/mvp-area-lazer/app/dashboard/chats/page.tsx', false);
fixChatsIndex('c:/Projetos/mvp-area-lazer/app/dashboard/owner-chats/page.tsx', true);
