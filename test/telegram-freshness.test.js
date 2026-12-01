import test from 'node:test';
import assert from 'node:assert/strict';
import {drainAlerts} from '../src/telegram.js';
test('pending alerts older than 5 min cannot replay when Telegram is later enabled',async()=>{
 const now=Date.now();const state={alerts:[{time:now-6*60000,attempts:0,delivery:{status:'pending'}}]};
 await drainAlerts(state,async()=>{},now);assert.equal(state.alerts[0].attempts,0);assert.equal(state.alerts[0].delivery.status,'expired');
});
