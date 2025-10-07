// worker/index.ts
import { Worker } from '@temporalio/worker';
import * as activities from './activities';
import path from 'path';

async function run() {
  const worker = await Worker.create({
    workflowsPath: path.join(__dirname, 'workflows.js'),
    activities,
    taskQueue: 'analysis-queue',
  });

  console.log('✅ Temporal worker started');
  await worker.run();
}

run().catch((err) => {
  console.error('❌ Worker failed:', err);
  process.exit(1);
});