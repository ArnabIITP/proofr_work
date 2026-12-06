import type {CandidateProfile,Founder,FounderMatch} from "./types";
const PLACEHOLDERS=["your name","add degree","add your degree","describe relevant","your background","enter your"];
const clean=(value:string)=>value.replace(/\s+/g," ").trim();
const present=(value:string)=>{const text=clean(value||"");return text&&!PLACEHOLDERS.some(item=>text.toLowerCase().includes(item))?text:"";};
export function profileReady(profile:CandidateProfile):boolean{return Boolean(present(profile.name)&&(present(profile.headline)||present(profile.education)||present(profile.experience)||profile.skills.some(present)));}
export function composeEmail(founder:Founder,profile:CandidateProfile,match?:FounderMatch):{subject:string;body:string}{
 if(!profileReady(profile))throw new Error("Add your name and at least one real background detail in My profile before drafting an email.");
 const name=present(profile.name),hook=present(founder.focusHook)||present(founder.about);
 if(!hook)throw new Error("This founder record has no source-backed personalisation hook.");
 const nameParts=founder.founderName.trim().split(/\s+/).filter(Boolean);
 while(nameParts.length>1&&/^(dr\.?|prof\.?|professor|mr\.?|mrs\.?|ms\.?|miss)$/i.test(nameParts[0]))nameParts.shift();
 const greetingName=nameParts[0]||"there";
 const paragraphs=["Hi "+greetingName+",","I came across "+founder.startup+" and was interested in your work on "+hook+"."];
 const headline=present(profile.headline);if(headline)paragraphs.push("I'm "+headline+".");
 const education=present(profile.education);if(education)paragraphs.push("My education includes "+education+".");
 const experience=present(profile.experience);if(experience)paragraphs.push("My recent work has included "+experience+".");
 const skills=profile.skills.map(clean).filter(present).slice(0,3);if(skills.length)paragraphs.push("I've been building with "+skills.join(", ")+".");
 const overlap=match?[...match.matchedSkills,...match.matchedInterests,...match.matchedBackground].slice(0,4):[];
 if(overlap.length)paragraphs.push("The overlap that caught my eye is "+overlap.join(", ")+".");
 paragraphs.push("I'd value the opportunity to learn whether there may be a way to contribute to "+founder.startup+", perhaps through a focused engineering or research project. I would be happy to share a short portfolio or project walkthrough.");
 paragraphs.push("Would you be open to a brief conversation?");paragraphs.push("Best,\n"+name);
 return{subject:"Exploring a way to contribute to "+founder.startup,body:paragraphs.join("\n\n")};
}
