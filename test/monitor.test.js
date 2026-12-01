import test from 'node:test';import assert from 'node:assert/strict';import {monitorSummary,recordMonitorStart,recordMonitorRun} from '../src/monitor.js';
test('seven day monitor starts once and cannot claim verified uptime',()=>{const x={};recordMonitorStart(x,1000);recordMonitorStart(x,4000);const m=monitorSummary(x,1000+7*86400000);assert.equal(m.sevenDayWindowComplete,true);assert.equal(m.uptimeVerified,false);assert.equal(x.monitor.start,1000)});

test('monitor aggregate survives capped run log',()=>{const x={};recordMonitorStart(x,1000);recordMonitorRun(x,{success:1,errors:[]},2000);recordMonitorRun(x,{success:0,errors:['no data']},3000);const m=monitorSummary(x,4000);assert.equal(m.totalRuns,2);assert.equal(m.providerErrors,1)});
