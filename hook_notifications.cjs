const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const s1 = `        if (!is_draft) {
            events.forEach(ev => {`;

const r1 = `        if (!is_draft) {
            addNotification('تقویم محتوایی تایید شد', \`کارفرما \${org ? org.org_name : ''} تقویم ماه \${month} را تایید نهایی کرد.\`, 'admin', null, '/calendar.php');
            events.forEach(ev => {`;

code = code.replace(s1, r1);

const s2 = `apiRouter.post('/client_review.php', (req, res) => {
    const { content_id, action, comment } = req.body;
    const item = contents.find(c => c.id === parseInt(content_id));
    if(item) {
        item.status = action === 'approve' ? 'approved_by_client' : 'needs_revision';
        res.json({ status: 'success', message: 'وضعیت آپدیت شد' });
    }`;

const r2 = `apiRouter.post('/client_review.php', (req, res) => {
    const { content_id, action, comment } = req.body;
    const item = contents.find(c => c.id === parseInt(content_id));
    if(item) {
        item.status = action === 'approve' ? 'approved_by_client' : 'needs_revision';
        
        const org = organizations.find(o => o.id === item.org_id);
        const actionFa = action === 'approve' ? 'تایید کرد' : 'جهت اصلاح رد کرد';
        addNotification('بازبینی محتوا توسط کارفرما', \`محتوای "\${item.title}" توسط \${org ? org.org_name : ''} \${actionFa}.\`, 'admin', null, '/depot.php');
        if (item.assigned_colleagues && item.assigned_colleagues.length > 0) {
            item.assigned_colleagues.forEach(colId => {
                addNotification('نتیجه بازبینی کارفرما', \`محتوای "\${item.title}" \${actionFa}.\`, 'colleague', parseInt(colId), '/depot.php');
            });
        }
        
        res.json({ status: 'success', message: 'وضعیت آپدیت شد' });
    }`;

code = code.replace(s2, r2);

const s3 = `      if (assigned_colleagues !== undefined) card.assigned_colleagues = assigned_colleagues;`;
const r3 = `      if (assigned_colleagues !== undefined) {
          const old_assigned = card.assigned_colleagues || [];
          card.assigned_colleagues = assigned_colleagues;
          
          // Notify new assignees
          const newlyAssigned = assigned_colleagues.filter(x => !old_assigned.includes(x));
          newlyAssigned.forEach(colId => {
              addNotification('ارجاع کار جدید', \`محتوای "\${card.title}" به شما ارجاع داده شد.\`, 'colleague', parseInt(colId), '/depot.php');
          });
      }`;
code = code.replace(s3, r3);

fs.writeFileSync('server.ts', code);
console.log("Success");
