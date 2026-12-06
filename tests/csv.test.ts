import test from "node:test";
import assert from "node:assert/strict";
import {parseCsv,splitTags} from "../lib/csv";
test("CSV parser preserves commas, escaped quotes and newlines inside quoted fields",()=>{
 const fixture=['name,description,tags','"Acme, Inc.","A ""quoted"" line','and a second line","AI;ML"'].join("\n")+"\n";
 const parsed=parseCsv(fixture);
 assert.equal(parsed[0].name,"Acme, Inc.");
 assert.equal(parsed[0].description,'A "quoted" line\nand a second line');
 assert.deepEqual(splitTags(parsed[0].tags),["AI","ML"]);
});
test("CSV parser rejects an unterminated quoted field",()=>{
 const fixture=["name,company",'"Arushi, Ressel'].join("\n")+"\n";
 assert.throws(()=>parseCsv(fixture),/unterminated/);
});
test("semicolon-delimited tags are normalized and empty tags removed",()=>{
 assert.deepEqual(splitTags("Python; React; ; ML "),["Python","React","ML"]);
});

import {loadFounders} from "../lib/founders";
test("canonical founder CSV is single-source, complete and URL-valid",async()=>{
 const founders=await loadFounders();
 assert.equal(founders.length,32);
 assert.equal(founders.filter(f=>f.sourceUrl.includes("ugc.gov.in")).length,28);
 assert.equal(founders.filter(f=>f.sourceUrl.includes("ycombinator.com")).length,4);
 assert.ok(founders.every(f=>f.website.startsWith("https://")));
 assert.ok(founders.every(f=>f.backgroundSourceUrl.startsWith("https://")));
 assert.ok(founders.every(f=>f.stage==="Undisclosed"));
 assert.equal(founders.filter(f=>f.mxStatus==="mx-present").length,31);
 assert.equal(founders.filter(f=>f.mxStatus==="no-mx").length,1);
 assert.equal(founders.find(f=>f.startup==="Ressl AI")?.acceleratorBatch,"Winter 2026");
 assert.equal(founders.find(f=>f.startup==="Ressl AI")?.backgroundSourceUrl,"https://www.ycombinator.com/companies/ressl-ai");
});
