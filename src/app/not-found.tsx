import Link from "next/link";
import { Wordmark } from "@/components/Brand";

export default function NotFound() {
  return (
    <div className="nf wrap">
      <Wordmark className="nf-word" />
      <p className="eyebrow">404</p>
      <h1 className="display display-xl">Сторінку не знайдено</h1>
      <p className="muted">Можливо, посилання змінилося. Загляньте в каталог — там уся колекція хутра.</p>
      <Link href="/catalog" className="btn btn-pink">
        До каталогу
      </Link>
    </div>
  );
}
