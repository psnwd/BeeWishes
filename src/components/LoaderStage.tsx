'use client';

import { createContext, useContext } from 'react';

/**
 * True while the launch splash is still covering the stage. The scene skeleton
 * reads this so it keeps showing the static poster (frame 0) instead of
 * spawning a second dotLottie player under the splash; the moment the splash
 * starts leaving, the skeleton's player takes over and lights the main tree.
 */
const LoaderStageContext = createContext(false);

export const LoaderStageProvider = LoaderStageContext.Provider;

export function useSplashCoversStage(): boolean {
  return useContext(LoaderStageContext);
}
