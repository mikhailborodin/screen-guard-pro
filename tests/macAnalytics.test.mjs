import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {initializeWebTelemetry} from "../src/data/webTelemetry.mjs";
import {captureLaunch} from "../supabase/functions/mac-first-launch/capture.mjs";

test("both home download links produce one Mac click each",()=>{
  const events = [], handlers = {};
  const doc = {defaultView:{location:new URL("https://privacyblur.co/"),crypto,
    fetch:async (_,o)=>events.push(JSON.parse(o.body))},
    addEventListener:(name,fn)=>{handlers[name]=fn;}};
  initializeWebTelemetry(doc);
  for (const placement of [undefined,"mac_section"]) {
    const link = {dataset:{install:"macos",placement},getAttribute:()=>"/downloads/ScreenPrivacyBlurMac.dmg"};
    handlers.click({target:{closest:()=>link}});
    handlers.click({target:{closest:()=>link}});
  }
  assert.deepEqual(events.filter(e=>e.event==="install_cta_clicked").map(e=>[e.target,e.placement]),
    [["macos","hero"],["macos","mac_section"]]);
});

test("desktop counts only a direct DMG click and never blocks navigation",()=>{
  const elements = {}, events = [];
  const element = key=>elements[key] ??= {dataset:{},getAttribute:()=>"true",classList:{toggle(){}}};
  runInNewContext(readFileSync("public/desktop/desktop.js","utf8"),{
    document:{documentElement:{},querySelector:element,querySelectorAll:()=>[]},
    navigator:{language:"ru"},location:{hostname:"privacyblur.co"},crypto,performance,AbortSignal,
    fetch:async (_,options)=>{if(options.method==="POST") events.push(JSON.parse(options.body));throw Error();}
  });
  assert.equal(events.length,0);
  assert.equal(element("#mac a").onclick(),undefined);
  element("#mac a").onclick();
  assert.equal(events.length,1);
  assert.deepEqual(events[0],{visitor_id:events[0].visitor_id,locale:"ru",target:"macos",
    event:"install_cta_clicked",placement:"desktop_download",path:"/desktop/"});
});

test("native relay restricts inputs and isolates test events",async()=>{
  const id = crypto.randomUUID(), version = "0.3.1", sent = [];
  const send = async (_,opts)=>{sent.push(JSON.parse(opts.body).batch[0]);return new Response();};
  function run(data,headers={}) {
    const body=JSON.stringify(data);
    return captureLaunch(new Request("https://example.com",{method:"POST",body,
      headers:{"content-type":"application/json","content-length":String(body.length),...headers}}),
      "https://us.i.posthog.com","test",send);
  }
  for (const invalid of [{id,version,path:"file"},{id:"bad",version},{id,version:"dev"}])
    assert.equal((await run(invalid)).status,400);
  assert.equal((await run({id,version},{origin:"https://example.com"})).status,403);
  assert.equal(sent.length,0);
  assert.equal((await run({id,version})).status,204);
  assert.deepEqual(sent[0],{event:"mac_first_launch",uuid:id,properties:{
    distinct_id:"mac:"+id,$insert_id:id,version,$process_person_profile:false,$ip:null,$geoip_disable:true}});
  await run({id,version:"0.0.0"});
  assert.equal(sent[1].event,"mac_first_launch_test");
});
