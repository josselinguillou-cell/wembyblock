import { cookies } from "next/headers";
import { Editor } from "@/components/admin/Editor";
import { Login } from "@/components/admin/Login";
import { adminPassword, SESSION_COOKIE, validSession } from "@/lib/adminAuth";

export default async function AdminVideos() {
  return validSession((await cookies()).get(SESSION_COOKIE)?.value, adminPassword()) ? <Editor /> : <main className="grid min-h-dvh place-items-center p-4"><Login /></main>;
}
