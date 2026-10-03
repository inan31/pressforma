import { computeGang, emptyGang } from "@/lib/gang/compute";
const mk=(id:string,w:string,h:string,need:string)=>({id,name:id,size:"",w,h,need,ups:"",rotate:true});
const base:any=(emptyGang as any)?.()??{};
const s1={...base,sheetW:"10",sheetH:"15",machineW:"",machineH:"",gripper:"0",margin:"0",gap:"0",runs:"",alt:0,mode:"single",items:[mk("a","4","2.5","100"),mk("b","4","2.5","100"),mk("c","4","2.5","100"),mk("d","5.5","3.5","100")]};
const r1=computeGang(s1);if(!(r1.runs<100&&r1.rows.every(r=>r.placed===r.ups))) throw new Error("sticker fill failed");
const s2={...s1,sheetW:"23",sheetH:"36",gripper:"0.5",items:[mk("a","8.27","11.69","1000"),mk("b","8.27","11.69","1000"),mk("c","8.27","11.69","500"),mk("d","8.27","11.69","500"),mk("e","8.27","11.69","500")]};
const r2=computeGang(s2);if(!(r2.runs<=500&&r2.rows.every(r=>r.placed===r.ups))) throw new Error("A4 fill failed");
console.log("fill-the-sheet tests passed");
