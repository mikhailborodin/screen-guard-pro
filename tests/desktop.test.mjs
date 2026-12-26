import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const script = readFileSync(new URL("../public/desktop/desktop.js",import.meta.url),"utf8");
const repo = "mikhailborodin/screen-guard-pro";
const tag = "desktop-v0.3.0";
const release = { tag_name:tag, draft:false, prerelease:false,
  assets:["PrivacyBlur-macOS.dmg","PrivacyBlur-Windows-x64.exe","SHA256SUMS.txt","appcast.xml"].map(name=>({
    name, state:"uploaded",size:234,browser_download_url:"https://github.com/"+repo+"/releases/download/"+tag+"/"+name
  })) };
function run(data) {
  const elements = {};
  function element(name) {
    return elements[name] ??= {dataset:{},getAttribute:()=>"true",classList:{toggle(){}},
      removeAttribute(){},replaceWith(node){elements[name]=node;},replaceChildren(){}};
  }
  runInNewContext(script+"\nshowRelease(input)",{document:{documentElement:{},createElement:()=>({dataset:{}}),
    querySelector:element,querySelectorAll:()=>[]},navigator:{language:"en"},AbortSignal,
    fetch:()=>new Promise(()=>{}),input:data});
  return elements;
}
test("desktop links require valid offered packages, feed and checksums",()=>{
  for (const invalid of [{draft:true},{prerelease:true},{tag_name:"latest"},{assets:release.assets.slice(1)},
    {assets:[...release.assets.slice(0,3),{...release.assets[3],browser_download_url:"https://invalid.test"}]}]) {
    assert.equal(run({...release,...invalid})["#mac a"]?.href,undefined);
  }
  assert.equal(run(release)["#win .pending"].href,release.assets[1].browser_download_url);
  assert.equal(run(release)["#mac a"].href,release.assets[0].browser_download_url);
});

test("a Mac release needs a feed and checksums but no Windows link",()=>{
  const assets = release.assets.filter(asset=>!asset.name.endsWith(".exe"));
  const result = run({...release,assets});
  assert.equal(result["#mac a"].href,assets[0].browser_download_url);
  assert.equal(result["#win .pending"],undefined);
  for (const missing of assets) {
    assert.equal(run({...release,assets:assets.filter(a=>a!==missing)})["#mac a"]?.href,undefined);
  }
});

test("AI preview keeps the repeated label and copies only the localized prompt", async()=>{
  const cells = ["alex", "robin", "alex"].map((name,i)=>({
    dataset:{demo:name+"@example.com"}, textContent:i===1?"[K-02]":"[K-01]"
  }));
  const prompt = {dataset:{ru:"Сгруппируй заказы"},textContent:"Group orders"};
  const copy = {dataset:{ru:"Скопировать запрос"},textContent:"Copy prompt",previousElementSibling:prompt};
  const elements = {};
  let pressed="true", copied;
  function element(name) {
    return elements[name] ??= {dataset:{},getAttribute:()=>pressed,
      setAttribute:(_,v)=>{pressed=v;},classList:{toggle(){}}};
  }
  runInNewContext(script,{document:{documentElement:{}, querySelector:element,
    querySelectorAll:s=>({"[data-demo]":cells,"[data-ru]":[prompt,copy],".copy":[copy]})[s]??[]},
    navigator:{language:"ru",clipboard:{writeText:text=>{copied=text;}}},
    setTimeout(){},clearTimeout(){},AbortSignal,fetch:()=>new Promise(()=>{})});
  const toggle=element("#toggle");
  assert.equal(element("#view").textContent,"Копия для ИИ");
  toggle.onclick({target:toggle});
  assert.equal(cells[0].textContent,"alex@example.com");
  assert.equal(element(".answer").hidden,true);
  await copy.onclick();
  assert.equal(copied,"Сгруппируй заказы");
  element("#lang").onclick();
  assert.equal(element("#view").textContent,"Original");
  toggle.onclick({target:toggle});
  assert.deepEqual(cells.map(c=>c.textContent),["[K-01]","[K-02]","[K-01]"]);
  assert.equal(element(".answer").hidden,false);
  await copy.onclick();
  assert.equal(copied,"Group orders");
});

test("static home pages link to the desktop guide and keep the Mac download",async()=>{
  const {macDesktopHtml}=await import("../src/data/marketing.mjs");
  for (const locale of ["en","ru"]) {
    const section=macDesktopHtml(locale);
    assert.match(section,/href="\/desktop\/"/);
    assert.match(section,/href="\/downloads\/ScreenPrivacyBlurMac.dmg"/);
  }
});
