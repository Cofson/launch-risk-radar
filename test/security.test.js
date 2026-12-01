import test from 'node:test';import assert from 'node:assert/strict';import {assessSolana} from '../src/security.js';
test('active mint authority blocks',()=>assert.equal(assessSolana({mintAuthority:'x'},{value:[]},{value:{amount:'100'}}).critical,true));
test('revoked authorities do not establish safety',()=>assert.equal(assessSolana({mintAuthority:null,freezeAuthority:null},{value:[{amount:'20'}]},{value:{amount:'100'}}).verified,false));
test('concentration is token-account fraction',()=>assert.equal(assessSolana({}, {value:[{amount:'20'}]},{value:{amount:'100'}}).top10,.2));
