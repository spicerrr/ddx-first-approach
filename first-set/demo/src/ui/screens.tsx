import { lazy, Suspense, useState, type Ref } from "react";
import { barbell, stationDetails, stations, type StationId } from "../engine/scenario";
import { completedStationCount, type Progress, type Result } from "../engine/game";
import { asset, Icon } from "./graphics";
import { SceneButton } from "./scene-button";
import { CheckBurst, FinishMedal } from "./celebration";
import { CoachMessage } from "./coach-message";
import { recordPlaytestFeedback } from "../engine/analytics";

type Heading = Ref<HTMLHeadingElement>;
export type Training = "smart-start" | "intro";

const RouteMap = lazy(() => import("./route-map"));

const routeSkills = {
  DUMBBELLS: { name: "Порядок", icon: "gym" },
  BARBELL: { name: "Баланс", icon: "balance" },
  BENCH: { name: "Настройка", icon: "bench" },
  INVENTORY: { name: "Пространство", icon: "storage" },
} as const;

export function StandaloneIntro({ heading, start }: { heading: Heading; start: () => void }) {
  return (
    <section className="standalone-intro">
      <div className="standalone-intro-copy">
        <p className="standalone-kicker">DDX Fitness · cozy puzzle</p>
        <h1 ref={heading} tabIndex={-1}>Освой зал<br /><span>через действие</span></h1>
        <p>Четыре короткие станции помогут без спешки разобраться с гантелями, штангой, скамьёй и хранением инвентаря.</p>
      </div>
      <div className="standalone-scene" aria-hidden="true">
        <img className="standalone-coach" src={asset("approach-coach")} alt="" />
        <img className="standalone-prop" data-prop="rack" src={asset("nav-rack")} alt="" />
        <img className="standalone-prop" data-prop="bench" src={asset("nav-bench")} alt="" />
        <span className="standalone-path" />
      </div>
      <ul className="standalone-benefits" aria-label="Что внутри">
        <li><Icon name="touch" size={18} /><span><strong>10–12 минут</strong> в своём темпе</span></li>
        <li><Icon name="tip" size={18} /><span><strong>Подсказки</strong> по запросу</span></li>
        <li><Icon name="check" size={18} /><span><strong>Без регистрации</strong> и оценки</span></li>
      </ul>
      <SceneButton type="button" className="button primary" onActivate={start}>
        Открыть маршрут <Icon name="arrow" />
      </SceneButton>
      <p className="standalone-note">Образовательный концепт. Он не заменяет инструктаж тренера и рекомендации по технике.</p>
    </section>
  );
}

export function Route({ heading, progress, orient, begin }: {
  heading: Heading;
  progress: Progress;
  orient: (zone: StationId) => Result;
  begin: () => void;
}) {
  const done = completedStationCount(progress);
  const [feedback, setFeedback] = useState("");
  const needsOrientation = done === 0 && !progress.orientationComplete;
  const selectZone = (zone: StationId) => {
    if (needsOrientation) {
      const result = orient(zone);
      setFeedback(result.message);
      return;
    }
    if (stations[done]?.stage === zone) begin();
  };
  return (
    <section className="route">
      <div className="game-heading">
        <h1 ref={heading} tabIndex={-1}>Маршрут</h1>
        <div className="route-counter" aria-label={`Пройдено ${done} из ${stations.length}`}>
          <span className="route-meter" aria-hidden="true">{stations.map(({ stage }, index) =>
            <i key={stage} data-step={index < done ? "done" : index === done ? "active" : undefined} />)}
          </span>
          <span><strong>{done}</strong> / {stations.length}</span>
        </div>
      </div>
      <CoachMessage tone={feedback && !progress.orientationComplete ? "hint" : progress.orientationComplete && done === 0 ? "success" : "task"}>
        {feedback || (needsOrientation ? "Осмотрись на карте и найди стойку с парными гантелями."
          : done === 0 ? "Маршрут найден. Начнём с порядка на стойке."
            : `Следующая станция — ${stations[done].title.toLowerCase()}.`)}
      </CoachMessage>
      <Suspense fallback={<div className="route-map route-map-loading" aria-label="Карта зала" />}>
        <RouteMap progress={progress} onSelect={selectZone} />
      </Suspense>
      <ol className="route-skills" aria-label="Навыки маршрута">
        {stations.map(({ stage }, index) => {
          const state = index < done ? "done" : index === done ? "current" : "locked";
          return <li key={stage} data-progress={state}>
            <span>{state === "done" ? <Icon name="check" size={14} />
              : <Icon name={routeSkills[stage].icon} size={15} />}</span>
            <small>{routeSkills[stage].name}</small>
          </li>;
        })}
      </ol>
      <SceneButton type="button" className="button primary" onActivate={begin} disabled={needsOrientation}>
        {needsOrientation ? "Найди зону гантелей" : done === 0 && progress.phase === "ready" ? "Начать станцию" : "К станции"} <Icon name="arrow" />
      </SceneButton>
    </section>
  );
}

