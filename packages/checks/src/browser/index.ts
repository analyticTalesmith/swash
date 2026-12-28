// The checks module's browser contract (surfaces-module, 2026-12-12): what a page script may import from it, with
// no Node built-ins behind it, so the surfaces module's tune panel can measure contrast live with the same
// collector and detectors the render plan runs. Node code imports from the package index instead.
export { collect } from './collect';
export { runDetectors, type DetectorRules } from '../render/detectors/run';
export type { RenderFinding } from '../schemas/evidence';
