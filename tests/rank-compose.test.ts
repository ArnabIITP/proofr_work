import test from "node:test";
import assert from "node:assert/strict";
import type {CandidateProfile,Founder} from "../lib/types";
import {computeDocumentFrequencies,inverseDocumentFrequency,rankFounders,tokenize} from "../lib/rank";
import {composeEmail,profileReady} from "../lib/compose";

const founder:Founder={
 id:"1",founderName:"Srinath Ravichandran",designation:"Co-founder & CEO",startup:"Agnikul Cosmos",
 sector:"Aerospace & space",city:"India",stage:"Undisclosed",
 about:"Agnikul develops launch systems for small satellites.",
 focusHook:"customizable small-satellite launch vehicles",
 founderBackground:"M.S. Aerospace Engineering at University of Illinois Urbana-Champaign.",
 skills:["aerospace","launch vehicles","hardware"],interests:["space technology","deep tech"],
 email:"srinath@agnikul.in",emailScope:"Named founder contact",emailStatus:"published-untested",
 website:"https://agnikul.in/",sourceUrl:"https://www.ugc.gov.in/pdfnews/9774173_Bharat-Innovates-2026.pdf",
 sourcePage:"143",backgroundSourceUrl:"https://www.ugc.gov.in/pdfnews/9774173_Bharat-Innovates-2026.pdf",
 acceleratorBatch:"",mxStatus:"not-checked",mxProvider:"",mxCheckedAt:null
};
const profile:CandidateProfile={
 name:"Test Candidate",headline:"Computer science student building machine learning products",summary:"",
 email:"",phone:"",linkedinUrl:"",githubUrl:"",websiteUrl:"",currentRole:"",
 education:"BS Computer Science at Example University",
 experience:"Built a Python data pipeline and researched aerospace telemetry",
 educationEntries:[],experienceEntries:[],projects:[],
 skills:["Python","Machine Learning","React"],interests:["Space technology","AI"],
 preferredSectors:["Aerospace"],preferredStages:["Seed"],location:"India"
};
test("tokenization uses word boundaries and canonical ML aliases",()=>{
 assert.deepEqual(tokenize("ML and sustainability"),["machine_learning","sustainability"]);
 assert.equal(tokenize("AI").includes("sustainability"),false);
});
test("undisclosed funding stage contributes no stage points",()=>{
 const result=rankFounders({...profile,preferredStages:["Seed","Series A"]},[founder])[0];
 assert.equal(result.breakdown.stage,0);
 assert.equal(result.reasons.some(reason=>reason.startsWith("Stage:")),false);
});
test("interest overlaps are included in explanations",()=>{
 const result=rankFounders(profile,[founder])[0];
 assert.ok(result.matchedInterests.length>0);
 assert.ok(result.reasons.some(reason=>reason.startsWith("Interest:")));
});
test("score breakdown sums to the displayed match score",()=>{
 const result=rankFounders(profile,[founder])[0];
 assert.equal(result.score,Object.values(result.breakdown).reduce((sum,value)=>sum+value,0));
});
test("email opener is grammatical and includes profile education, experience and normalized skills",()=>{
 const match=rankFounders(profile,[founder])[0];
 const email=composeEmail(founder,profile,match);
 assert.match(email.body,/interested in your work on customizable small-satellite launch vehicles/);
 assert.match(email.body,/My education includes BS Computer Science at Example University/);
 assert.match(email.body,/My recent work has included Built a Python data pipeline and researched aerospace telemetry/);
 assert.match(email.body,/Python, Machine Learning, React/);
 assert.doesNotMatch(email.body,/interested in agnikul develops/i);
});
test("placeholder profile values are rejected and not leaked into drafts",()=>{
 const incomplete={...profile,name:"Your name",education:"Add your degree, institution and graduation year",experience:"Describe relevant projects",skills:["Python"],headline:"",interests:[],preferredSectors:[],preferredStages:[]};
 assert.equal(profileReady(incomplete),false);
 assert.throws(()=>composeEmail(founder,incomplete),/Add your name/);
});

test("rare domain terms receive higher IDF weight than corpus-wide terms",()=>{
 const documents=["commonplatform commonplatform","commonplatform generalproduct","commonplatform rarequark"];
 const frequencies=computeDocumentFrequencies(documents);
 const rareWeight=inverseDocumentFrequency("rarequark",frequencies,documents.length);
 const commonWeight=inverseDocumentFrequency("commonplatform",frequencies,documents.length);
 assert.equal(frequencies.get("commonplatform"),3);
 assert.equal(frequencies.get("rarequark"),1);
 assert.ok(rareWeight>commonWeight);
});
test("C++ and C# survive canonical token normalization",()=>{
 assert.deepEqual(tokenize("C++ and C#"),["cpp","csharp"]);
});
test("email greetings remove founder honorifics before selecting the first name",()=>{
 const titledFounder={...founder,founderName:"Dr Parul Ganjoo"};
 const email=composeEmail(titledFounder,profile);
 assert.ok(email.body.startsWith("Hi Parul,"));
 assert.doesNotMatch(email.body,/^Hi Dr,/);
});
