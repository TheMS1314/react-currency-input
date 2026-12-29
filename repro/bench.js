const fs = require('fs');
const {jsdom} = require('jsdom');
global.document = jsdom('<html><body></body></html>');
global.window = document.defaultView;
const React = require('react'), DOM = require('react-dom'), Utils = require('react-dom/test-utils');
const locale = Intl.NumberFormat().resolvedOptions().locale;
if (locale !== process.argv[2]) throw Error('unexpected locale ' + locale);
const sets = {ascii:48,arabic:0x660,persian:0x6f0,devanagari:0x966,bengali:0x9e6,thai:0xe50,myanmar:0x1040,fullwidth:0xff10,mixed:0};
const builds = ['base','fixed','roundOnly'];
const cases = [];
for (let i=0;i<100;i++) {
  const cents = i===0 ? 12345 : 10000 + (i * 7919) % 89000;
  const expected = Math.floor(cents/100)+'.'+String(cents%100).padStart(2,'0');
  for (const [name,start] of Object.entries(sets)) {
    function translate(s) {
      return s.replace(/[0-9]/g,(c,j)=>String.fromCharCode((start || [48,0x660,0x6f0][j%3])+Number(c)));
    }
    cases.push({name,raw:cents/100,expected,typed:translate(String(cents)),prop:translate(expected)});
  }
}
for (const variant of builds) {
  const Input = require('./'+variant+'/lib/index').default;
  const root = document.createElement('div');
  let output, calls;
  const onChange = (masked,raw) => { output=[masked,raw]; calls++; };
  const render = value => DOM.render(React.createElement(Input,{value,onChange}),root);
  render('0');
  const input = root.querySelector('input');
  const rows = {};
  for (const {name,raw,expected,typed,prop} of cases) {
    const row = rows[name] ||= {total:0,callback:0,controlled:0,prop:0,numeric:0};
    row.total++;
    calls=0;
    input.value=typed;
    Utils.Simulate.change(input);
    if(calls!==1) throw Error('wrong event count');
    const ok=output[0]===expected && output[1]===raw;
    row.callback+=Number(ok);
    const echo=render(output[0]);
    row.controlled+=Number(ok && echo.state.value===raw && input.value===expected);
    if(!row.example) row.example={typed,expected,output,echo:input.value};
    row.prop+=Number(render(prop).state.value===raw && input.value===expected);
    row.numeric+=Number(render(raw).state.value===raw && input.value===expected);
  }
  const tie=render(1.005).getMaskedValue();
  DOM.unmountComponentAtNode(root);
  console.log(JSON.stringify({variant,locale,node:process.version,icu:process.versions.icu,rows,tie}));
}
