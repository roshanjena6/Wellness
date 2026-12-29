import { create } from "zustand";
import { createAnalytics, type ChartData } from "../analytics";
import { getNow } from "./clockStore";
import { getData } from "./dataStore";
import { currentViewer } from "./sessionStore";

/** The demo control "Chart data". Not saved: it goes back to normal when the page reloads. */
export const useChartDataStore = create<{ chartData: ChartData }>(() => ({ chartData: "ok" }));
export const setChartData = (chartData: ChartData): void => {
  useChartDataStore.setState({ chartData });
};

export const analytics = createAnalytics(() => ({
  data: getData(),
  viewer: currentViewer(),
  now: getNow(),
  chartData: useChartDataStore.getState().chartData,
}));
