const fs = require('fs');
let file = fs.readFileSync('views/calendar.ejs', 'utf-8');

const regexToReplace = /if\s*\(window\.monthlyData\[d\]\)\s*\{\s*window\.monthlyData\[d\]\.forEach\(item\s*=>\s*\{\s*if\s*\(item\.is_template_preview\)[\s\S]*?<\/div>\`\);\s*\}/;

const replacement = `if(window.monthlyData[d]) {
                    window.monthlyData[d].forEach(item => {
                        if (item.is_template_preview) {
                            hasTemplatePreview = true;
                            previewColor = item.org_color || '#4f46e5';
                        }
                    });
                }
                
                if (hasTemplatePreview) {
                    cellHtml += \`<div class="day-cell \${isToday ? 'today' : ''}" style="border: 2px dashed \${previewColor}; background: \${previewColor}08;" \${onclickEvent}>\`;
                } else {
                    cellHtml += \`<div class="day-cell \${isToday ? 'today' : ''}" \${onclickEvent}>\`;
                }
                
                cellHtml += \`<div>\${toPersianDigits(d)}</div>\`;

                let itemsHtml = '';
                if(window.monthlyData[d]) {
                    window.monthlyData[d].forEach(item => {
                        if(item.is_template_preview) {
                            let blockColor = item.org_color || '#4f46e5';
                            let logoHtml = item.org_logo ? \`<img src="\${item.org_logo}" style="width:12px; height:12px; border-radius:50%; object-fit:cover; display:inline-block; vertical-align:middle; margin-left:2px;">\` : '';
                            itemsHtml += \`<div style="font-size: 0.75rem; background: \${blockColor}08; border: 1px dashed \${blockColor}30; border-right: 3px dashed \${blockColor}A0; padding: 4px 6px; border-radius: 4px; color: #334155; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; margin-bottom: 2px;" title="\${item.content_type} (\${item.topic}) - کلیک برای افزودن" onclick="event.stopPropagation(); window.openScheduleWithPreview('\${item.org_id}', '\${item.content_type}', '\${item.topic}', \${d}, \${item.count})">\${logoHtml} \${item.count > 1 ? item.count + 'x ' : ''}\${item.content_type} (\${item.topic})</div>\`;
                        } else if(item.is_suggestion) {
                            let logoHtml = item.org_logo ? \`<img src="\${item.org_logo}" style="width:12px; height:12px; border-radius:50%; object-fit:cover; display:inline-block; vertical-align:middle; margin-left:2px;">\` : '';
                            const color = item.org_color || '#4f46e5';
                            itemsHtml += \`<div style="font-size: 0.75rem; background: \${color}08; border: 1px dashed \${color}30; border-right: 3px dashed \${color}A0; padding: 3px 5px; border-radius: 4px; color: #334155; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer;" title="پیشنهاد قالب: \${item.content_type} - \${item.topic}" onclick="event.stopPropagation(); openSuggestionModal(\${item.id})">\${logoHtml} پیشنهاد: \${item.content_type} (\${item.topic})</div>\`;
                        } else {
                            let blockColor = item.org_color || '#4f46e5';
                            let logoHtml = item.org_logo ? \`<img src="\${item.org_logo}" style="width:12px; height:12px; border-radius:50%; object-fit:cover; display:inline-block; vertical-align:middle; margin-left:2px;">\` : '';
                            itemsHtml += \`<div style="font-size: 0.75rem; background: \${blockColor}15; border-right: 3px solid \${blockColor}; padding: 3px 5px; border-radius: 4px; margin-bottom: 2px; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="\${item.content_type} (\${item.topic})">\${logoHtml} \${item.content_type}</div>\`;
                        }
                    });
                }
                
                cellHtml += \`<div class="day-content" style="margin-top: 8px;">\${itemsHtml}</div>\`;
                cellHtml += \`</div>\`;
                daysHtml += cellHtml;
            }
            
            calendarGrid.innerHTML = daysHtml;
        }

        window.openDayDetails = function(dayNumber, dayNameStr) {
            document.getElementById('popupDayNumber').innerText = toPersianDigits(dayNumber) + ' ' + monthNames[currentMonth - 1];
            
            const listEl = document.getElementById('popupContentList');
            const filterEl = document.getElementById('orgFilter');
            const typeFilterEl = document.getElementById('typeFilter');
            const filterVal = filterEl ? filterEl.value : 'all';
            const typeFilterVal = typeFilterEl ? typeFilterEl.value : 'all';
            
            const rawDayData = window.monthlyData[dayNumber] || [];
            const dayData = rawDayData.filter(item => {
                const matchesOrg = filterVal === 'all' || item.org_id == filterVal;
                const matchesType = typeFilterVal === 'all' || item.content_type === typeFilterVal;
                return matchesOrg && matchesType;
            });
            
            if(dayData && dayData.length > 0) {
                let html = '';
                dayData.forEach(item => {
                    let orgName = item.org_name || 'بدون سازمان';
                    let typeName = item.content_type || 'نامشخص';
                    let time = item.publish_time || '--:--';
                    let title = item.title || orgName;
                    
                    let cardHtml = '';
                    
                    if (item.is_template_preview) {
                        const blockColor = item.org_color || '#4f46e5';
                        cardHtml = \`<div class="popup-item" style="cursor:pointer; background: \${blockColor}08; border: 1px dashed \${blockColor}40; transition:transform 0.2s; display: flex; flex-direction: column;" onmouseover="this.style.transform='scale(1.02)'" onmouseout="this.style.transform='scale(1)'" onclick="window.openScheduleWithPreview('\${item.org_id}', '\${item.content_type}', '\${item.topic}', \${dayNumber}, \${item.count})">
                            <div class="popup-item-header">
                                <span class="popup-org-name" style="font-size: 1.1rem; color: #1e293b;">\${title} <span style="font-size:0.75rem; color:#64748b; font-weight:normal;">(پیش‌نمایش قالب)</span></span>
                            </div>
                            <div style="margin-top: 8px; margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 6px;">
                                <span class="popup-content-type" style="background: #ffffff; border: 1px solid #e2e8f0; color: #64748b; display:inline-flex; align-items:center; gap:4px;">\${item.org_logo ? \`<img src="\${item.org_logo}" style="width:16px; height:16px; border-radius:50%; object-fit:cover;">\` : '🏢'} \${orgName}</span>
                                <span class="popup-content-type">\${typeName}</span>
                                <span style="font-size: 0.75rem; color: \${blockColor}; margin-top: auto; margin-bottom: auto; background: \${blockColor}15; padding: 2px 6px; border-radius: 4px; font-weight: bold;">جهت افزودن کلیک کنید</span>
                            </div>
                            <div class="popup-item-footer" style="margin-top: auto;">
                                <span>📅 \${dayNameStr} \${toPersianDigits(dayNumber)} \${monthNames[currentMonth - 1]}</span>
                            </div>
                        </div>\`;
                    } else if (item.is_suggestion) {
                        const color = item.org_color || '#4f46e5';
                        cardHtml = \`<div class="popup-item" style="cursor:pointer; background: \${color}08; border: 1px dashed \${color}40; transition:transform 0.2s; display: flex; flex-direction: column;" onmouseover="this.style.transform='scale(1.02)'" onmouseout="this.style.transform='scale(1)'" onclick="openSuggestionModal(\${item.id})">
                            <div class="popup-item-header">
                                <span class="popup-org-name" style="font-size: 1.1rem; color: #1e293b;">پیشنهاد: \${typeName} <span style="font-size:0.85rem; color:#64748b; font-weight:normal;">(\${item.topic || typeName})</span></span>
                            </div>
                            <div style="margin-top: 8px; margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 6px;">
                                <span class="popup-content-type" style="background: #ffffff; border: 1px solid #e2e8f0; color: #64748b; display:inline-flex; align-items:center; gap:4px;">\${item.org_logo ? \`<img src="\${item.org_logo}" style="width:16px; height:16px; border-radius:50%; object-fit:cover;">\` : '🏢'} \${orgName}</span>
                                <span style="font-size: 0.75rem; color: \${color}; margin-top: auto; margin-bottom: auto; background: \${color}15; padding: 2px 6px; border-radius: 4px; font-weight: bold;">جهت تخصیص کلیک کنید</span>
                            </div>
                            <div class="popup-item-footer" style="margin-top: auto;">
                                <span>📅 \${dayNameStr} \${toPersianDigits(dayNumber)} \${monthNames[currentMonth - 1]}</span>
                            </div>
                        </div>\`;
                    } else {
                        const blockColor = item.org_color || '#4f46e5';
                        cardHtml = \`<div class="popup-item" style="border-right: 4px solid \${blockColor}; cursor:pointer; transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.02)'" onmouseout="this.style.transform='scale(1)'" onclick="window.openContentDetails(\${item.id})">
                            <div class="popup-item-header">
                                <span class="popup-org-name">\${title}</span>
                                <span class="popup-time">\${time}</span>
                            </div>
                            <div style="margin-top: 8px; margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 6px;">
                                <span class="popup-content-type" style="background: #f1f5f9; color: #64748b; display:inline-flex; align-items:center; gap:4px;">\${item.org_logo ? \`<img src="\${item.org_logo}" style="width:16px; height:16px; border-radius:50%; object-fit:cover;">\` : '🏢'} \${orgName}</span>
                                <span class="popup-content-type">\${typeName}</span>
                                \${item.topic ? \`<span class="popup-content-type" style="background: #f0fdf4; color: #166534;">🎯 \${item.topic}</span>\` : ''}
                            </div>
                            <div class="popup-item-footer">
                                <span>\${item.is_published ? '✅ منتشر شده' : '⏳ در حال تدوین'}</span>
                                \${item.project_manager ? \`<span>👤 \${item.project_manager}</span>\` : ''}
                            </div>
                        </div>\`;
                    }
                    html += cardHtml;
                });
                listEl.innerHTML = html;
            } else {
                listEl.innerHTML = '<p style="text-align:center; color:#64748b; padding: 20px;">محتوایی در این روز یافت نشد.</p>';
            }
            document.getElementById('dayPopup').style.display = 'flex';
        }`;

file = file.replace(regexToReplace, replacement);
fs.writeFileSync('views/calendar.ejs', file);
console.log('Replaced successfully');