export function SceneResult({ heading, stage, next }: { heading: Heading; stage: "DUMBBELLS" | "BARBELL"; next: () => void }) {
  const detail = stationDetails[stage];
  if (stage === "BARBELL") {
    return (
      <section className="barbell-result" aria-labelledby="scene-result-title">
        <CheckBurst />
        <h1 id="scene-result-title" tabIndex={-1} ref={heading}>{detail.lessonTitle}</h1>
        <ul aria-label="Проверка сборки">
          {([[`${barbell.targetKg} кг`, "weight"], ["Вес поровну", "balance"], [`${barbell.closedCollars} замка`, "lock"]] as const).map(([label, icon]) =>
            <li key={label}><span><Icon name="check" size={16} /></span>{label}<Icon name={icon} size={20} /></li>)}
        </ul>
        <div className="scene-result-tip">
          <Icon name="tip" size={23} />
          <p>Собирать штангу удобнее парами, начиная с тяжёлых дисков.</p>
        </div>
        <SceneButton type="button" className="button primary" onActivate={next}>{detail.nextButton} <Icon name="arrow" /></SceneButton>
      </section>
    );
  }
  return (
    <section className="scene-result" aria-labelledby="scene-result-title">
      <div className="scene-result-title">
        <CheckBurst />
        <h1 id="scene-result-title" tabIndex={-1} ref={heading}>{detail.lessonTitle}</h1>
      </div>
      <SceneButton type="button" className="button primary" onActivate={next}>{detail.nextButton} <Icon name="arrow" /></SceneButton>
    </section>
  );
}

