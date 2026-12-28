// The folders outside the library whose text is checked (ADR 0012): everything that goes public with the repo
// or that the plugin and its tools put into a user's repo. A folder's `sources.yaml` names the outside works it
// drew on, or says `own: true`. A path that is a file (plugin/README.md) is covered by the register above it.
export const FOLDERS = [
  // Notes and spikes (kept in the private repo only)
  'experiments',
  'reference',
  // What the plugin ships: skills, templates and its README
  'plugin/skills',
  'plugin/README.md',
  // What the tools write into a user's repo, and the rules and detector data they judge by
  'packages/design/src/data',
  'packages/design/rules',
  'packages/checks/src/data',
  // The project's own docs and specs, which go public with the source
  'docs',
  'specs',
];

export const FOLDER_REGISTER = 'sources.yaml';
