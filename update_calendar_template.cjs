const fs = require('fs');
let file = fs.readFileSync('views/calendar.ejs', 'utf8');

const applyFuncReplacement = `
        function toggleTemplate() {
            if (window.activeTemplatePreview) {
                // Cancel template
                window.activeTemplatePreview = null;
                document.getElementById('btnApplyTemplate').innerText = '🌟 اعمال قالب';
                document.getElementById('btnApplyTemplate').style.backgroundColor = '#f59e0b';
                renderCalendar();
            } else {
                openApplyTemplateModal();
            }
        }

        async function openApplyTemplateModal() {
            try {
                const [orgRes, tplRes] = await Promise.all([
                    fetch('/api/get_orgs.php', { cache: 'no-store' }),
                    fetch('/api/get_content_templates.php')
                ]);
                const orgData = await orgRes.json();
                const tplData = await tplRes.json();
                
                window.allTemplatesData = tplData;

                const orgSelect = document.getElementById('templateOrg');
                orgSelect.innerHTML = '<option value="">-- انتخاب سازمان --</option>';
                if (orgData.data) {
                    window.orgsData = orgData.data; // Store for preview usage
                    orgData.data.forEach(o => {
                        orgSelect.innerHTML += \`<option value="\${o.id}">\${o.org_name}</option>\`;
                    });
                }
                
                const tplSelect = document.getElementById('templateSelect');
                tplSelect.innerHTML = '<option value="">-- انتخاب قالب --</option>';
                if (tplData) {
                    tplData.forEach(t => {
                        tplSelect.innerHTML += \`<option value="\${t.id}">\${t.name}</option>\`;
                    });
                }
                
                document.getElementById('applyTemplateModal').style.display = 'flex';
            } catch (e) { console.error(e); }
        }

        function applyTemplate() {
            const orgId = document.getElementById('templateOrg').value;
            const tplId = document.getElementById('templateSelect').value;
            if (!orgId || !tplId) return alert('لطفاً سازمان و قالب را انتخاب کنید.');
            
            const tpl = window.allTemplatesData.find(t => t.id == tplId);
            const org = window.orgsData.find(o => o.id == orgId);
            
            if (tpl && org) {
                window.activeTemplatePreview = { org, tpl };
                document.getElementById('btnApplyTemplate').innerText = '❌ لغو قالب';
                document.getElementById('btnApplyTemplate').style.backgroundColor = '#ef4444';
                document.getElementById('applyTemplateModal').style.display = 'none';
                renderCalendar();
            }
        }
`;

file = file.replace(/async function openApplyTemplateModal\(\) \{[\s\S]*?\} catch \(e\) \{ console\.error\(e\); \}[\s\S]*?\}/, applyFuncReplacement);

fs.writeFileSync('views/calendar.ejs', file);
