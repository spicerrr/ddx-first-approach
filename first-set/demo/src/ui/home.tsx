import { useState, type Ref } from "react";
import { asset, Icon } from "./graphics";
import { SceneButton } from "./scene-button";
import type { Training } from "./screens";
import "./home.css";

type Heading = Ref<HTMLHeadingElement>;
type TrainingLink = (target: Training) => void;
export type ClubTab = "home" | "calendar" | "action" | "start-point";

export function ClubHeader({ home }: { home: () => void }) {
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="site-header club-header">
      <div className="shell header-inner">
        <SceneButton type="button" className="wordmark" onActivate={home} aria-label="DDX Fitness — главная">
          <strong>DDX</strong><span>FITNESS</span>
        </SceneButton>
        <SceneButton type="button" className="icon-button club-bell" onActivate={() => setShowNotifications(!showNotifications)}
          aria-label="Уведомления" aria-expanded={showNotifications} aria-controls="club-notifications">
          <Icon name="bell" size={22} />
        </SceneButton>
        <div className="club-notifications" id="club-notifications" hidden={!showNotifications} role="status">
          Новых уведомлений нет
        </div>
      </div>
    </header>
  );
}

export function ClubNavigation({ tab, go, training }: { tab: ClubTab; go: (tab: ClubTab) => void; training: TrainingLink }) {
  return (
    <nav className="club-navigation" aria-label="Разделы DDX Fitness">
      <SceneButton type="button" aria-current={tab === "home" || tab === "start-point" ? "page" : undefined} onActivate={() => go("home")}>
        <Icon name="home" size={21} /><span>Главная</span>
      </SceneButton>
      <SceneButton type="button" aria-current={tab === "calendar" ? "page" : undefined} onActivate={() => go("calendar")}>
        <Icon name="calendar" size={21} /><span>Календарь</span>
      </SceneButton>
      <SceneButton type="button" onActivate={() => training("intro")}>
        <Icon name="gym" size={21} /><span>Тренеры</span>
      </SceneButton>
      <SceneButton type="button" aria-current={tab === "action" ? "page" : undefined} onActivate={() => go("action")}>
        <Icon name="play" size={21} /><span>Action</span>
      </SceneButton>
      <button type="button" disabled><Icon name="person" size={21} /><span>Профиль</span></button>
    </nav>
  );
}

function ApproachCard() {
  return (
    <article className="onboarding-card" aria-labelledby="approach-title" id="club-approach">
      <img className="approach-photo" src={asset("coach-neutral")} alt="" fetchPriority="high" />
      <div className="approach-copy">
        <p className="approach-kicker">Для первого визита</p>
        <h2 id="approach-title">Освойся без спешки</h2>
        <p>Четыре короткие станции помогут понять оборудование ещё до первой тренировки.</p>
      </div>
      <div className="approach-meta" aria-label="О маршруте">
        <span><Icon name="play" size={14} /> 5–7 минут</span>
        <span><Icon name="gym" size={14} /> 4 станции</span>
      </div>
    </article>
  );
}

function PromoCarousel({ training, startPoint, action }: {
  training: TrainingLink;
  startPoint: () => void;
  action: () => void;
}) {
  return (
    <section className="club-promos" aria-label="Актуальное в DDX Fitness">
      <div className="club-promo-track">
        <SceneButton type="button" className="club-promo-card promo-start" onActivate={startPoint} aria-label="Точка старта">
          <span className="club-promo-copy">
            <span>Новичкам в DDX</span>
            <strong>Точка старта</strong>
            <small>Познакомься с залом до первой тренировки</small>
            <b>Открыть <Icon name="arrow" size={14} /></b>
          </span>
          <img src={asset("coach-greeting")} alt="" fetchPriority="high" />
        </SceneButton>
        <SceneButton type="button" className="club-promo-card promo-smart" onActivate={() => training("smart-start")}>
          <span className="club-promo-copy">
            <span>Мини-группа · 30 минут</span>
            <strong>Smart Start</strong>
            <small>Попробуй тренажёры вместе с тренером</small>
            <b>Подробнее <Icon name="arrow" size={14} /></b>
          </span>
          <img src={asset("nav-mat")} alt="" />
        </SceneButton>
        <SceneButton type="button" className="club-promo-card promo-action" onActivate={action}>
          <span className="club-promo-copy">
            <span>Тренируйся где удобно</span>
            <strong>DDX Action</strong>
            <small>Видеотренировки всегда под рукой</small>
            <b>Смотреть <Icon name="arrow" size={14} /></b>
          </span>
          <img src={asset("nav-bench")} alt="" />
        </SceneButton>
      </div>
      <div className="club-promo-dots" aria-hidden="true"><i /><i /><i /></div>
    </section>
  );
}

