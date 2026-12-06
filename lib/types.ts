export type ContactStatus = "published-untested" | "not-listed";
export type DomainStatus = "not-checked" | "mx-present" | "no-mx" | "invalid-domain" | "dns-error";
export interface Founder {
 id:string; founderName:string; designation:string; startup:string; sector:string; city:string; stage:string;
 about:string; focusHook:string; founderBackground:string; skills:string[]; interests:string[];
 email:string|null; emailScope:string; emailStatus:ContactStatus; website:string; sourceUrl:string; sourcePage:string;
 backgroundSourceUrl:string; acceleratorBatch:string; mxStatus:DomainStatus; mxProvider:string; mxCheckedAt:string|null;
}
export interface CandidateProfile {
 name:string; headline:string; education:string; experience:string; skills:string[]; interests:string[];
 preferredSectors:string[]; preferredStages:string[]; location:string; resumeName?:string; cvExtractedAt?:string;
}
export interface ScoreBreakdown {skills:number;interests:number;background:number;education:number;sector:number;stage:number;location:number;semantic:number}
export interface FounderMatch {
 founder:Founder;score:number;breakdown:ScoreBreakdown;reasons:string[];
 matchedSkills:string[];matchedInterests:string[];matchedBackground:string[];matchedEducation:string[];
}
export type DraftStatus = "draft" | "ready" | "self-tested" | "follow-up" | "replied" | "archived";
export interface OutreachDraft {
 id:string;founderId:string;subject:string;body:string;status:DraftStatus;createdAt:string;updatedAt:string;
 selfTestAt?:string;previewUrl?:string;messageId?:string;
}
export interface CvParseResult {
 education:string;experience:string;skills:string[];interests:string[];sourceName:string;pageCount?:number;warnings:string[];
}