export function Finish({ heading, onLink, startPoint, onExport, onReplay, mistakes }: {
  heading: Heading;
  onLink: (target: Training) => void;
  startPoint: () => void;
  onExport?: () => void;
  onReplay: (stage: StationId) => void;
  mistakes: Record<StationId, number>;
}) {
  const [confidence, setConfidence] = useState<number>();
  const [friction, setFriction] = useState("");
  return (
    <section className="finish">
      <header className="finish-hero">
        <FinishMedal />
        <div>
          <h1 ref={heading} tabIndex={-1}>Первый подход <span>пройден</span></h1>
          <ul className="finish-stations" aria-label="Пройденные станции">
            {stations.map(({ stage, title }) => <li key={stage}><Icon name="check" size={13} />{title}</li>)}
          </ul>
        </div>
      </header>
      <section className="finish-next" aria-labelledby="finish-next-title">
        <h2 id="finish-next-title">Выбери тренировку</h2>
        <TrainingOptions titleAs="h3" onLink={onLink} />
      </section>
      <section className="finish-mastery" aria-labelledby="finish-mastery-title">
        <div>
          <p>Освоенные действия</p>
          <h2 id="finish-mastery-title">Повтори нужный навык</h2>
        </div>
        <ul aria-label="Повтор станций">
          {stations.map(({ stage, title }) => <li key={stage}>
            <SceneButton type="button" className="finish-skill" onActivate={() => onReplay(stage)}>
              <span><Icon name={routeSkills[stage].icon} size={17} /></span>
              <span><strong>{routeSkills[stage].name}</strong><small>{title} · {mistakes[stage] ? `ошибок: ${mistakes[stage]}` : "без ошибок"}</small></span>
              <Icon name="replay" size={16} />
            </SceneButton>
          </li>)}
        </ul>
      </section>
      <section className="finish-feedback" aria-labelledby="finish-feedback-title">
        <div>
          <p>Анонимно · попадёт только в скачиваемый отчёт</p>
          <h2 id="finish-feedback-title">Насколько увереннее ты ориентируешься в зале?</h2>
        </div>
        <div className="confidence-scale" role="radiogroup" aria-label="Уверенность после прохождения">
          {[1, 2, 3, 4, 5].map((value) => <SceneButton key={value} type="button" className="confidence-point"
            role="radio" aria-checked={confidence === value} onActivate={() => {
              setConfidence(value);
              recordPlaytestFeedback({ confidence: value });
            }}>{value}</SceneButton>)}
        </div>
        <label>Что было труднее всего?
          <select value={friction} onChange={(event) => {
            setFriction(event.target.value);
            recordPlaytestFeedback({ friction: event.target.value });
          }}>
            <option value="">Не выбрано</option>
            <option value="none">Ничего — маршрут понятен</option>
            <option value="target">Найти правильное место</option>
            <option value="gesture">Понять жест или управление</option>
            <option value="instructions">Разобраться в инструкции</option>
            <option value="other">Другое — расскажу исследователю</option>
          </select>
        </label>
      </section>
      {onExport && <SceneButton type="button" className="button ghost finish-export" onActivate={onExport}>
        <Icon name="external" size={16} /> Скачать отчёт прохождения
      </SceneButton>}
      <SceneButton type="button" className="button quiet finish-back" onActivate={startPoint}>
        <Icon name="back" size={16} /> Вернуться в Точку старта
      </SceneButton>
    </section>
  );
}

const trainingOptions = {
  "smart-start": {
    name: "Smart Start",
    format: "Мини-группа",
    duration: "30 минут",
    description: "Попробуешь тренажёры. Тренер поможет с техникой и подбором веса.",
    action: "Выбрать занятие Smart Start",
    href: "https://www.ddxfitness.ru/group-training/2628/",
    art: "nav-mat",
  },
  intro: {
    name: "Ознакомительная тренировка",
    format: "С персональным тренером",
    duration: "55 минут",
    description: "Осмотришь зал, пройдёшь замер InBody и попробуешь упражнения с тренером.",
    action: "Выбрать время с тренером",
    href: "https://www.ddxfitness.ru/group-training/3076/",
    art: "coach-explaining",
  },
} as const;

function TrainingOptions({ first = "smart-start", titleAs: Title = "h2", onLink }: {
  first?: Training; titleAs?: "h2" | "h3"; onLink: (target: Training) => void;
}) {
  const order: Training[] = first === "smart-start" ? ["smart-start", "intro"] : ["intro", "smart-start"];
  return (
    <div className="training-options">
      {order.map((id) => {
        const option = trainingOptions[id];
        return (
          <article key={id} className="training-option" data-format={id} aria-labelledby={`training-title-${id}`}>
            <div className="training-option-heading">
              <p className="training-meta">{option.format} <span>· {option.duration}</span></p>
              <Title id={`training-title-${id}`}>{option.name}</Title>
            </div>
            <div className="training-art" aria-hidden="true"><img src={asset(option.art)} alt="" /></div>
            <p className="training-description">{option.description}</p>
            <a className="training-cta" href={option.href} onClick={() => onLink(id)} target="_blank" rel="noopener noreferrer">
              {option.action} <Icon name="external" size={17} />
            </a>
          </article>
        );
      })}
    </div>
  );
}

export function TrainingInfo({ heading, active, back, onLink }: { heading: Heading; active: Training; back: () => void;
  onLink: (target: Training) => void }) {
  return (
    <section className="training">
      <SceneButton type="button" className="button quiet back-link" onActivate={back}><Icon name="back" size={19} /> Назад</SceneButton>
      <h1 ref={heading} tabIndex={-1}>Первый визит<br /><span>с тренером</span></h1>
      <TrainingOptions first={active} onLink={onLink} />
    </section>
  );
}
