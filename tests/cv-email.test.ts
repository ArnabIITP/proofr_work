import test from "node:test";
import assert from "node:assert/strict";
import type {Founder} from "../lib/types";
import {parseCvText} from "../lib/cvParser";
import {validateSandboxSend,isFounderAddress} from "../lib/emailGuard";
const record:Founder={
 id:"1",founderName:"Founder Name",designation:"Founder",startup:"Example",sector:"AI",city:"India",stage:"Undisclosed",
 about:"An example founder company.",focusHook:"AI workflow automation",founderBackground:"Computer science education.",
 skills:["Python"],interests:["AI"],email:"Person@example.com",emailScope:"Named founder contact",emailStatus:"published-untested",
 website:"https://example.com/",sourceUrl:"https://example.com/source",sourcePage:"1",backgroundSourceUrl:"",
 acceleratorBatch:"",mxStatus:"not-checked",mxProvider:"",mxCheckedAt:null
};
test("CV parser extracts education, experience, skills and domain interests",()=>{
 const cv=["EDUCATION","B.S. Computer Science, Example University","EXPERIENCE","Research Intern, Robotics Lab","Built a PyTorch computer vision prototype.","TECHNICAL SKILLS","Python, PyTorch, ROS, PostgreSQL"].join("\n");
 const result=parseCvText(cv,"sample.txt");
 assert.match(result.education,/B.S. Computer Science/);
 assert.match(result.experience,/Research Intern/);
 assert.ok(result.skills.includes("Python"));
 assert.ok(result.skills.includes("PyTorch"));
 assert.ok(result.interests.includes("Robotics"));
 assert.ok(result.interests.includes("AI & ML"));
 assert.ok(result.interests.includes("Developer tools & infrastructure"));
});
test("CV parser warns when scanned PDF text is empty or very short",()=>{
 const result=parseCvText("","scan.pdf",1);
 assert.ok(result.warnings.length>0);
});
test("founder email blocklist is case-insensitive",()=>{
 assert.equal(isFounderAddress("PERSON@EXAMPLE.COM",[record]),true);
 const rejected=validateSandboxSend({to:"person@example.com",subject:"Test",body:"Hi",confirmedOwnInbox:true},[record]);
 assert.match(rejected??"",/founder contact dataset/);
});
test("sandbox route requires self-confirmation and valid email",()=>{
 assert.match(validateSandboxSend({to:"me@example.com",subject:"Test",body:"Body",confirmedOwnInbox:false},[record])??"",/Confirm that this is your own inbox/);
 assert.match(validateSandboxSend({to:"invalid",subject:"Test",body:"Body",confirmedOwnInbox:true},[record])??"",/valid email address/);
 assert.equal(validateSandboxSend({to:"me@example.com",subject:"Test",body:"Body",confirmedOwnInbox:true},[record]),null);
});
test("blank or overlong email content is rejected",()=>{
 assert.match(validateSandboxSend({to:"me@example.com",subject:"",body:"Body",confirmedOwnInbox:true},[record])??"",/Subject/);
 assert.match(validateSandboxSend({to:"me@example.com",subject:"Test",body:"x".repeat(12001),confirmedOwnInbox:true},[record])??"",/Message/);
});

test("CV parser does not mistake R&D for R language but detects explicit language names",()=>{
 const result=parseCvText("R&D analyst with C++ and C# experience. Python developer.","skills.txt");
 assert.ok(!result.skills.includes("R programming"));
 assert.ok(!result.skills.includes("C language"));
 assert.ok(!result.skills.includes("C programming"));
 assert.ok(result.skills.includes("C++"));
 assert.ok(result.skills.includes("C#"));
 assert.ok(result.skills.includes("Python"));
});
