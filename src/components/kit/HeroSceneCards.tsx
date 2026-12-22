"use client";

import { BUILDERS } from "@/components/widgets/frame/faces/builders";
import { UTILITIES } from "@/components/widgets/frame/faces/utilities";
import { Card } from "./HeroDesk";

/**
 * The hero desk's Scene-specific S cards (HeroDesk.tsx, SCENE_DESK): catalogue faces in the desk's
 * glass card. Its own module, loaded when Code or Create is first picked, so the home page doesn't
 * carry these faces' modules up front.
 */
const FACES = { ...BUILDERS, ...UTILITIES };

export default function HeroSceneCards({ names }: { names: string[] }) {
  return (
    <>
      {names.map((n) => {
        const View = FACES[n]?.View;
        if (!View) return null;
        return (
          <Card key={n} size="S" name={n}>
            <View size="S" />
          </Card>
        );
      })}
    </>
  );
}
