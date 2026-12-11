"use server";

import { refresh } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function setNotifyEmail(enabled: boolean) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return;
  await db.user.update({ where: { id: userId }, data: { notifyEmail: enabled } });
  refresh();
}