const dayFormat = new Intl.DateTimeFormat("ru-RU", { weekday: "short" });
const fullDayFormat = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" });

function Week({ showAgenda }: { showAgenda: boolean }) {
  const [today] = useState(() => new Date());
  const [selected, setSelected] = useState(today.toDateString());
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (date.getDay() + 6) % 7 + index);
    return date;
  });
  const day = week.find((date) => date.toDateString() === selected) ?? today;

  return (
    <>
      <ul className="club-week" aria-label="Текущая неделя">
        {week.map((date) => {
          const key = date.toDateString();
          return (
            <li key={key}>
              <SceneButton type="button" aria-label={fullDayFormat.format(date)} aria-pressed={selected === key}
                aria-current={key === today.toDateString() ? "date" : undefined} onActivate={() => setSelected(key)}>
                <span>{dayFormat.format(date)}</span><strong>{date.getDate()}</strong>
              </SceneButton>
            </li>
          );
        })}
      </ul>
      {showAgenda && <p className="club-agenda" aria-live="polite">{fullDayFormat.format(day)} · в календаре пока нет тренировок</p>}
    </>
  );
}

function TrainingShortcuts({ training }: { training: TrainingLink }) {
  return (
    <div className="club-training-cards">
      <SceneButton type="button" className="club-training-card" onActivate={() => training("smart-start")}>
        <strong>Групповые<br />тренировки</strong>
        <img src={asset("nav-mat")} alt="" />
        <Icon name="chevron" size={15} />
      </SceneButton>
    </div>
  );
}

function HomePrograms({ training, action }: { training: TrainingLink; action: () => void }) {
  return (
    <div className="home-programs">
      <SceneButton type="button" className="home-program program-group" onActivate={() => training("smart-start")}>
        <span><small>В клубе</small><strong>Групповые тренировки</strong></span>
        <img src={asset("nav-mat")} alt="" />
        <Icon name="chevron" size={16} />
      </SceneButton>
      <SceneButton type="button" className="home-program program-solo" onActivate={() => training("intro")}>
        <span><small>В своём темпе</small><strong>Самостоятельные тренировки</strong></span>
        <img src={asset("dumbbells")} alt="" />
      </SceneButton>
      <SceneButton type="button" className="home-program program-video" onActivate={action}>
        <span><small>Онлайн</small><strong>Видеотренировки DDX Action</strong></span>
        <img src={asset("nav-bench")} alt="" />
      </SceneButton>
      <SceneButton type="button" className="home-ai-card" onActivate={() => training("intro")}>
        <span className="home-ai-icon"><Icon name="tip" size={24} /></span>
        <span><small>Персональный план</small><strong>Программа от ИИ-тренера</strong><em>Подберём нагрузку под твою цель</em></span>
        <Icon name="chevron" size={18} />
      </SceneButton>
    </div>
  );
}

