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
