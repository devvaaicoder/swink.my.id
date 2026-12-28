import test from "node:test";
import assert from "node:assert/strict";
import { createValidator, validateExamples } from "./validate-examples.mjs";
import { validatePageDoc } from "../.build/index.js";

test("all repository examples pass page.schema.json", () => {
  const { count, failures } = validateExamples();
  assert.ok(count >= 5, `expected at least 5 niche examples, got ${count}`);
  assert.deepEqual(failures, []);
});

test("rejects documents violating page.schema.json", () => {
  const validate = createValidator();

  assert.equal(
    validate({
      version: 1,
      niche: "invalid",
      profile: { name: "Test" },
      theme: { preset: "default" },
      blocks: [],
    }),
    false
  );

  assert.equal(
    validate({
      version: 1,
      niche: "dev",
      profile: { name: "Test" },
      theme: { preset: "default" },
      blocks: [
        {
          id: "bad-link",
          type: "links",
          items: [{ label: "Insecure", url: "http://example.com" }],
        },
      ],
    }),
    false
  );

  assert.equal(
    validate({
      version: 1,
      niche: "dev",
      profile: { name: "Test" },
      theme: { preset: "default" },
      blocks: [],
      extraField: true,
    }),
    false
  );
});

test("new typed fields have shared schema/runtime validation and reject malformed inputs", () => {
  const schema = createValidator();
  const doc = {
    version:1,niche:"sm",
    profile:{name:"Example",socials:{ig:"instagram.com/example",wa:"+621234567890",line:"@fixture",wechat:"fixture123",threads:"example123"}},
    theme:{preset:"default",backgroundAssetId:"example/tile-123.webp",font:"mono",canvas:"silk"},
    blocks:[
      {id:"links",type:"links",layout:"grid",style:{border:{width:2,color:"#ff0077"}},items:[{label:"Example",url:"https://example.com",style:{border:{radius:12},glass:true}}]},
      {id:"yt",type:"video",url:"https://youtu.be/A1b2C3d4E5F",autoplay:true},
      {id:"tt",type:"video",url:"https://www.tiktok.com/@fixture/video/1234567890123456789"},
      {id:"photos",type:"photos",items:[{assetId:"example/tile-abcd.webp",alt:"Example"}]},
      {id:"section",type:"section",layout:"grid",items:[{title:"Detail",imageUrl:"https://example.com/detail.jpg",url:"https://example.com/action"}]},
      {id:"hero",type:"landing",variant:"lp-hero",items:[{title:"Example"}]}
    ]
  };
  assert.equal(schema(doc),true,JSON.stringify(schema.errors));
  assert.equal(validatePageDoc(doc),true);
  for (const change of [
    d=>{d.blocks[0].layout="4-columns";},
    d=>{d.blocks[0].style.border.width=99;},
    d=>{d.blocks[0].style.border.color="red; background: url(https://bad.example)";},
    d=>{d.blocks[0].items[0].url="https://example.com@other.example";},
    d=>{d.blocks[1].url="https://youtube.com.evil.test/watch?v=A1b2C3d4E5F";},
    d=>{d.blocks[1].youtubeId="A1b2C3d4E5F";},
    d=>{d.blocks[2].url="https://vm.tiktok.com/abc";},
    d=>{d.blocks[3].items[0].assetId="../../bad.webp";},
    d=>{d.blocks[3].items[0].url="https://bad.example/photo.png";},
    d=>{d.blocks[4].items[0].assetId="example/tile-abcd.webp";},
    d=>{d.theme.canvas="url(https://bad.example)";},
    d=>{d.profile.socials.ig="javascript:alert(1)";}
  ]) {
    const invalid=structuredClone(doc);change(invalid);
    assert.equal(schema(invalid),false,`schema accepted ${JSON.stringify(invalid)}`);
    assert.equal(validatePageDoc(invalid),false,`runtime accepted ${JSON.stringify(invalid)}`);
  }
});

test("existing published v1 links blocks with a title remain render-valid", () => {
  const doc = {
    version: 1, niche: "dev", profile: {name: "Legacy fixture"},
    theme: {preset: "existing", accent: "#ff0077"},
    blocks: [{id:"links-main",type:"links",title:"Social profiles",items:[
      {label:"Example",url:"https://example.com"}
    ]},{id:"lp-1",type:"landing",variant:"lp-hero",items:[{title:"Fixture"}]}]
  };
  const schema = createValidator();
  assert.equal(schema(doc), true, JSON.stringify(schema.errors));
  assert.equal(validatePageDoc(doc),true);
});
