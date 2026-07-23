const fs = require('fs');
const acorn = require('acorn');

const files = fs.readdirSync('views').filter(f => f.endsWith('.ejs'));

files.forEach(f => {
    let content = fs.readFileSync('views/' + f, 'utf8');
    let regex = /<script>([\s\S]*?)<\/script>/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
        let js = match[1];
        try {
            acorn.parse(js, { ecmaVersion: 2020 });
        } catch (e) {
            console.error('Syntax error in ' + f + ': ' + e.message);
            let lines = js.split('\n');
            let errLine = e.loc.line - 1;
            for(let i=Math.max(0, errLine-3); i<=Math.min(lines.length-1, errLine+3); i++) {
                console.error((i===errLine ? '>> ' : '   ') + lines[i]);
            }
        }
    }
});
