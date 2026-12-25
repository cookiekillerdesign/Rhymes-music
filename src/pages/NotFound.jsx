import { Link } from "react-router-dom";
import { NOT_FOUND_SEO } from "../lib/seo";
import { useSeo } from "../lib/useSeo";

export default function NotFound() {
  // noindex: адрес вида /artist/нет-такого сервер отдаёт с кодом 200, в индекс ему не нужно
  useSeo(NOT_FOUND_SEO);
  return (
    <main className="notfound wrap">
      <h1 className="h-xl">404</h1>
      <p>Такой страницы нет. Возможно, артист сменил адрес или ссылка устарела.</p>
      <Link className="btn btn--accent" to="/artists">Все артисты</Link>
    </main>
  );
}