export function Home({ heading, training, calendar, startPoint, action }: {
  heading: Heading;
  training: TrainingLink;
  calendar: () => void;
  startPoint: () => void;
  action: () => void;
}) {
  return (
    <div className="club-home">
      <h1 className="sr-only" ref={heading} tabIndex={-1}>Главная DDX Fitness</h1>
      <section className="club-stories" aria-label="Знакомство с клубом">
        <SceneButton type="button" className="club-story story-ai" onActivate={() => training("intro")}>
          <img src={asset("coach-explaining")} alt="" /><span>ИИ-тренер</span>
        </SceneButton>
        <SceneButton type="button" className="club-story story-smart" onActivate={() => training("smart-start")}>
          <img src={asset("nav-mat")} alt="" /><span>Smart Start</span>
        </SceneButton>
        <SceneButton type="button" className="club-story story-week" onActivate={calendar}>
          <Icon name="calendar" size={36} /><span>На неделе</span>
        </SceneButton>
        <SceneButton type="button" className="club-story story-action" onActivate={action} aria-label="Видеотренировки DDX Action">
          <img src={asset("nav-bench")} alt="" /><span>DDX Action</span>
        </SceneButton>
        <a className="club-story story-clubs" href="https://www.ddxfitness.ru/clubs/" target="_blank" rel="noopener noreferrer">
          <Icon name="pin" size={36} /><span>Клубы DDX</span>
        </a>
      </section>
      <PromoCarousel training={training} startPoint={startPoint} action={action} />
      <section className="club-calendar home-calendar" aria-labelledby="home-calendar-title">
        <h2 id="home-calendar-title">
          <SceneButton type="button" className="club-section-link" onActivate={calendar}>
            Мой календарь <Icon name="chevron" size={20} />
          </SceneButton>
        </h2>
        <Week showAgenda={false} />
        <p className="club-calendar-note">Добавь тренировку</p>
        <HomePrograms training={training} action={action} />
      </section>
    </div>
  );
}

export function ClubCalendar({ heading, training }: { heading: Heading; training: TrainingLink }) {
  return (
    <section className="club-subpage club-calendar">
      <h1 ref={heading} tabIndex={-1}>Мой календарь</h1>
      <Week showAgenda />
      <TrainingShortcuts training={training} />
    </section>
  );
}

export function ClubAction({ heading }: { heading: Heading }) {
  return (
    <section className="club-subpage">
      <h1 ref={heading} tabIndex={-1}>Action</h1>
      <p>Видеотренировки DDX Fitness.</p>
    </section>
  );
}

export function ClubStartPoint({ heading, begin }: { heading: Heading; begin: () => void }) {
  return (
    <section className="club-subpage club-start-point">
      <header className="start-point-intro">
        <p>Знакомство с залом</p>
        <h1 ref={heading} tabIndex={-1}>Первый подход</h1>
        <span>Если ты впервые в DDX, начни отсюда: тренер проведёт по основным зонам и поможет попробовать всё без спешки.</span>
      </header>
      <ApproachCard />
      <section className="start-point-skills" aria-labelledby="start-skills-title">
        <div><p>После маршрута</p><h2 id="start-skills-title">Ты будешь знать</h2></div>
        <ul>
          <li><span><Icon name="gym" size={18} /></span><strong>Порядок</strong><small>Куда вернуть гантели</small></li>
          <li><span><Icon name="balance" size={18} /></span><strong>Баланс</strong><small>Как собрать штангу</small></li>
          <li><span><Icon name="bench" size={18} /></span><strong>Настройка</strong><small>Как подстроить скамью</small></li>
          <li><span><Icon name="storage" size={18} /></span><strong>Пространство</strong><small>Где лежит инвентарь</small></li>
        </ul>
      </section>
      <section className="start-point-flow" aria-labelledby="start-flow-title">
        <h2 id="start-flow-title">Как всё пройдёт</h2>
        <ol>
          <li><span><Icon name="play" size={17} /></span><div><strong>Смотри на задачу</strong><small>Тренер объяснит одно действие</small></div></li>
          <li><span><Icon name="touch" size={17} /></span><div><strong>Попробуй сам</strong><small>Передвигай и настраивай оборудование</small></div></li>
          <li><span><Icon name="tip" size={17} /></span><div><strong>Проси подсказку</strong><small>Ошибаться можно — прогресс сохранится</small></div></li>
        </ol>
      </section>
      <div className="start-point-note"><Icon name="check" size={17} /><span><strong>Без оценки и спешки</strong>Маршрут можно прервать и продолжить позже.</span></div>
      <SceneButton type="button" className="button primary start-point-cta" onActivate={begin}>
        Открыть маршрут <Icon name="arrow" size={17} />
      </SceneButton>
    </section>
  );
}
