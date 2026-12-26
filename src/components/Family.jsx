import { Link } from "react-router-dom";
import { FAMILY } from "../data/content";
import { ArtistPhoto } from "./Media";
import { Icon } from "./Icons";
import { RevealTitle } from "./Reveal";

/* Финал главной: три входа в лейбл — косые панели под углом логотипа, под курсором заливаются жёлтым */
export default function Family({ artists }) {
  return (
    <section className="section family" aria-labelledby="h-family">
      <div className="wrap section__head">
        <RevealTitle className="h-xl" as="h2" id="h-family">{["Вступай", "в семью"]}</RevealTitle>
      </div>
      <ul className="family__doors">
        {FAMILY.map((door) => {
          const artist = artists.find((a) => a.slug === door.photo);
          return (
            <li key={door.title} className="entry">
              <div className="entry__photo" aria-hidden="true">
                {artist?.photo && <ArtistPhoto artist={artist} alt="" sizes="(max-width: 900px) 100vw, 60vw" />}
              </div>
              <div className="entry__body">
                <h3>{door.title}</h3>
                <p>{door.text}</p>
                {/* Ссылка растянута на всю панель (::after), почта остаётся отдельной ссылкой поверх */}
                <Link className="entry__cta" to={door.href}><span>{door.cta}</span><Icon name="arrow" size={20} /></Link>
                <a className="entry__mail" href={`mailto:${door.email}`}>{door.email}</a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
