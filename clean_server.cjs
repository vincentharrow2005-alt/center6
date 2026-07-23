const fs = require('fs');

let code = fs.readFileSync('server.ts', 'utf8');

const regex = /\/\/ 4\. Get Dashboard statisticsapiRouter\.get\('\/get_dashboard_stats\.php', \(req, res\) => {: 'error', message: 'کارت یافت نشد' \};\n\}\);\n\n\/\/ 3\. Add or update content\napiRouter\.post\('\/add_content\.php', \(req: any, res: any\) => \{\n.*?res\.json\(\{ status: 'success', message: 'محتوای جدید اضافه شد', data: newContent \}\);\n\}\);/s;

const newCode = code.replace(regex, "");
fs.writeFileSync('server.ts', newCode);
console.log("Success");
