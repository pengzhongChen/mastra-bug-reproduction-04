import { mastra } from './src/mastra/index';
import { approvalsWorkflow } from './src/mastra/workflows/approvals';

const calls: string[] = ((globalThis as any).__approvalCalls ??= []);

const run = await approvalsWorkflow.createRun();
await run.start({ inputData: { item: 0 } });

const store = (await mastra.getStorage()!.getStore('workflows'))!;
const load = () =>
  store.loadWorkflowSnapshot({ workflowName: 'approvals', runId: run.runId }) as Promise<any>;

const snap: any = await load();

console.log('suspended steps        =', JSON.stringify(Object.keys(snap.suspendedPaths ?? {})));
console.log('resume labels reported =', JSON.stringify(snap.resumeLabels));
console.log('arm statuses           =', JSON.stringify({ a: snap.context.a?.status, b: snap.context.b?.status }));
console.log('step invocations       =', JSON.stringify(calls));
console.log('');

const result: any = await run
  .resume({ label: 'approve', resumeData: { approver: 'alice' } })
  .catch((e: any) => ({ status: 'rejected', error: e }));

const after: any = await load();
console.log('resume {label: approve} ->', result.status, result.error?.message ?? '(no error)');
console.log('step invocations        =', JSON.stringify(calls));
console.log('still suspended         =', JSON.stringify(Object.keys(after.suspendedPaths ?? {})));
console.log('');
console.log(
  'arm a is unreachable by label:',
  calls.filter(c => c.startsWith('a<-')).length === 1 && after.context.a?.status === 'suspended',
);

process.exit(0);
