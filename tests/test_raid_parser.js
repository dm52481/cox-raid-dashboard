'use strict';
const assert=require('assert');
const fs=require('fs');
const path=require('path');
const parser=require('../app/js/raid-parser.js');

const fixture=fs.readFileSync(path.join(__dirname,'fixtures','raid_tracker_sample.log'),'utf8');
const parsed=parser.parseRaidLogText(fixture);
assert.strictEqual(parsed.recordCount,3);
assert.strictEqual(parsed.skippedLines,1);

const first=parsed.records[0];
assert.strictEqual(first.kc,17);
assert.strictEqual(first.specialLootEntries.length,1);
assert.deepStrictEqual(first.specialLootEntries[0],{name:'Dragon claws',receiver:'thralls up',value:83097295,kind:'purple'});
assert.strictEqual(first.regularLootValue,1049800);
assert.strictEqual(first.lootList.length,2);

const second=parsed.records[1];
assert.strictEqual(second.specialLootEntries[0].kind,'kit');
assert.strictEqual(second.specialLootEntries[0].receiver,'YaDoons');
assert.strictEqual(second.regularLootValue,2201);

const third=parsed.records[2];
assert.strictEqual(third.challengeMode,true);
assert.strictEqual(third.specialLootInOwnName,true);
assert.deepStrictEqual(third.specialLootEntries.map(x=>x.kind),['purple','dust']);
assert.strictEqual(third.specialLootValue,1000000000);
assert.strictEqual(third.regularLootValue,50000);

console.log('raid-parser tests passed');
