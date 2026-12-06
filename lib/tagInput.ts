export function parseCommaSeparatedTags(value:string):string[]{
 return value.split(",").map(item=>item.trim()).filter(Boolean);
}
export function shouldSyncTagInput(rawValue:string,profileTags:string[]):boolean{
 const parsed=parseCommaSeparatedTags(rawValue);
 return parsed.length!==profileTags.length||parsed.some((tag,index)=>tag!==profileTags[index]);
}
