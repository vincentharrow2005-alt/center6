const fs = require('fs');
let code = fs.readFileSync('views/settings.ejs', 'utf8');

const regex = /<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid var\(--border-color\);" id="permissionsChecklist">[\s\S]*?<\/div>/;

const replacement = `<div style="background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid var(--border-color);" id="permissionsChecklist">
                        
                        <div style="margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">
                            <strong style="display: block; margin-bottom: 8px; color: var(--primary-color);">📊 داشبورد و گزارشات</strong>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding-right: 10px;">
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="dashboard"> 📊 داشبورد گزارش‌ها</label>
                            </div>
                        </div>

                        <div style="margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">
                            <strong style="display: block; margin-bottom: 8px; color: var(--primary-color);">📝 عملیات محتوا</strong>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding-right: 10px;">
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="depot"> 🗂️ دپوی محتوا</label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="calendar"> 📅 تقویم انتشار</label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="smart-events"> 🎉 سامانه مناسبت‌ها</label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="media"> 🎨 دارایی‌های دیجیتال</label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="templates"> 📋 موتور قالب‌ساز</label>
                            </div>
                        </div>

                        <div style="margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">
                            <strong style="display: block; margin-bottom: 8px; color: var(--primary-color);">🤝 امور کارفرمایان</strong>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding-right: 10px;">
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="organizations"> 🏢 مدیریت سازمان‌ها</label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="client-portal"> 📱 پورتال کارفرما</label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="invoice"> 🧾 فاکتورهای مالی</label>
                            </div>
                        </div>

                        <div style="margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">
                            <strong style="display: block; margin-bottom: 8px; color: var(--primary-color);">👥 تیم و منابع انسانی</strong>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding-right: 10px;">
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="add-user"> 👤 ثبت همکاران</label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="leaves"> 🌴 مدیریت مرخصی‌ها</label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="team"> 🤝 تیم ما</label>
                            </div>
                        </div>

                        <div style="margin-bottom: 15px;">
                            <strong style="display: block; margin-bottom: 8px; color: var(--primary-color);">⚙️ زیرساخت و امنیت</strong>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding-right: 10px;">
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="settings"> 🛠️ تنظیمات پایه</label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="audit"> 🕵️‍♂️ تاریخچه فعالیت‌ها</label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;"><input type="checkbox" name="perms" value="tokens"> 🔗 سلامت توکن‌ها</label>
                            </div>
                        </div>
                    </div>`;

code = code.replace(regex, replacement);
fs.writeFileSync('views/settings.ejs', code, 'utf8');
