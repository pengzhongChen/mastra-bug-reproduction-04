import { Mastra } from '@mastra/core/mastra';
import { InMemoryStore } from '@mastra/core/storage';
import { approvalsWorkflow } from './workflows/approvals';

export const mastra = new Mastra({
  workflows: { approvalsWorkflow },
  storage: new InMemoryStore(),
  logger: false,
});
