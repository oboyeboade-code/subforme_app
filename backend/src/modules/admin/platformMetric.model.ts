// Platform metrics are owned by the home module. This compatibility export keeps
// the admin module importable without registering a second model named PlatformMetric.
export { PlatformMetricModel } from "../home/home.model.js";
export type { IPlatformMetric } from "../home/home.types.js";
