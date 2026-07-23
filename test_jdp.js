const fs = require('fs');
let code = fs.readFileSync('views/sidebar.ejs', 'utf8');
code = code.replace(
    /jalaliDatepicker\.startWatch\({/,
    "jalaliDatepicker.startWatch({ persianDigits: true,"
);
fs.writeFileSync('views/sidebar.ejs', code, 'utf8');
