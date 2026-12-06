import test from "node:test";
import assert from "node:assert/strict";
import {parseCommaSeparatedTags,shouldSyncTagInput} from "../lib/tagInput";

test("raw comma-separated text preserves spaces and delimiters while tags are parsed",()=>{
 const raw="Python, Machine Learning, React";
 assert.deepEqual(parseCommaSeparatedTags(raw),["Python","Machine Learning","React"]);
 assert.equal(shouldSyncTagInput(raw,["Python","Machine Learning","React"]),false);
});
test("a trailing comma remains in the editor until the user types the next tag",()=>{
 const raw="Python,";
 assert.deepEqual(parseCommaSeparatedTags(raw),["Python"]);
 assert.equal(shouldSyncTagInput(raw,["Python"]),false);
});
test("external profile updates such as CV extraction resync the raw editor",()=>{
 assert.equal(shouldSyncTagInput("Python, React",["Python","React","PyTorch"]),true);
});
