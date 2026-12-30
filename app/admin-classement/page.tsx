import { cookies } from "next/headers";
import { Login } from "@/components/admin/Login";
import { Scores } from "@/components/admin/Scores";
import { adminPassword, SESSION_COOKIE, validSession } from "@/lib/adminAuth";

export default async function AdminClassement() {
  return validSession((await cookies()).get(SESSION_COOKIE)?.value, adminPassword()) ? <Scores /> : <main className="grid min-h-dvh place-items-center p-4"><Login titre="Classement des jeux" /></main>;
}
