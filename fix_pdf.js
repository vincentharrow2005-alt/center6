const fs = require('fs');
let code = fs.readFileSync('views/reports.ejs', 'utf8');

const regex = /function exportPDF\(\) \{[\s\S]*?\}\s*<\/script>/;

const replacement = `function exportPDF() {
            const element = document.getElementById('pdfContent');
            const btn = document.getElementById('pdfBtn');
            const header = document.getElementById('pdfHeader');
            
            btn.innerHTML = '⏳ در حال آماده‌سازی...';
            btn.disabled = true;
            header.style.display = 'block';
            
            element.style.width = '1120px';
            element.style.maxWidth = 'none';
            
            const opt = {
                margin:       10,
                filename:     'report.pdf',
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, useCORS: true },
                jsPDF:        { unit: 'mm', format: 'a4', orientation: 'landscape' },
                pagebreak:    { mode: ['css', 'legacy'] }
            };
            
            html2pdf().set(opt).from(element).save().then(() => {
                btn.innerHTML = '📥 خروجی PDF';
                btn.disabled = false;
                header.style.display = 'none';
                element.style.width = '';
                element.style.maxWidth = '';
            }).catch(err => {
                console.error(err);
                btn.innerHTML = '📥 خروجی PDF';
                btn.disabled = false;
                header.style.display = 'none';
                element.style.width = '';
                element.style.maxWidth = '';
                alert('خطا در تولید PDF');
            });
        }
    </script>`;

code = code.replace(regex, replacement);
fs.writeFileSync('views/reports.ejs', code, 'utf8');
