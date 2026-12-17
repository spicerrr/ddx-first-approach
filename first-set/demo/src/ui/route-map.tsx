import { useMemo } from "react";
import type { Progress } from "../engine/game";
import { completedStationCount } from "../engine/game";
import { stations, type StationId } from "../engine/scenario";
import { asset, Icon } from "./graphics";
import { SceneButton } from "./scene-button";

const points: Record<StationId, { left: string; top: string }> = {
  DUMBBELLS: { left: "23%", top: "78%" },
  BARBELL: { left: "69%", top: "57%" },
  BENCH: { left: "25%", top: "34%" },
  INVENTORY: { left: "70%", top: "18%" },
};

const shortNames: Record<StationId, string> = {
  DUMBBELLS: "Гантели",
  BARBELL: "Штанга",
  BENCH: "Скамья",
  INVENTORY: "Хранение",
};

type MarkerState = "done" | "current" | "locked";

export default function RouteMap({ progress, onSelect }: {
  progress: Progress;
  onSelect: (zone: StationId) => void;
}) {
  const done = completedStationCount(progress);
  const states = useMemo(() => Object.fromEntries(stations.map(({ stage }, index) => [stage,
    index < done ? "done" : index === done ? "current" : "locked",
  ])) as Record<StationId, MarkerState>, [done]);

  return (
    <div className="route-map" data-model="ready" data-oriented={progress.orientationComplete || undefined}
      aria-label="Карта зала">
      <img className="route-map-poster" src={asset("gym-route-map-v2")} alt="" aria-hidden="true" />
      <div className="route-hotspots">
        {stations.map(({ stage, title }, index) => {
          const state = states[stage];
          const orientationChoice = done === 0 && !progress.orientationComplete;
          const enabled = orientationChoice || state === "current";
          return (
            <SceneButton key={stage} type="button" className="route-hotspot"
              style={points[stage]}
              data-zone={stage}
              data-progress={state}
              aria-label={`Зона: ${title}`}
              aria-current={state === "current" ? "step" : undefined}
              disabled={!enabled}
              onActivate={() => onSelect(stage)}>
              <span className="route-hotspot-pin">
                {state === "done" ? <Icon name="check" size={17} /> : index + 1}
              </span>
              <span className="route-hotspot-label">{shortNames[stage]}</span>
            </SceneButton>
          );
        })}
      </div>
    </div>
  );
}
