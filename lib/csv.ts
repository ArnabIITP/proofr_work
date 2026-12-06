export function parseCsv(input:string):Array<Record<string,string>> {
 const rows:string[][]=[];let row:string[]=[];let field="";let quoted=false;
 for(let i=0;i<input.length;i+=1){
  const char=input[i];
  if(quoted){if(char==='"'){if(input[i+1]==='"'){field+='"';i+=1;}else quoted=false;}else field+=char;continue;}
  if(char==='"'&&field.length===0){quoted=true;continue;}
  if(char===","){row.push(field);field="";continue;}
  if(char==="\n"){row.push(field.replace(/\r$/,""));if(row.some(v=>v.length))rows.push(row);row=[];field="";continue;}
  field+=char;
 }
 if(quoted)throw new Error("CSV contains an unterminated quoted field.");
 if(field.length||row.length){row.push(field.replace(/\r$/,""));rows.push(row);}
 if(!rows.length)return [];
 const headers=rows[0].map(x=>x.trim().replace(/^\uFEFF/,""));
 return rows.slice(1).map((values,index)=>{
  if(values.length!==headers.length)throw new Error(`CSV row ${index+2} has ${values.length} columns; expected ${headers.length}.`);
  return Object.fromEntries(headers.map((header,i)=>[header,values[i]??""]));
 });
}
export function splitTags(value:string):string[]{return value.split(";").map(item=>item.trim()).filter(Boolean);}
