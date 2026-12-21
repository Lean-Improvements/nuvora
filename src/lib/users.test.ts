import { describe, expect, it } from "vitest";
import { scopeArgs } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { normalizeEmail, validateRegistration } from "./users";

describe("solo tus datos", () => {
  it("filtra las lecturas y escrituras por el usuario", () => {
    expect(scopeArgs("Invoice", "findMany", { where: { status: "OK" } }, "u1")).toEqual({ where: { status: "OK", userId: "u1" } });
    expect(scopeArgs("Invoice", "update", { where: { id: "x" }, data: { status: "OK" } }, "u1").where).toEqual({ id: "x", userId: "u1" });
    expect(scopeArgs("Budget", "deleteMany", undefined, "u1")).toEqual({ where: { userId: "u1" } });
  });

  it("no deja que el filtro del usuario se sobrescriba", () => {
    expect(scopeArgs("Invoice", "findMany", { where: { userId: "otro" } }, "u1").where).toEqual({ userId: "u1" });
  });

  it("asigna las altas al usuario", () => {
    expect(scopeArgs("Goal", "create", { data: { name: "Viaje", userId: "otro" } }, "u1").data).toEqual({ name: "Viaje", userId: "u1" });
    expect(scopeArgs("Income", "createMany", { data: [{ amount: 1 }, { amount: 2 }] }, "u1").data).toEqual([
      { amount: 1, userId: "u1" },
      { amount: 2, userId: "u1" },
    ]);
    expect(scopeArgs("Budget", "upsert", { where: { id: "b" }, create: { category: "Ropa" }, update: {} }, "u1")).toMatchObject({
      where: { id: "b", userId: "u1" },
      create: { category: "Ropa", userId: "u1" },
    });
  });

  it("filtra los modelos hijos por el dueño del padre", () => {
    expect(scopeArgs("InvoiceLine", "findMany", { where: { articleId: "a" } }, "u1").where).toEqual({ articleId: "a", invoice: { userId: "u1" } });
    expect(scopeArgs("FriendPrice", "deleteMany", { where: { friendId: "f" } }, "u1").where).toEqual({ friendId: "f", friend: { userId: "u1" } });
  });

  it("no toca los modelos sin dueño", () => {
    expect(scopeArgs("User", "findMany", { where: { email: "a@b.c" } }, "u1")).toEqual({ where: { email: "a@b.c" } });
  });
});

describe("contraseñas", () => {
  it("verifica la buena y rechaza las demás", async () => {
    const h = await hashPassword("secreto-largo");
    expect(h).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(await verifyPassword("secreto-largo", h)).toBe(true);
    expect(await verifyPassword("otra-cosa", h)).toBe(false);
    expect(await verifyPassword("secreto-largo", null)).toBe(false);
    expect(await verifyPassword("secreto-largo", "basura")).toBe(false);
  });

  it("cada hash lleva su propia sal", async () => {
    expect(await hashPassword("igual-igual")).not.toBe(await hashPassword("igual-igual"));
  });
});

describe("registro", () => {
  it("normaliza el correo", () => {
    expect(normalizeEmail("  Ana@Ejemplo.ES ")).toBe("ana@ejemplo.es");
  });

  it("pide nombre, correo válido y 8 caracteres", () => {
    expect(validateRegistration({ name: "", email: "no-es-correo", password: "corta" })).toEqual({
      name: "¿Cómo te llamas?",
      email: "Escribe un correo válido.",
      password: "La contraseña necesita al menos 8 caracteres.",
    });
    expect(validateRegistration({ name: "Ana", email: "ana@ejemplo.es", password: "suficiente" })).toEqual({});
  });
});

describe("correo de verificación", () => {
  it("lleva el enlace y escapa el nombre", async () => {
    const { verificationMail } = await import("./mail");
    const m = verificationMail("ana@ejemplo.es", "Ana <b>López</b>", "http://localhost:3000/verificar?token=abc");
    expect(m.subject).toContain("Confirma tu correo");
    expect(m.text).toContain("http://localhost:3000/verificar?token=abc");
    expect(m.html).toContain('href="http://localhost:3000/verificar?token=abc"');
    expect(m.html).not.toContain("<b>López</b>");
  });
});
