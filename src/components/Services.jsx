import { useState } from "react";
import { Link } from "react-router-dom";
import { SERVICE_SHOWCASE } from "../data/content";
import { scrollToTarget } from "../lib/scroll";
import { RevealTitle } from "./Reveal";
import { Icon } from "./Icons";

/*
 * «Уникальный сервис для артистов». Активная карточка заливается фирменным жёлтым:
 * на компьютере — по наведению мыши, на телефоне и с клавиатуры — по тапу и фокусу.
 */
function ServiceCta({ cta }) {
  const inner = (
    <>
      <span className="service__icon" aria-hidden="true"><Icon name={cta.play ? "play" : "arrow"} size={14} /></span>
      {cta.label}
    </>
  );
  if (cta.external) return <a className="service__cta" href={cta.href}>{inner}</a>;
  // Якорь на главной: если блок клипов уже на странице — плавно едем к нему
  const onClick = (e) => {
    const hash = cta.href.split("#")[1];
    const target = hash && document.getElementById(hash);
    if (target) { e.preventDefault(); scrollToTarget(target); }
  };
  return <Link className="service__cta" to={cta.href} onClick={onClick}>{inner}</Link>;
}

export default function Services({ title = ["Уникальный сервис", "для артистов"], id = "services" }) {
  const [active, setActive] = useState(0);
  return (
    <section className="section wrap services" aria-labelledby={`h-${id}`}>
      <div className="section__head" id={`h-${id}`}>
        <RevealTitle className="h-xl" as="h2">{title}</RevealTitle>
      </div>
      <ul className="services__grid">
        {SERVICE_SHOWCASE.map((s, i) => (
          <li
            key={s.title}
            className={`service ${active === i ? "is-active" : ""}`}
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            onPointerDown={() => setActive(i)}
            onFocus={() => setActive(i)}
          >
            <h3 className="service__title">{s.title}</h3>
            <i className="service__line" aria-hidden="true" />
            <p className="service__text">{s.text}</p>
            <ServiceCta cta={s.cta} />
          </li>
        ))}
      </ul>
    </section>
  );
}
