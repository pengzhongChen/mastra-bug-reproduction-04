import { createWorkflow, createStep } from '@mastra/core/workflows';
import { z } from 'zod';

const itemSchema = z.object({ item: z.number() });

const calls: string[] = ((globalThis as any).__approvalCalls ??= []);

/**
 * Two independent approvals. Both use the same resume label, which is a natural
 * thing to do when one approval gate is reused across steps.
 */
const approval = (id: string) =>
  createStep({
    id,
    inputSchema: itemSchema,
    resumeSchema: z.object({ approver: z.string() }),
    outputSchema: z.object({ who: z.string(), approvedBy: z.string() }),
    execute: async ({ resumeData, suspend }) => {
      calls.push(`${id}<-${resumeData ? resumeData.approver : 'fresh'}`);
      return resumeData === undefined
        ? await suspend({ who: id }, { resumeLabel: 'approve' })
        : { who: id, approvedBy: resumeData.approver };
    },
  });

export const approvalsWorkflow = createWorkflow({
  id: 'approvals',
  inputSchema: itemSchema,
  outputSchema: z.any(),
})
  .parallel([approval('a'), approval('b')])
  .commit();
