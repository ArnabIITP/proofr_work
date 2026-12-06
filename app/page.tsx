import WorkspaceShell from "@/components/WorkspaceShell";
import {loadFounders} from "@/lib/founders";
export const runtime="nodejs";
export default async function Page(){
 const founders=await loadFounders();
 return <WorkspaceShell founders={founders}/>;
}
