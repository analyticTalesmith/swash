import { contrastTool, rampTool, resolveColorTool } from './tools/color';
import { typeScaleTool } from './tools/typeScale';
import { visionTool } from './tools/vision';

export { contrastTool, rampTool, resolveColorTool, typeScaleTool, visionTool };

/** This module's tools, for the front doors to compose (see apps/local/src/tools.ts). */
export const tools = [contrastTool, resolveColorTool, rampTool, visionTool, typeScaleTool];
