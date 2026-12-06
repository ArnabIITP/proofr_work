import type {Founder} from "./types";
export interface TestSendInput{to:string;subject:string;body:string;confirmedOwnInbox:boolean;}
export const normalizeEmail=(value:string)=>value.trim().toLowerCase();
export function isFounderAddress(candidate:string,founders:Founder[]):boolean{
 const normalized=normalizeEmail(candidate);return founders.some(founder=>founder.email&&normalizeEmail(founder.email)===normalized);
}
export function validateSandboxSend(input:TestSendInput,founders:Founder[]):string|null{
 if(input.confirmedOwnInbox!==true)return "Confirm that this is your own inbox before requesting a sandbox preview.";
 const to=normalizeEmail(input.to||"");
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to))return "Enter a valid email address for the self-test preview.";
 if(isFounderAddress(to,founders))return "This address appears in the founder contact dataset and is blocked from the self-test route.";
 if(!input.subject.trim()||input.subject.length>180)return "Subject must contain 1–180 characters.";
 if(!input.body.trim()||input.body.length>12000)return "Message must contain 1–12,000 characters.";
 return null;
}
