"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { userRepository } from "@/lib/db/repositories/user.repository";
import { createSession, deleteSession } from "@/lib/auth/session";

export type LoginState = { error?: string } | null;

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;

  if (!username || !password) {
    return { error: "Preencha usuário e senha." };
  }

  const user = await userRepository.findByUsername(username);

  if (!user || !user.active) {
    return { error: "Usuário ou senha inválidos." };
  }

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    return { error: "Usuário ou senha inválidos." };
  }

  await createSession({
    userId: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
  });

  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await deleteSession();
  redirect("/login");
}

