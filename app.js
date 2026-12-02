"use strict";

// Synthetic illustration of manuscript segmentation: cut after token t when the next NLL changes sharply.
const nll = Array.from({length:160}, (_,i) => 1.8 + 0.52*Math.sin(i*0.73) + 0.3*Math.sin(i*2.1) + (i%29===0?2.9:0) + (i>80?0.7:0));
const newlinePositions = new Set([19,38,61,80,102,121,143]);
const palette = ["#dce994", "#dcd8ed"];
function quantile(values, q) {const a=[...values].sort((a,b)=>a-b), p=(a.length-1)*q, lo=Math.floor(p); return a[lo]+(a[Math.ceil(p)]-a[lo])*(p-lo);}
function segment(q, structure) {
  const changes=nll.slice(1).map((v,i)=>Math.abs(v-nll[i]));
  const threshold=quantile(changes,q), cuts=[0]; let start=0;
  for(let t=1;t<nll.length;t++) {const distance=t-start;
    if(distance>=48 || (distance>=16 && (changes[t-1]>threshold || (structure && newlinePositions.has(t))))) {cuts.push(t);start=t;}
  }
  cuts.push(nll.length);return cuts.slice(0,-1).map((v,i)=>[v,cuts[i+1]]);
}
function drawDemo() {
  const q=Number(document.querySelector("#quantile").value)/100;
  const spans=segment(q,document.querySelector("#structure").checked);
  document.querySelector("#q-value").textContent=q.toFixed(2);
  document.querySelector("#segment-count").textContent=spans.length;
  const chart=document.querySelector("#demo-chart"), ns="http://www.w3.org/2000/svg";
  chart.replaceChildren();const el=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));chart.append(e);return e;};
  const x=t=>22+t/160*608, y=v=>182-v/6*155;
  for(let i=1;i<=5;i++){el("line",{x1:22,x2:630,y1:y(i),y2:y(i),stroke:"#e7e8df","stroke-width":1});const text=el("text",{x:7,y:y(i)+3,fill:"#8b9385","font-size":8});text.textContent=i;}
  spans.forEach(([a,b],i)=>{el("rect",{x:x(a),y:20,width:x(b)-x(a),height:165,fill:palette[i<3?0:1],opacity:.23});if(a>0)el("line",{x1:x(a),x2:x(a),y1:15,y2:187,stroke:"#82977a","stroke-width":1,"stroke-dasharray":"3 4"});});
  el("path",{d:nll.map((v,i)=>`${i===0?"M":"L"}${x(i).toFixed(2)},${y(v).toFixed(2)}`).join(" "),fill:"none",stroke:"#315746","stroke-width":1.7,"stroke-linejoin":"round"});
  [0,40,80,120,160].forEach(t=>{const label=el("text",{x:x(t),y:205,fill:"#8b9385","font-size":8,"text-anchor":"middle"});label.textContent=t;});
  const track=document.querySelector("#demo-segments");track.replaceChildren();
  spans.forEach(([a,b],i)=>{const span=document.createElement("span");span.style.flex=String(b-a);span.style.background=palette[i<3?0:1];span.title=`C${i}: tokens ${a}–${b-1}, length ${b-a}`;span.textContent=`C${i}`;track.append(span);});
}
document.querySelector("#quantile").addEventListener("input",drawDemo);
document.querySelector("#structure").addEventListener("change",drawDemo);
drawDemo();

let results;
function showResults(scale){
  if(!results)return;
  const body=document.querySelector("#results-body");body.replaceChildren();
  for(const row of results.scales[scale].rows){const tr=document.createElement("tr");if(row.method==="PACE")tr.className="pace-row";
    const name=document.createElement("th");name.scope="row";name.textContent=row.method;tr.append(name);
    for(const [column,[mean,uncertainty]] of row.values.entries()) {
      const td=document.createElement("td");
      const rank=row.ranks[column];
      const value=document.createElement(rank==="best"?"strong":"span");
      value.className="result-value"+(rank?" "+rank:"");
      value.append(mean.toFixed(2));
      const small=document.createElement("small");small.textContent=`± ${uncertainty.toFixed(2)}`;
      value.append(small);td.append(value);tr.append(td);
    }body.append(tr);
  }
  document.querySelectorAll("[data-scale]").forEach(b=>{const active=b.dataset.scale===scale;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));});
}
document.querySelectorAll("[data-scale]").forEach(b=>b.addEventListener("click",()=>showResults(b.dataset.scale)));
fetch("results.json").then(r=>{if(!r.ok)throw new Error("Results unavailable");return r.json();}).then(r=>{results=r;showResults("2b");}).catch(()=>{document.querySelector("#results-body").innerHTML='<tr><td colspan="7">View manuscript Table 1 in the paper. For a local preview, serve this folder over HTTP.</td></tr>';});
