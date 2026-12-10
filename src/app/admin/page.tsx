import type { Metadata } from "next";
import { isAuthed, usingDefaultPassword } from "@/lib/admin-auth";
import { editorRows, canWrite } from "@/lib/overrides-store";
import { CATEGORIES } from "@/lib/catalog";
import { AdminApp } from "./AdminApp";
import { Login } from "./Login";
import "./admin.css";

export const metadata: Metadata = { title: "Адмін · Каталог", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAuthed())) return <Login usingDefault={usingDefaultPassword()} />;
  const rows = await editorRows();
  return (
    <AdminApp
      rows={rows}
      cats={CATEGORIES.map((c) => ({ id: c.id, name: c.name }))}
      readOnly={!canWrite()}
      usingDefault={usingDefaultPassword()}
    />
  );
}
