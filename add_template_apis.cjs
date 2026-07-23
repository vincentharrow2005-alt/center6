const fs = require('fs');

let serverFile = fs.readFileSync('server.ts', 'utf-8');

const apisToAdd = `
apiRouter.post('/manage_content_template.php', (req, res) => {
    const { action, template } = req.body;
    if (action === 'add') {
        const newId = contentTemplates.length > 0 ? Math.max(...contentTemplates.map(t => t.id)) + 1 : 1;
        contentTemplates.push({ id: newId, name: template.name, items: template.items });
        saveDatabase(); return res.json({ status: 'success', message: 'قالب جدید اضافه شد' });
    } else if (action === 'update') {
        const tpl = contentTemplates.find(t => t.id === parseInt(template.id));
        if (tpl) {
            tpl.name = template.name;
            tpl.items = template.items;
            saveDatabase(); return res.json({ status: 'success', message: 'قالب ویرایش شد' });
        }
        return res.json({ status: 'error', message: 'قالب یافت نشد' });
    } else if (action === 'delete') {
        contentTemplates = contentTemplates.filter(t => t.id !== parseInt(template.id));
        saveDatabase(); return res.json({ status: 'success', message: 'قالب حذف شد' });
    }
    res.json({ status: 'error', message: 'عملیات نامعتبر' });
});
`;

serverFile = serverFile.replace("apiRouter.get('/get_content_templates.php', (req, res) => {", apisToAdd + "\napiRouter.get('/get_content_templates.php', (req, res) => {");

fs.writeFileSync('server.ts', serverFile);
