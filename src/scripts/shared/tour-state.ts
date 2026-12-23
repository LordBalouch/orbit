/* Where the guided tour is, kept across pages for this tab only. The about page starts the tour
   by writing step 0 here before it opens level 1. */

import { session } from "./storage.ts";

export const TOUR_STORAGE_KEY = "orbit-tour";

interface TourState {
  step: number;
  /** Which tour: the main one outwards, or the atom's inwards. */
  tour?: "atom";
}

export const readTour = (): TourState | null => session.getJson<TourState>(TOUR_STORAGE_KEY);

export function writeTour(state: TourState | null): void {
  if (state) session.setJson(TOUR_STORAGE_KEY, state);
  else session.remove(TOUR_STORAGE_KEY);
}
