import type { Metadata } from "next";
import { isAuthed, usingDefaultPassword } from "@/lib/admin-auth";
import { editorRows, readOnly } from "@/lib/overrides-store";
import { CATEGORIES } from "@/lib/catalog";
import { AdminApp } from "./AdminApp";
import { Login } from "./Login";
import "./admin.css";

export const metadata: Metadata = { title: "Адмін · Каталог", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAuthed())) return <Login usingDefault={usingDefaultPassword()} />;
  return (
    <AdminApp
      rows={editorRows()}
      cats={CATEGORIES.map((c) => ({ id: c.id, name: c.name }))}
      readOnly={readOnly()}
      usingDefault={usingDefaultPassword()}
    />
  );
}
