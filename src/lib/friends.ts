/**
 * Amigos: alta, aceptación y los precios que se cruzan. La lógica está en src/lib/domain/friends.ts.
 *
 * Nuvora aún no tiene servidor entre usuarios: un amigo nuevo queda «pendiente» y, en la demo,
 * se puede simular que acepta. Al aceptar, sus precios de ejemplo se generan a partir de lo que tú compras.
 */
import { prisma } from "./db";
import { currentUserId } from "./userContext";
import { loadExpenses, me, pricePoints } from "./expenses";
import { demoFriendPrices, FRIEND_COLORS, friendCode, friendDeals, normalizeFriendCode, pricesIShare } from "./domain/friends";

export async function myFriendCode() {
  return friendCode((await me()).id);
}

export async function friendsOverview(now = new Date()) {
  const [friends, mine, code] = await Promise.all([
    prisma.friend.findMany({ orderBy: [{ status: "asc" }, { createdAt: "asc" }], include: { _count: { select: { prices: true } } } }),
    loadExpenses().then(pricePoints),
    myFriendCode(),
  ]);
  const active = friends.filter((f) => f.status === "AMIGO");
  const shared = await prisma.friendPrice.findMany({ where: { friendId: { in: active.map((f) => f.id) } } });
  const deals = friendDeals(mine, shared, now);
  const iShare = pricesIShare(mine, now);
  return {
    code,
    friends,
    active: active.length,
    deals,
    yearly: deals.reduce((s, x) => s + x.yearlySaving, 0),
    iShare,
    iShareStores: new Set(iShare.map((p) => p.merchantKey)).size,
    sharingWith: active.filter((f) => f.shareMine).length,
  };
}

/** Lo justo para «Qué hacer ahora» y las preguntas: las ofertas, sin quién las vio. */
export async function friendDealsNow(now = new Date()) {
  const active = await prisma.friend.findMany({ where: { status: "AMIGO" }, select: { id: true } });
  if (!active.length) return [];
  const [mine, shared] = await Promise.all([loadExpenses().then(pricePoints), prisma.friendPrice.findMany({ where: { friendId: { in: active.map((f) => f.id) } } })]);
  return friendDeals(mine, shared, now);
}

export async function addFriend(name: string, rawCode: string) {
  const n = name.trim();
  if (!n) throw new Error("¿Cómo se llama tu amigo?");
  const code = normalizeFriendCode(rawCode);
  if (!code) throw new Error("El código tiene este formato: NUV-XXXX-XXXX. Tu amigo lo ve en su Nuvora, en Amigos.");
  if (code === (await myFriendCode())) throw new Error("Ese es tu propio código.");
  if (await prisma.friend.findFirst({ where: { code } })) throw new Error("Ya tienes a esa persona entre tus amigos.");
  const count = await prisma.friend.count();
  return prisma.friend.create({ data: { userId: await currentUserId(),  name: n, code, color: FRIEND_COLORS[count % FRIEND_COLORS.length] } });
}

/** Solo para la demo: simula que el amigo acepta y le carga precios de ejemplo. */
export async function simulateAccept(id: string, now = new Date()) {
  const f = await prisma.friend.findUniqueOrThrow({ where: { id } });
  const prices = demoFriendPrices(f.name, pricePoints(await loadExpenses()), now);
  await prisma.$transaction([
    prisma.friendPrice.deleteMany({ where: { friendId: id } }),
    prisma.friend.update({ where: { id }, data: { status: "AMIGO", acceptedAt: now } }),
    prisma.friendPrice.createMany({ data: prices.map((p) => ({ ...p, friendId: id })) }),
  ]);
}

export async function setShareMine(id: string, share: boolean) {
  await prisma.friend.update({ where: { id }, data: { shareMine: share } });
}

/** Dejar de ser amigos: se borran también todos los precios suyos que tenías. */
export async function removeFriend(id: string) {
  await prisma.friend.delete({ where: { id } });
}
