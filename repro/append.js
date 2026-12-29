// Run from a run.* directory after run.sh, alongside the compiled builds.
const {execFileSync} = require('child_process');
const fs = require('fs');
for (const file of ['index','mask']) {
    fs.writeFileSync(file+'.js',execFileSync('git',['-C','base','show',
          '91dcadc401a2669a3f3851a7a18f1ad4a081b83a:lib/'+file+'.js']));
}
global.document = require('jsdom').jsdom('<html><body></body></html>');
global.window = document.defaultView;
const React = require('react'), DOM = require('react-dom'), Utils = require('react-dom/test-utils');
for(const build of ['./index','./base/lib/index','./fixed/lib/index']) {
    const Input = require(build).default;
    const root = document.createElement('div');
    let calls;
    function onChange(masked,raw) { calls.push([masked,raw]); }
    function render(value) {
        DOM.render(React.createElement(Input,{value,onChange}),root);
        return root.querySelector('input');
    }
    let success=0,total=0,example;
    for(const start of [48,0x660,0x6f0,0x966,0x9e6,0xe50,0x1040,0xff10]) {
        for(let d=0;d<=9;d++) {
            const input = render('12.34');
            calls=[];
            input.value+=String.fromCharCode(start+d);
            const edit=input.value;
            Utils.Simulate.change(input);
            if(calls.length!==1) throw Error('wrong callback count');
            const [[masked,raw]]=calls;
            const echo = render(masked).value;
            const expected='123.4'+d;
            if (start===0x660 && d===5) example={edit,masked,raw,echo,expected};
            total++;
            success+=Number(masked===expected && raw===Number(expected) && echo===expected);
        }
    }
    console.log(JSON.stringify({build,total,success,example}));
    if(success!==(build.includes('fixed')?80:10)) throw Error('unexpected result');
    DOM.unmountComponentAtNode(root);
}
