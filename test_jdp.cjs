const fs = require('fs');
let code = fs.readFileSync('views/sidebar.ejs', 'utf8');
code = code.replace(
    /jalaliDatepicker\.startWatch\({/,
    "jalaliDatepicker.startWatch({\n            persianDigits: true,"
);
// Make today default as persian numbers too
code = code.replace(
    /fa-IR-u-nu-latn/g,
    "fa-IR"
);
fs.writeFileSync('views/sidebar.ejs', code, 'utf8');
