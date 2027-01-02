import type { ToolDefinition } from '@swash/registry';
import { validateDesignTool } from './tools';

// The design module's public contract (ADR 0015): the design folder, its files' schemas, the token model,
// the rule records and their layers. Other modules import only from here.

export { DesignError } from './errors';
export {
  COMPONENT_SAMPLE,
  DesignFolderError,
  applyProposal,
  coversDesignFolder,
  isDesignFile,
  routeFile,
  validateDesign,
  type Knowledge,
} from './data/store';
export { validateProject, type DesignValidation } from './validate';
export { earlierNames } from './data/earlierNames';
export { compareText, openProject, type ListedFile, type ProjectFiles } from './data/projectFiles';
export { parseFrontMatter } from './data/frontMatter';
export { replacements } from './data/decisions';
export { readSections, sectionText, type Section } from './data/sections';
export { readStates, readSteps } from './data/structuredProse';
export * from './data/generatedFiles';
export * from './data/tokens';
export { projectTokens, tokenName, tokenValue } from './data/projectTokens';
export { COMPONENT_MAP_FILE, TOKEN_MAP_FILE, projectMaps } from './data/projectMaps';
export { projectDesignMd, type DesignMdNotes } from './data/projectDesignMd';
export * from './data/literals';
export { loadRules, parseRules, resolveRules } from './data/rules';
export { loadShippedRules, shippedRulesDir } from './data/shipped';
export { KNOWN_DETECTORS, cssFontSizeUnitParams } from './data/detectors';
export { ArtifactManifest, Brief, type ArtifactManifestType } from './schemas/artifact';
export { BrandNotes } from './schemas/brandNotes';
export { BRAND_NOTES_FILE, readBrandNotes } from './data/brandNotes';
export { ArtifactPick, artifactPick } from './schemas/artifactPick';
export { ComponentEntry, TokenPattern } from './schemas/componentEntry';
export { Coverage } from './schemas/coverage';
export { DecisionNote } from './schemas/decisionNote';
export { DesignEntry, Problem } from './schemas/designFolder';
export { FeedbackNote } from './schemas/feedback';
export { PageHistory, Round } from './schemas/history';
export { PageControls, controlsFile, sliderMarks } from './schemas/pageControls';
export { VideoPlan, filmLength, filmTimes, planFile } from './schemas/videoPlan';
export { PLAY_SCRIPT } from './play/playScript';
export { FILM_SCRIPT } from './film/filmScript';
export { BoardInbox, FeedbackInbox, KitInbox } from './schemas/feedbackInbox';
export { InterfaceContract } from './schemas/interfaceContract';
export { OFF_PARAMS, spacingParams, typeParams } from './schemas/offSystemParams';
export { SwashJson, ProjectPath } from './schemas/swashJson';
export {
  Layer,
  RuleOverride,
  RuleRecord,
  Tier,
  type KnownDetector,
  type ProjectRule,
  type Rule,
} from './schemas/rule';
export { DesignReasons, NAMED_DEFAULTS, REASONS_FILE, ReasonSource } from './schemas/reasons';
export { readReasons, type DefaultReason } from './data/reasons';
export { Slug, distinct } from './schemas/slug';
export { UserFlow } from './schemas/userFlow';
export { validateDesignTool } from './tools';

/** The design module's tools, for the front doors to compose (see apps/local/src/tools.ts). All run locally. */
export const tools: ToolDefinition[] = [validateDesignTool()];
