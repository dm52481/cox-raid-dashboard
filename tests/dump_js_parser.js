'use strict';
const fs=require('fs');
const parser=require('../app/js/raid-parser.js');
const input=process.argv[2];
if(!input) throw new Error('usage: node dump_js_parser.js <raid log>');
process.stdout.write(JSON.stringify(parser.parseRaidLogText(fs.readFileSync(input,'utf8'))));
