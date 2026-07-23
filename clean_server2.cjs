const fs = require('fs');

let code = fs.readFileSync('server.ts', 'utf8');

const s1 = `// 4. Get Dashboard statistics
apiRouter.get('/get_dashboard_stats.php', (req, res) => {: 'error', message: 'کارت یافت نشد' });
});

// 3. Add or update content
apiRouter.post('/add_content.php', (req: any, res: any) => {
  const { action, id, status, title, type, org_id } = req.body;
  
  if (action === 'update_status') {
    const card = contents.find(c => c.id === id);
    if (card) {
      card.status = status;
      return res.json({ status: 'success', message: 'وضعیت با موفقیت بروزرسانی شد' });
    }
    return res.status(404).json({ status: 'error', message: 'کارت یافت نشد' });
  }

  // Otherwise treat as creation
  const newContent: any = {
    id: contents.length > 0 ? Math.max(...contents.map(x => x.id)) + 1 : 1,
    title: title || 'محتوای بدون عنوان',
    org_id: org_id ? parseInt(org_id) : 1,
    content_type: type || 'پوستر گرافیکی',
    project_manager: req.body.project_manager || null,
    assigned_colleagues: req.body.assigned_colleagues || [],
    stages: req.body.stages || [],
    status: 'raw',
    publish_date: req.body.publish_date || '',
    publish_time: req.body.publish_time || '',
    components_count: req.body.components_count || {}
  };
  contents.unshift(newContent);
  res.json({ status: 'success', message: 'محتوای جدید اضافه شد', data: newContent });
});
`;

let newCode = code.replace(s1, "");
fs.writeFileSync('server.ts', newCode);
console.log("Success");
