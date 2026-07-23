        let currentDate = new Date();
        let currentJalali = jalaali.toJalaali(currentDate);
        let currentYear = currentJalali.jy;
        let currentMonth = currentJalali.jm;

        const monthNames = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
        const dayNames = ["یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه"];

        window.monthlyData = {};

        // تابع تبدیل اعداد انگلیسی به فارسی
        

        // Template System
        async function openApplyTemplateModal() {
            try {
                const [orgRes, tplRes] = await Promise.all([
                    fetch('/api/get_orgs.php'),
                    fetch('/api/get_content_templates.php')
                ]);
                const orgData = await orgRes.json();
                const tplData = await tplRes.json();
                
                const orgSelect = document.getElementById('templateOrg');
                orgSelect.innerHTML = '<option value="">-- انتخاب سازمان --</option>';
                if (orgData.data) {
                    orgData.data.forEach(o => {
                        orgSelect.innerHTML += `<option value="${o.id}">${o.org_name}</option>`;
                    });
                }
                
                const tplSelect = document.getElementById('templateSelect');
                tplSelect.innerHTML = '<option value="">-- انتخاب قالب --</option>';
                if (tplData) {
                    tplData.forEach(t => {
                        tplSelect.innerHTML += `<option value="${t.id}">${t.name}</option>`;
                    });
                }
                
                document.getElementById('applyTemplateModal').style.display = 'flex';
            } catch (e) { console.error(e); }
        }

        async function applyTemplate() {
            const orgId = document.getElementById('templateOrg').value;
            const tplId = document.getElementById('templateSelect').value;
            if (!orgId || !tplId) return alert('لطفاً سازمان و قالب را انتخاب کنید.');
            
            try {
                const res = await fetch('/api/apply_content_template.php', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ org_id: orgId, template_id: tplId, year: currentYear, month: currentMonth })
                });
                const result = await res.json();
                if (result.status === 'success') {
                    document.getElementById('applyTemplateModal').style.display = 'none';
                    renderCalendar();
                } else {
                    alert(result.message);
                }
            } catch (e) { console.error(e); }
        }

        async function openSuggestionModal(sugId) {
            document.getElementById('currentSuggestionId').value = sugId;
            let sug = null;
            // Find suggestion in window.monthlyData
            for (let day in window.monthlyData) {
                const found = window.monthlyData[day].find(x => x.is_suggestion && x.id === sugId);
                if (found) { sug = found; break; }
            }
            if (!sug) return;
            
            document.getElementById('sugType').innerText = sug.content_type;
            document.getElementById('sugTopic').innerText = sug.topic;
            
            // Load depot for this org
            try {
                const res = await fetch(`/api/get_org_contents.php?org_id=${sug.org_id}`);
                const result = await res.json();
                const list = document.getElementById('sugDepotList');
                list.innerHTML = '';
                if (result.status === 'success') {
                    const available = result.data.filter(c => c.status !== 'done' && !c.publish_date);
                    if (available.length === 0) {
                        list.innerHTML = '<div style="padding:10px; text-align:center; color:#64748b;">محتوای آزادی در دپو یافت نشد.</div>';
                    } else {
                        available.forEach(c => {
                            list.innerHTML += `
                                <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; background:white; border:1px solid #e2e8f0; border-radius:6px; margin-bottom: 5px;">
                                    <div style="flex:1;">
                                        <div style="font-weight:bold; font-size:0.9rem;">${c.title}</div>
                                        <div style="font-size:0.8rem; color:#64748b;">${c.content_type || 'نامشخص'}</div>
                                    </div>
                                    <button class="btn btn-primary" style="padding: 4px 10px; font-size: 0.8rem;" onclick="fulfillSuggestion(${sugId}, ${c.id})">تخصیص</button>
                                </div>`;
                        });
                    }
                }
            } catch (e) { console.error(e); }
            
            document.getElementById('suggestionModal').style.display = 'flex';
        }

        async function dismissSuggestion() {
            const sugId = document.getElementById('currentSuggestionId').value;
            if (!sugId) return;
            if (!confirm('آیا از حذف این پیشنهاد اطمینان دارید؟')) return;
            
            try {
                const res = await fetch('/api/dismiss_template_suggestion.php', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ suggestion_id: sugId })
                });
                const result = await res.json();
                if (result.status === 'success') {
                    document.getElementById('suggestionModal').style.display='none';
                    renderCalendar();
                }
            } catch (e) { console.error(e); }
        }

        async function fulfillSuggestion(sugId, contentId) {
            try {
                const res = await fetch('/api/fulfill_template_suggestion.php', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ suggestion_id: sugId, content_id: contentId })
                });
                const result = await res.json();
                if (result.status === 'success') {
                    document.getElementById('suggestionModal').style.display = 'none';
                    renderCalendar();
                }
            } catch (e) { console.error(e); }
        }

        async function renderCalendar() {
            // اعمال ارقام فارسی برای سال
            document.getElementById('current-month-label').innerText = monthNames[currentMonth - 1] + " " + toPersianDigits(currentYear);
            
            const grid = document.getElementById('calendar-grid');
            const cells = grid.querySelectorAll('.calendar-cell');
            cells.forEach(cell => cell.remove());

            let daysInMonth = 31;
            if (currentMonth > 6 && currentMonth < 12) daysInMonth = 30;
            if (currentMonth === 12) {
                daysInMonth = jalaali.isLeapJalaaliYear(currentYear) ? 30 : 29;
            }

            let firstDayGregorian = jalaali.toGregorian(currentYear, currentMonth, 1);
            let firstDayDateObj = new Date(firstDayGregorian.gy, firstDayGregorian.gm - 1, firstDayGregorian.gd);
            let firstDayOfWeek = (firstDayDateObj.getDay() + 1) % 7; 

            window.monthlyData = {};
            
            const filterEl = document.getElementById('orgFilter');
            const filterVal = filterEl ? filterEl.value : 'all';
            const typeFilterEl = document.getElementById('typeFilter');
            const typeFilterVal = typeFilterEl ? typeFilterEl.value : 'all';
            
            try {
                const response = await fetch(`/api/get_events.php?year=${currentYear}&month=${currentMonth}`);
                const data = await response.json();
                if(data.status === 'success') {
                    data.data.forEach(item => {
                        let day = parseInt(item.publish_day); 
                        if(!window.monthlyData[day]) window.monthlyData[day] = [];
                        window.monthlyData[day].push(item);
                    });
                    if (data.suggestions) {
                        data.suggestions.forEach(sug => {
                            let day = parseInt(sug.day);
                            if(!window.monthlyData[day]) window.monthlyData[day] = [];
                            window.monthlyData[day].push({ ...sug, is_suggestion: true });
                        });
                    }
                }
            } catch (e) {
                console.error("خطا در دریافت اطلاعات", e);
            }

            let newCellsHtml = '';
            for (let i = 0; i < firstDayOfWeek; i++) {
                newCellsHtml += `<div class="calendar-cell empty-cell"></div>`;
            }

            let todayJalali = jalaali.toJalaali(new Date());

            for (let d = 1; d <= daysInMonth; d++) {
                let isToday = (d === todayJalali.jd && currentMonth === todayJalali.jm && currentYear === todayJalali.jy) ? 'today' : '';
                
                let gregorianDay = jalaali.toGregorian(currentYear, currentMonth, d);
                let jsDate = new Date(gregorianDay.gy, gregorianDay.gm - 1, gregorianDay.gd);
                let dayNameStr = dayNames[jsDate.getDay()];

                let onclickEvent = `onclick="openDayDetails(${d}, '${dayNameStr}')"`;

                let cellHtml = `<div class="calendar-cell ${isToday}" ${onclickEvent}>
                                    <div class="day-number">${toPersianDigits(d)}</div>`;
                
                if(window.monthlyData[d]) {
                    let items = window.monthlyData[d].filter(item => {
                        const matchesOrg = filterVal === 'all' || item.org_id == filterVal;
                        const matchesType = typeFilterVal === 'all' || item.content_type === typeFilterVal;
                        return matchesOrg && matchesType;
                    });
                    
                    if (items.length > 0) {
                        let itemsHtml = '<div style="display: flex; flex-direction: column; gap: 4px; width: 100%; max-width: 100%; overflow-x: hidden; overflow-y: auto; max-height: 80px; padding-right: 2px; box-sizing: border-box;">';
                        
                        let displayCount = items.length > 3 ? 3 : items.length;
                        for (let k = 0; k < displayCount; k++) {
                            let item = items[k];
                            let color = item.org_color || '#4f46e5';
                            let title = (item.title || item.org_name || 'پیشنهاد').replace(/"/g, '&quot;');
                            const logoHtml = item.org_logo ? `<img src="${item.org_logo}" style="width:14px; height:14px; border-radius:50%; margin-left:4px; vertical-align:middle; object-fit:cover;">` : '';
                            
                            if (item.is_suggestion) {
                                itemsHtml += `<div style="font-size: 0.75rem; background: ${color}05; border: 1px dashed ${color}; border-right: 3px dashed ${color}; padding: 3px 5px; border-radius: 4px; color: #334155; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer;" title="پیشنهاد قالب: ${item.content_type} - ${item.topic}" onclick="event.stopPropagation(); openSuggestionModal(${item.id})">${logoHtml} پیشنهاد: ${item.content_type} (${item.topic})</div>`;
                            } else {
                                itemsHtml += `<div style="font-size: 0.75rem; background: ${color}15; border-right: 3px solid ${color}; padding: 3px 5px; border-radius: 4px; color: #334155; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${title}" onclick="event.stopPropagation(); openContentDetails(${item.id})">${logoHtml}${title}</div>`;
                            }
                        }
                        
                        if (items.length > 3) {
                            itemsHtml += `<div style="font-size: 0.7rem; color: #64748b; text-align: center; margin-top: 2px; font-weight: bold;">+${toPersianDigits(items.length - 3)} محتوای دیگر</div>`;
                        }
                        
                        itemsHtml += '</div>';
                        cellHtml += itemsHtml;
                    }
                }
                
                cellHtml += '</div>';
                newCellsHtml += cellHtml;
            }
            grid.insertAdjacentHTML('beforeend', newCellsHtml);
            renderListView();
        }


        let currentViewMode = window.innerWidth <= 768 ? 'list' : 'grid';

        function applyViewMode() {
            const btn = document.getElementById('viewToggleBtn');
            const grid = document.getElementById('calendar-grid');
            const list = document.getElementById('list-view-container');
            if(!btn || !grid || !list) return;
            if (currentViewMode === 'list') {
                btn.innerText = '🗓 نمایش تقویم';
                grid.style.display = 'none';
                list.style.display = 'block';
            } else {
                btn.innerText = '📋 نمایش فهرستی';
                grid.style.display = 'grid';
                list.style.display = 'none';
            }
        }
        
        function toggleViewMode() {
            currentViewMode = currentViewMode === 'grid' ? 'list' : 'grid';
            applyViewMode();
            renderCalendar();
        }

        function renderListView() {
            const tbody = document.getElementById('list-view-body');
            tbody.innerHTML = '';
            
            const filterEl = document.getElementById('orgFilter');
            const filterVal = filterEl ? filterEl.value : 'all';
            const typeFilterEl = document.getElementById('typeFilter');
            const typeFilterVal = typeFilterEl ? typeFilterEl.value : 'all';

            let hasItems = false;
            
            Object.keys(window.monthlyData).sort((a,b)=>a-b).forEach(day => {
                const items = window.monthlyData[day].filter(item => {
                    const matchesOrg = filterVal === 'all' || item.org_id == filterVal;
                    const matchesType = typeFilterVal === 'all' || item.content_type === typeFilterVal;
                    return matchesOrg && matchesType;
                });
                
                items.forEach(item => {
                    hasItems = true;
                    const orgName = item.org_name || 'بدون سازمان';
                    const title = item.title || orgName;
                    
                    let stagesProgress = '';
                    if (item.stages && item.stages.length > 0) {
                        const total = item.stages.length;
                        const comp = (item.completed_stages || []).length;
                        stagesProgress = `<div style="background:#f1f5f9; border-radius:10px; overflow:hidden; width:100%; height:8px; margin-top:4px;"><div style="background:#10b981; height:100%; width:${(comp/total)*100}%;"></div></div><div style="font-size:0.7rem; color:#64748b; margin-top:2px;">${comp} از ${total}</div>`;
                    } else {
                        stagesProgress = '<span style="color:#94a3b8; font-size:0.8rem;">مرحله‌ای ندارد</span>';
                    }

                    const rowHtml = `
                        <tr style="border-bottom: 1px solid #f1f5f9; transition: 0.2s;" onmouseover="this.style.backgroundColor='#f8fafc'" onmouseout="this.style.backgroundColor='transparent'">
                            <td style="padding: 12px 10px; font-weight:bold; color:var(--primary-color);">${window.toPersianDigits(day)} ${monthNames[currentMonth-1]}</td>
                            <td style="padding: 12px 10px; font-weight:bold; color:#1e293b;">${title}</td>
                            <td style="padding: 12px 10px;">
                                <div style="display:flex; align-items:center; gap:6px;">
                                    ${item.org_logo ? `<img src="${item.org_logo}" style="width:20px;height:20px;border-radius:50%;object-fit:cover;">` : '🏢'}
                                    <span style="font-size:0.85rem;">${orgName}</span>
                                </div>
                            </td>
                            <td style="padding: 12px 10px;">
                                <div style="display:flex; flex-direction:column; gap:4px;">
                                    <span style="background:#e0e7ff; color:#4f46e5; padding:4px 8px; border-radius:6px; font-size:0.8rem; font-weight:bold; align-self:flex-start;">${item.content_type || 'نامشخص'}</span>
                                    ${(()=>{
                                        let warningHtml = '';
                                        if (item.content_type && item.content_type.includes('ویدئو') || item.content_type.includes('ویدیو')) {
                                            let missing = [];
                                            if (!item.caption) missing.push('کپشن');
                                            if (!item.video_link) missing.push('ویدئو');
                                            if (!item.cover_link) missing.push('کاور');
                                            if (missing.length > 0) {
                                                warningHtml = `<span style="background:#fef2f2; color:#ef4444; border:1px solid #fecaca; padding:3px 6px; border-radius:4px; font-size:0.7rem; font-weight:bold;">⚠️ نقص: ${missing.join('، ')}</span>`;
                                            }
                                        }
                                        return warningHtml;
                                    })()}
                                </div>
                            </td>
                            <td style="padding: 12px 10px; width:120px;">${stagesProgress}</td>
                            <td style="padding: 12px 10px;">
                                <button onclick="openContentDetails(${item.id})" style="background:#f8fafc; border:1px solid #cbd5e1; padding:6px 12px; border-radius:6px; cursor:pointer; color:#334155; font-size:0.85rem; transition:0.2s;" onmouseover="this.style.borderColor='var(--primary-color)'" onmouseout="this.style.borderColor='#cbd5e1'">مشاهده / ویرایش</button>
                            </td>
                        </tr>
                    `;
                    tbody.innerHTML += rowHtml;
                });
            });

            if (!hasItems) {
                tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:30px; color:#94a3b8;">هیچ محتوایی یافت نشد</td></tr>';
            }
        }

        function changeMonth(step) {
            currentMonth += step;
            if (currentMonth > 12) {
                currentMonth = 1;
                currentYear++;
            } else if (currentMonth < 1) {
                currentMonth = 12;
                currentYear--;
            }
            renderCalendar();
        }

        function goToToday() {
            let today = jalaali.toJalaali(new Date());
            currentYear = today.jy;
            currentMonth = today.jm;
            renderCalendar();
        }

        // --- توابع مربوط به پاپ‌آپ ---
        function openDayDetails(dayNumber, dayNameStr) {
            const modal = document.getElementById('contentModal');
            const modalTitle = document.getElementById('modalTitle');
            const modalBody = document.getElementById('modalBody');
            
            modalTitle.innerText = `محتواهای ${dayNameStr} ${toPersianDigits(dayNumber)} ${monthNames[currentMonth - 1]}`;
            modalBody.innerHTML = '';
            
            const filterEl = document.getElementById('orgFilter');
            const filterVal = filterEl ? filterEl.value : 'all';
            const typeFilterEl = document.getElementById('typeFilter');
            const typeFilterVal = typeFilterEl ? typeFilterEl.value : 'all';

            const rawDayData = window.monthlyData[dayNumber] || [];
            const dayData = rawDayData.filter(item => {
                const matchesOrg = filterVal === 'all' || item.org_id == filterVal;
                const matchesType = typeFilterVal === 'all' || item.content_type === typeFilterVal;
                return matchesOrg && matchesType;
            });
            
            if(dayData && dayData.length > 0) {
                dayData.forEach(item => {
                    let orgName = item.org_name || 'بدون سازمان';
                    let typeName = item.content_type || 'نامشخص';
                    let time = item.publish_time || '--:--';
                    let title = item.title || orgName;
                    
                    let stagesHtml = '';
                    if (item.stages && item.stages.length > 0) {
                        let completed = item.completed_stages || [];
                        let remaining = item.stages.filter(s => !completed.includes(s));
                        if (remaining.length === 0) {
                            stagesHtml = '<div style="margin-top:8px; color: #16a34a; font-weight: bold; font-size: 0.85rem;">✅ آماده انتشار</div>';
                        } else {
                            stagesHtml = '<div style="margin-top: 8px; display: flex; flex-wrap: wrap; gap: 4px;">' + 
                                remaining.map(s => `<span style="background: #f1f5f9; color: #475569; padding: 2px 6px; border-radius: 4px; font-size: 0.7rem;">${s}</span>`).join('') +
                                '</div>';
                        }
                    }

                    let cardHtml = `
                        <div class="popup-item" style="cursor:pointer; transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.02)'" onmouseout="this.style.transform='scale(1)'" onclick="openContentDetails(${item.id})">
                            <div class="popup-item-header">
                                <span class="popup-org-name" style="font-size: 1.1rem; color: #1e293b;">${title}</span>
                            </div>
                            <div style="margin-top: 8px; margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 6px;">
                                <span class="popup-content-type" style="background: #f1f5f9; color: #64748b; display:inline-flex; align-items:center; gap:4px;">${item.org_logo ? `<img src="${item.org_logo}" style="width:16px; height:16px; border-radius:50%; object-fit:cover;">` : '🏢'} ${orgName}</span>
                                <span class="popup-content-type">${typeName}</span>
                                ${(()=>{
                                    let warningHtml = '';
                                    if (item.content_type && item.content_type.includes('ویدئو') || item.content_type.includes('ویدیو')) {
                                        let missing = [];
                                        if (!item.caption) missing.push('کپشن');
                                        if (!item.video_link) missing.push('ویدئو');
                                        if (!item.cover_link) missing.push('کاور');
                                        if (missing.length > 0) {
                                            warningHtml = `<span style="background:#fef2f2; color:#ef4444; border:1px solid #fecaca; padding:4px 8px; border-radius:12px; font-size:0.75rem; font-weight:bold;">⚠️ نقص: ${missing.join('، ')}</span>`;
                                        }
                                    }
                                    return warningHtml;
                                })()}
                            </div>
                            ${stagesHtml}
                            <div class="popup-item-footer">
                                <span>📅 ${dayNameStr} ${toPersianDigits(dayNumber)} ${monthNames[currentMonth - 1]}</span>
                                <span class="popup-time">⏰ ساعت ${toPersianDigits(time)}</span>
                            </div>
                        </div>
                    `;
                    modalBody.innerHTML += cardHtml;
                });
                modalBody.innerHTML += `<div style="text-align: center; margin-top: 15px;">
                        <button class="btn-add-content" onclick="addNewContent(${dayNumber})">
                            + اضافه کردن محتوای دیگر
                        </button>
                    </div>`;
            } else {
                modalBody.innerHTML = `
                    <div style="text-align: center; padding: 30px 10px;">
                        <p style="color:#64748b; font-size: 1.1rem; margin-bottom: 25px; line-height: 1.8;">
                            هنوز محتوایی برای این روز (با فیلترهای فعلی) برنامه‌ریزی نشده است.
                        </p>
                        <button class="btn-add-content" onclick="addNewContent(${dayNumber})">
                            + اضافه کردن محتوا
                        </button>
                    </div>
                `;
            }

            modal.style.display = 'flex';
        }

        
function updateScheduleTeamCheckboxes() {
    const mgr = document.getElementById('newScheduleManager').value;
    const checkboxes = document.querySelectorAll('input[name="newScheduleTeam_cb"]');
    checkboxes.forEach(cb => {
        if (mgr && cb.value === mgr) {
            cb.disabled = true;
            cb.checked = false;
            cb.parentElement.style.opacity = '0.5';
        } else {
            cb.disabled = false;
            cb.parentElement.style.opacity = '1';
        }
    });
}
        function closeModal(forceClose = false, event = null) {
            if (forceClose || (event && event.target.id === 'contentModal')) {
                document.getElementById('contentModal').style.display = 'none';
            }
        }

        function closeItemDetailsModal(forceClose = false, event = null) {
            if (forceClose || (event && event.target.id === 'itemDetailsModal')) {
                document.getElementById('itemDetailsModal').style.display = 'none';
            }
        }

        function openContentDetails(id, editMode = false) {
    const item = Object.values(window.monthlyData).flat().find(i => i.id == id);
    if (!item) return;

    let stagesHtml = '<div style="color: #94a3b8; font-size: 0.9rem;">مرحله‌ای تعریف نشده</div>';
    if (item.stages && item.stages.length > 0) {
        let completed = item.completed_stages || [];
        stagesHtml = '<div style="display: flex; flex-direction: column; gap: 8px;">' + 
            item.stages.map(s => {
                const isChecked = completed.includes(s) ? 'checked' : '';
                const style = isChecked ? 'text-decoration: line-through; color: #94a3b8;' : 'color: #1e293b; font-weight: bold;';
                return `<label style="display: flex; align-items: center; gap: 8px; cursor: pointer; background: #f8fafc; padding: 8px 12px; border-radius: 8px; border: 1px solid #e2e8f0;" onclick="event.stopPropagation()">
                            <input type="checkbox" ${isChecked} onchange="toggleStage(${item.id}, '${s}', this.checked)">
                            <span style="${style}">${s}</span>
                        </label>`;
            }).join('') + 
            '</div>';
    }

    
    let mgrDisplay = '<span style="color:#94a3b8">تعیین نشده</span>';
    if (item.project_manager) {
        const mgr = (window.allColleagues || []).find(c => c.full_name === item.project_manager);
        const mAvatar = mgr && mgr.avatar_url ? mgr.avatar_url : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';
        mgrDisplay = `<span style="display:inline-flex; align-items:center; gap:4px;"><img src="${mAvatar}" style="width:20px; height:20px; border-radius:50%; object-fit:cover;"> ${item.project_manager}</span>`;
    }
    
    let teamHtml = '<div style="color: #94a3b8; font-size: 0.9rem;">تیمی اختصاص نیافته</div>';
    if (item.assigned_colleagues && item.assigned_colleagues.length > 0) {
        teamHtml = '<div style="display:flex; flex-wrap:wrap; gap:8px;">' + item.assigned_colleagues.map(name => {
            const coll = (window.allColleagues || []).find(c => c.full_name === name);
            const avatar = coll && coll.avatar_url ? coll.avatar_url : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';
            return `<span style="display:inline-flex; align-items:center; gap:4px; background:#f1f5f9; padding:2px 8px; border-radius:12px; font-size:0.85rem; border:1px solid #e2e8f0;"><img src="${avatar}" style="width:20px; height:20px; border-radius:50%; object-fit:cover;"> ${name}</span>`;
        }).join('') + '</div>';
    }
    
    let platformsHtml = '<div style="color: #94a3b8; font-size: 0.9rem;">پلتفرمی مشخص نشده</div>';
    if (item.publish_platforms && item.publish_platforms.length > 0) {
        platformsHtml = item.publish_platforms.map(p => {
            const platformSetting = window.allSettings?.platform?.find(sp => sp.setting_key === p);
            const icon = platformSetting && platformSetting.icon ? platformSetting.icon : p;
            let logoHtml = '';
            if (platformSetting && platformSetting.logo_url) {
                logoHtml = `<img src="${platformSetting.logo_url}" style="width:16px; height:16px; object-fit:cover; border-radius:50%; vertical-align:middle; margin-right:4px;">`;
            }
            
            const isPublished = (item.published_platforms || []).includes(p);
            const bgColor = isPublished ? '#dcfce3' : '#fdf2f8';
            const color = isPublished ? '#16a34a' : '#db2777';
            const style = `cursor:pointer; background: ${bgColor}; color: ${color}; padding: 2px 8px; border-radius: 4px; font-size: 1rem; display:inline-flex; align-items:center; border: 1px solid ${isPublished ? '#bbf7d0' : 'transparent'}; transition: 0.2s;`;
            
            return `<span style="${style}" title="${p}" onclick="event.stopPropagation(); togglePlatformPublished(${item.id}, '${p}', ${!isPublished})">
                ${isPublished ? '<span style="font-size:0.7rem; margin-left:4px;">✔️</span>' : ''}${logoHtml || icon}
            </span>`;
        }).join(' ');
    }

    const safeCaption = (item.caption || '').replace(/"/g, '&quot;');
    const safeVideoLink = (item.video_link || '').replace(/"/g, '&quot;');
    const safeCoverLink = (item.cover_link || '').replace(/"/g, '&quot;');

    const isValidUrl = (str) => {
        try { new URL(str); return true; } catch (e) { return false; }
    };
    
    const renderLinkGroup = (title, field, value) => {
        const isValid = value && isValidUrl(value);
        const icon = isValid ? '<span style="color: green; font-weight:bold;">✔</span>' : (value ? '<span style="color: red; font-weight:bold;">✖</span>' : '<span style="color: #94a3b8;">-</span>');
        
        return `
            <div style="background: #f8fafc; padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0; display:flex; align-items:center; gap: 12px; flex-wrap:wrap;">
                <span style="font-weight:bold; min-width: 100px;">${title}:</span>
                ${icon}
                ${value ? `<a href="${value}" target="_blank" style="background: var(--primary-color); color: white; padding: 6px 16px; border-radius: 6px; text-decoration: none; font-size:0.9rem;">${title}</a>` : '<span style="font-size:0.9rem; color:#94a3b8;">لینکی ثبت نشده</span>'}
                ${value ? `<button onclick="navigator.clipboard.writeText('${value}'); alert('کپی شد')" style="background:none; border:none; cursor:pointer; font-size:1.2rem;" title="کپی لینک">📋</button>` : ''}
                <button onclick="document.getElementById('edit_${field}').style.display='block'" style="background:none; border:none; cursor:pointer; font-size:1.2rem;" title="ویرایش لینک">⚙️</button>
                <div id="edit_${field}" style="display:none; width:100%; margin-top:8px;">
                    <input type="text" id="input_${field}" value="${value}" style="width:100%; padding:8px; border:1px solid #ddd; border-radius:6px; margin-bottom:8px;" placeholder="لینک جدید را وارد کنید">
                    <button onclick="saveField(${item.id}, '${field}', document.getElementById('input_${field}').value)" style="background: #10b981; color: white; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer;">ثبت</button>
                    <button onclick="document.getElementById('edit_${field}').style.display='none'" style="background: #f1f5f9; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer;">انصراف</button>
                </div>
            </div>
        `;
    };

    let componentsHtml = '';
    if (item.components_count && Object.keys(item.components_count).length > 0) {
        componentsHtml = `<div style="display:flex; gap: 6px; font-size: 0.85rem; margin-top: 6px; flex-wrap: wrap;">`;
        for (const [key, count] of Object.entries(item.components_count)) {
            if (count > 0) {
                componentsHtml += `<span style="background: #fee2e2; color: #b91c1c; padding: 4px 10px; border-radius: 8px; font-weight: bold; font-size: 0.95rem; border: 1px solid #fca5a5; display: inline-flex; align-items: center; gap: 4px;">📦 ${window.toPersianDigits(count)} عدد ${key}</span>`;
            }
        }
        componentsHtml += `</div>`;
    }

    let titleBlock = `
        <div style="border-bottom: 1px dashed #e2e8f0; padding-bottom: 10px; display:flex; justify-content:space-between; align-items:flex-start;">
            <div style="display:flex; flex-direction:column; gap:4px;">
                <span style="font-size: 1.3rem; font-weight: bold; color: var(--primary-color);">${item.title || 'بدون عنوان'}</span>
                ${componentsHtml}
            </div>
            <button onclick="openContentDetails(${item.id}, true)" style="background:#e2e8f0; border:none; padding:6px 12px; border-radius:6px; font-size:0.9rem; cursor:pointer; color:#334155;">✏️ ویرایش کلی (مدیر)</button>
        </div>
    `;

    if (editMode) {
        titleBlock = `
            <div style="border-bottom: 1px dashed #e2e8f0; padding-bottom: 10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 10px;">
                    <input type="text" id="edit_title" value="${item.title || ''}" style="width:100%; padding:8px; border:1px solid #ddd; border-radius:6px; font-size:1.1rem; font-weight:bold; color:var(--primary-color);" placeholder="عنوان محتوا">
                    <button onclick="openContentDetails(${item.id}, false)" style="background:#f1f5f9; border:none; padding:6px 12px; border-radius:6px; font-size:0.9rem; cursor:pointer; margin-right:8px; color:#334155;">بازگشت</button>
                </div>
                <div style="font-size:0.85rem; color:#64748b; margin-bottom: 5px; font-weight:bold;">تعداد اجزای محتوا:</div>
                <div style="display:flex; gap: 8px; flex-wrap: wrap;">
                    <label style="display:flex; align-items:center; gap:4px;"><input type="number" min="0" class="edit-comp-count" data-name="ویدئو" value="${item.components_count?.['ویدئو'] || 0}" style="width:50px; padding:4px; border:1px solid #ddd; border-radius:4px; text-align:center;"> ویدئو</label>
                    <label style="display:flex; align-items:center; gap:4px;"><input type="number" min="0" class="edit-comp-count" data-name="پوستر گرافیکی" value="${item.components_count?.['پوستر گرافیکی'] || 0}" style="width:50px; padding:4px; border:1px solid #ddd; border-radius:4px; text-align:center;"> پوستر</label>
                    <label style="display:flex; align-items:center; gap:4px;"><input type="number" min="0" class="edit-comp-count" data-name="فایل صوتی" value="${item.components_count?.['فایل صوتی'] || 0}" style="width:50px; padding:4px; border:1px solid #ddd; border-radius:4px; text-align:center;"> صوت</label>
                    <label style="display:flex; align-items:center; gap:4px;"><input type="number" min="0" class="edit-comp-count" data-name="متن/کپشن" value="${item.components_count?.['متن/کپشن'] || 0}" style="width:50px; padding:4px; border:1px solid #ddd; border-radius:4px; text-align:center;"> متن</label>
                    <label style="display:flex; align-items:center; gap:4px;"><input type="number" min="0" class="edit-comp-count" data-name="استوری" value="${item.components_count?.['استوری'] || 0}" style="width:50px; padding:4px; border:1px solid #ddd; border-radius:4px; text-align:center;"> استوری</label>
                </div>
            </div>
        `;
    }

    let fieldsHtml = '';
    if (!editMode) {
        fieldsHtml = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                <div><strong style="color:#64748b; font-size:0.85rem;">سازمان / کارفرما:</strong> <div style="margin-top:4px; display:flex; align-items:center; gap:6px;">${item.org_logo ? `<img src="${item.org_logo}" style="width:24px; height:24px; border-radius:50%; object-fit:cover;">` : '🏢'} ${item.org_name || '<span style="color:#94a3b8">مشخص نشده</span>'}</div></div>
                <div><strong style="color:#64748b; font-size:0.85rem;">نوع محتوا:</strong> <div style="margin-top:4px;"><span style="background:#e0e7ff; color:#4f46e5; padding:4px 10px; border-radius:6px; font-weight:bold;">${item.content_type || 'نامشخص'}</span></div></div>
                
                <div><strong style="color:#64748b; font-size:0.85rem;">👤 مدیر پروژه:</strong> <div style="margin-top:4px;">${mgrDisplay}</div></div>
                <div><strong style="color:#64748b; font-size:0.85rem;">👥 همکاران تیم:</strong> <div style="margin-top:4px;">${teamHtml}</div></div>
                
                <div><strong style="color:#64748b; font-size:0.85rem;">📅 تاریخ انتشار:</strong> <div style="margin-top:4px;">${formatPublishDate(item.publish_date, item.publish_time)}</div></div>
                <div><strong style="color:#64748b; font-size:0.85rem;">📱 پلتفرم‌های انتشار:</strong> <div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap;">${platformsHtml}</div></div>
            </div>
        `;
    } else {
        const orgOptions = (window.allOrgs || []).map(o => `<option value="${o.id}" ${item.org_id == o.id ? 'selected' : ''}>${o.org_name}</option>`).join('');
        const typeOptions = (window.allSettings?.content_type || []).map(t => `<option value="${t.setting_key}" ${item.content_type == t.setting_key ? 'selected' : ''}>${t.setting_key}</option>`).join('');
        const mgrDatalist = (window.allColleagues || []).map(u => `<option value="${u.full_name}">`).join('');
        const teamCheckboxes = (window.allColleagues || []).map(u => `
            <label class="team-checkbox-item" style="display:flex; align-items:center; gap:6px; padding:4px 0; font-size:0.9rem; cursor:pointer;">
                <input type="checkbox" name="edit_team_cb" value="${u.full_name}" ${(item.assigned_colleagues || []).includes(u.full_name) ? 'checked' : ''}>
                <span class="team-name">${u.full_name}</span>
            </label>
        `).join('');
        const platOptions = (window.allSettings?.platform || []).map(p => `<label><input type="checkbox" name="edit_platforms" value="${p.setting_key}" ${(item.publish_platforms || []).includes(p.setting_key) ? 'checked' : ''}> ${p.setting_key}</label>`).join(' &nbsp; ');
        const stagesOptions = (window.allSettings?.stages || []).map(s => `<label><input type="checkbox" name="edit_stages" value="${s.setting_key}" ${(item.stages || []).includes(s.setting_key) ? 'checked' : ''}> ${s.setting_key}</label>`).join(' &nbsp; ');

        fieldsHtml = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                <div>
                    <strong style="color:#64748b; font-size:0.85rem;">🏢 سازمان / کارفرما:</strong>
                    <select id="edit_org_id" style="width:100%; padding:8px; border:1px solid #ddd; border-radius:6px; margin-top:4px;">
                        <option value="">-- انتخاب --</option>
                        ${orgOptions}
                    </select>
                </div>
                <div>
                    <strong style="color:#64748b; font-size:0.85rem;">نوع محتوا:</strong>
                    <select id="edit_content_type" style="width:100%; padding:8px; border:1px solid #ddd; border-radius:6px; margin-top:4px;">
                        <option value="">-- انتخاب --</option>
                        ${typeOptions}
                    </select>
                </div>
                <div>
                    <strong style="color:#64748b; font-size:0.85rem;">👤 مدیر پروژه:</strong>
                    <input type="text" id="edit_project_manager" list="mgr_suggestions" value="${item.project_manager || ''}" onchange="handleManagerChange()" oninput="handleManagerChange()"  style="width:100%; padding:8px; border:1px solid #ddd; border-radius:6px; margin-top:4px;" placeholder="جستجو یا انتخاب...">
                    <datalist id="mgr_suggestions">
                        ${mgrDatalist}
                    </datalist>
                </div>
                <div>
                    <strong style="color:#64748b; font-size:0.85rem;">👥 همکاران تیم:</strong>
                    <div style="margin-top:4px; border:1px solid #ddd; border-radius:6px; padding:8px; background:white;">
                        <input type="text" id="team_filter" placeholder="🔍 جستجوی همکار..." onkeyup="filterTeam()" style="width:100%; padding:6px; border:1px solid #e2e8f0; border-radius:4px; margin-bottom:8px; font-size:0.85rem;">
                        <div id="team_checkbox_list" style="max-height:120px; overflow-y:auto; display:flex; flex-direction:column; gap:2px;">
                            ${teamCheckboxes}
                        </div>
                    </div>
                </div>
                <div>
                    <strong style="color:#64748b; font-size:0.85rem;">📅 تاریخ انتشار:</strong>
                    <div style="display:flex; gap:10px;"><input type="text" id="edit_publish_date" value="${item.publish_date || ''}" style="flex:1; padding:8px; border:1px solid #ddd; border-radius:6px; margin-top:4px;" placeholder="1405/05/10"><input type="time" id="edit_publish_time" value="${item.publish_time || ''}" style="width:120px; padding:8px; border:1px solid #ddd; border-radius:6px; margin-top:4px;" placeholder="ساعت انتشار"></div>
                </div>
                <div>
                    <strong style="color:#64748b; font-size:0.85rem;">📱 پلتفرم‌های انتشار:</strong>
                    <div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:12px;">
                        ${platOptions}
                    </div>
                </div>
                <div style="grid-column:span 2;">
                    <strong style="color:#64748b; font-size:0.85rem;">📋 مراحل تولید لازم:</strong>
                    <div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:12px; background:#f8fafc; padding:12px; border-radius:8px; border:1px solid #e2e8f0;">
                        ${stagesOptions}
                    </div>
                </div>
            </div>
        `;
    }

    const html = `
        <div style="display: flex; flex-direction: column; gap: 20px; font-size: 0.95rem;">
            ${titleBlock}
            
            ${fieldsHtml}

            <!-- لینک‌ها -->
            <div style="display:flex; flex-direction:column; gap: 12px;">
                ${renderLinkGroup('فایل ویدئو', 'video_link', item.video_link || '')}
                ${renderLinkGroup('کاور ویدئو', 'cover_link', item.cover_link || '')}
            </div>

            <!-- کپشن -->
            <div style="background: #f8fafc; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <strong style="color:#0f172a;">📝 متن کپشن:</strong>
                    <button onclick="navigator.clipboard.writeText(document.getElementById('caption_text').value); alert('کپشن کپی شد')" style="background:#e2e8f0; border:none; padding:4px 12px; border-radius:6px; cursor:pointer; font-size:0.9rem;">📋 کپی کل متن</button>
                </div>
                <textarea id="caption_text" rows="4" style="width:100%; padding:12px; border:1px solid #ddd; border-radius:8px; resize:vertical; font-family:inherit;" placeholder="متن کپشن را اینجا بنویسید...">${item.caption || ''}</textarea>
                <div style="text-align:left; margin-top:8px;">
                    <button onclick="saveField(${item.id}, 'caption', document.getElementById('caption_text').value)" style="background: #10b981; color: white; border: none; padding: 6px 16px; border-radius: 6px; cursor: pointer;">ذخیره کپشن</button>
                </div>
            </div>
            
            ${!editMode ? `<div style="background: #f8fafc; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
                <strong style="color:#0f172a; display:block; margin-bottom:12px;">📋 مراحل انجام کار:</strong>
                ${stagesHtml}
            </div>` : ''}

            ${editMode ? `<div style="margin-top:20px;">
                <button onclick="saveAllEditFields(${item.id})" style="width:100%; padding:14px; background:var(--primary-color); color:white; border:none; border-radius:8px; font-weight:bold; cursor:pointer; font-size:1.1rem;">💾 ذخیره همه تغییرات</button>
            </div>` : ''}
        </div>
    `;

    document.getElementById('detailsContent').innerHTML = html;
    document.getElementById('detailsModal').style.display = 'flex';
}
window.openContentDetails = openContentDetails;

async function saveAllEditFields(id) {
    const title = document.getElementById('edit_title').value;
    const org_id = document.getElementById('edit_org_id').value;
    const content_type = document.getElementById('edit_content_type').value;
    const project_manager = document.getElementById('edit_project_manager').value;
    
    const assigned_colleagues = Array.from(document.querySelectorAll('input[name="edit_team_cb"]:checked')).map(cb => cb.value);
    
    const publish_date = document.getElementById('edit_publish_date').value;
    const publish_time = document.getElementById('edit_publish_time').value;
    
    const publish_platforms = Array.from(document.querySelectorAll('input[name="edit_platforms"]:checked')).map(cb => cb.value);
    const stages = Array.from(document.querySelectorAll('input[name="edit_stages"]:checked')).map(cb => cb.value);

    try {
        
        const components_count = {};
        document.querySelectorAll('.edit-comp-count').forEach(input => {
            const val = parseInt(input.value);
            if (val > 0) components_count[input.dataset.name] = val;
        });
        
        const payload = {
            id, title, org_id, content_type, project_manager, 
            assigned_colleagues, publish_date, publish_time, publish_platforms, stages,
            components_count
        };
        const res = await fetch('/api/update_content_details.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (result.status === 'success') {
            await renderCalendar();
            openContentDetails(id, false);
        } else {
            alert('خطا در ثبت اطلاعات');
        }
    } catch(e) {
        console.error(e);
        alert('خطا در ارتباط با سرور');
    }
}

window.saveAllEditFields = saveAllEditFields;

window.filterTeam = function() {
    const term = document.getElementById('team_filter').value.toLowerCase();
    const items = document.querySelectorAll('.team-checkbox-item');
    items.forEach(item => {
        const name = item.querySelector('.team-name').innerText.toLowerCase();
        if (name.includes(term)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
};

async function saveField(id, field, value) {
    try {
        const payload = { id };
        payload[field] = value;
        const res = await fetch('/api/update_content_details.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (result.status === 'success') {
            await renderCalendar();
            openContentDetails(id, false);
        } else {
            alert('خطا در ثبت اطلاعات');
        }
    } catch(e) {
        console.error(e);
        alert('خطا در ارتباط با سرور');
    }
}

window.saveField = saveField;

function closeDetailsModal() {
    document.getElementById('detailsModal').style.display = 'none';
}
window.closeDetailsModal = closeDetailsModal;

async function toggleStage(id, stage, isChecked) {
    try {
        const res = await fetch('/api/toggle_stage.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ id, stage, isChecked })
        });
        const result = await res.json();
        if (result.status === 'success') {
            const item = Object.values(window.monthlyData).flat().find(i => i.id == id);
            if(item) {
                if(!item.completed_stages) item.completed_stages = [];
                if(isChecked) {
                    if(!item.completed_stages.includes(stage)) item.completed_stages.push(stage);
                } else {
                    item.completed_stages = item.completed_stages.filter(s => s !== stage);
                }
                openContentDetails(id); // refresh modal
            }
        }
    } catch(e) {
        console.error(e);
    }
}
window.toggleStage = toggleStage;

window.handleManagerChange = function() {
    const mgrValue = document.getElementById('edit_project_manager').value.trim();
    const checkboxes = document.querySelectorAll('input[name="edit_team_cb"]');
    checkboxes.forEach(cb => {
        const span = cb.nextElementSibling;
        if (cb.value === mgrValue && mgrValue !== '') {
            cb.disabled = true;
            cb.checked = false;
            span.style.textDecoration = 'line-through';
            span.style.color = '#94a3b8';
        } else {
            cb.disabled = false;
            span.style.textDecoration = 'none';
            span.style.color = 'inherit';
        }
    });
};

const originalOpenContentDetails = window.openContentDetails;

    window.toEnglishDigits = function (str) {
        const persianNumbers = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
        const arabicNumbers  = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
        if (!str) return str;
        return str.toString().replace(/[۰-۹]/g, function (w) {
            return persianNumbers.indexOf(w);
        }).replace(/[٠-٩]/g, function (w) {
            return arabicNumbers.indexOf(w);
        });
    };

    function formatPublishDate(dateStr, timeStr) {
        let timePart = timeStr ? ' - ساعت ' + timeStr : '';

        if (!dateStr) return '<span style="color:#94a3b8">تعیین نشده</span>';
        const parts = window.toEnglishDigits(dateStr).split('/');
        if (parts.length === 3 && window.jalaali) {
            const y = parseInt(parts[0]);
            const m = parseInt(parts[1]);
            const d = parseInt(parts[2]);
            const g = window.jalaali.toGregorian(y, m, d);
            const date = new Date(g.gy, g.gm - 1, g.gd);
            const days = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
            const dayName = days[date.getDay()];
            return dayName + ' ' + window.toPersianDigits(dateStr) + (timePart ? window.toPersianDigits(timePart) : '');
        }
        return window.toPersianDigits(`${dateStr}${timePart}`);
    }
    
    window.openContentDetails = function(id, editMode = false) {
    originalOpenContentDetails(id, editMode);
    if (editMode) {
        setTimeout(() => {
            if (window.handleManagerChange) window.handleManagerChange();
        }, 50);
    }
};

                // تابعی که با زدن دکمه "اضافه کردن محتوا" فراخوانی می‌شود
        let selectedDayStr = '';
        async function addNewContent(dayNumber) {
            // ساخت رشته تاریخ
            const y = currentYear.toString();
            const m = currentMonth.toString().padStart(2, '0');
            const d = dayNumber.toString().padStart(2, '0');
            selectedDayStr = `${y}/${m}/${d}`;
            
            // بستن مدال قبلی اگر باز است
            closeModal(true);
            
            const modal = document.getElementById('scheduleModal');
            document.getElementById('scheduleModalTitle').innerText = 'افزودن محتوا برای تاریخ ' + toPersianDigits(selectedDayStr);
            
            // ریست فرم
            document.getElementById('scheduleOrg').innerHTML = '<option value="">-- انتخاب سازمان --</option>';
            document.getElementById('existingContentsSection').style.display = 'none';
            document.getElementById('orgContentsList').innerHTML = '';
            document.getElementById('newScheduleTitle').value = '';
            document.getElementById('newContentSection').style.display = 'none';
            
            try {
                // لود سازمان‌ها
                const orgRes = await fetch('/api/get_orgs.php');
                const orgData = await orgRes.json();
                if (orgData.data) {
                    const select = document.getElementById('scheduleOrg');
                    orgData.data.forEach(o => {
                        select.innerHTML += `<option value="${o.id}">${o.org_name}</option>`;
                    });
                }
                
                // لود همکاران
                const colRes = await fetch('/api/get_colleagues.php');
                const colData = await colRes.json();
                const mgrSelect = document.getElementById('newScheduleManager');
                const teamSelect = document.getElementById('newScheduleTeamCheckboxes');
                mgrSelect.innerHTML = '<option value="">-- انتخاب مدیر پروژه --</option>';
                teamSelect.innerHTML = '';
                if (colData.users) {
                    colData.users.forEach(u => {
                        mgrSelect.innerHTML += `<option value="${u.full_name}">${u.full_name}</option>`;
                        teamSelect.innerHTML += `<label style="display:flex; align-items:center; gap:6px; font-size:0.9rem; cursor:pointer;"><input type="checkbox" name="newScheduleTeam_cb" value="${u.full_name}"> ${u.full_name}</label>`;
                    });
                }

                // لود انواع محتوا و مراحل
                const setRes = await fetch('/api/manage_settings.php');
                const setData = await setRes.json();
                if (setData.data) {
                    if (setData.data.content_type) {
                        const tSelect = document.getElementById('newScheduleType');
                        tSelect.innerHTML = '';
                        setData.data.content_type.forEach(t => {
                            tSelect.innerHTML += `<option value="${t.setting_key}">${t.setting_key}</option>`;
                        });
                    }
                    if (setData.data.stages) {
                        const stagesDiv = document.getElementById('newScheduleStages');
                        stagesDiv.innerHTML = '';
                        setData.data.stages.forEach(s => {
                            stagesDiv.innerHTML += `<label><input type="checkbox" value="${s.setting_key}"> ${s.setting_key}</label>`;
                        });
                    }
                }
            } catch (e) { console.error(e); }
            
            modal.style.display = 'flex';
        }

        function closeScheduleModal(forceClose = false, event = null) {
            if (forceClose || (event && event.target.id === 'scheduleModal')) {
                document.getElementById('scheduleModal').style.display = 'none';
            }
        }

        let currentOrgContents = [];
        let selectedContentId = null;

        async function loadOrgContents() {
            const orgId = document.getElementById('scheduleOrg').value;
            selectedContentId = null;
            if (!orgId) {
                document.getElementById('existingContentsSection').style.display = 'none';
                return;
            }
            try {
                const res = await fetch(`/api/get_org_contents.php?org_id=${orgId}`);
                const result = await res.json();
                if (result.status === 'success') {
                    // فیلتر محتواهای منتشر نشده (فرضا هرچه status غیر done یا بدون publish_date)
                    currentOrgContents = result.data.filter(c => c.status !== 'done');
                    renderOrgContents(currentOrgContents);
                    document.getElementById('existingContentsSection').style.display = 'flex';
                }
            } catch (e) { console.error(e); }
        }

        function renderOrgContents(list) {
            const container = document.getElementById('orgContentsList');
            container.innerHTML = '';
            if (list.length === 0) {
        container.innerHTML = '<div style="color: gray; font-size: 0.85rem; padding: 10px;">محتوای منتشر نشده‌ای یافت نشد.</div>';
    }
            list.forEach(c => {
                container.innerHTML += `
            <div style="padding: 10px; background: white; border: 1px solid #ddd; border-radius: 6px; cursor: pointer; transition: 0.2s;" 
                 onclick="selectContent(this, ${c.id})" class="org-content-item">
                <strong>${c.title}</strong>
                <div style="font-size: 0.75rem; color: #64748b; margin-top: 5px;">وضعیت: ${c.status} | نوع: ${c.content_type}</div>
            </div>
        `;
    });
    
    container.innerHTML += `
        <div style="padding: 12px; background: #f1f5f9; border: 1px dashed #94a3b8; border-radius: 6px; cursor: pointer; text-align: center; font-weight: bold; color: #475569; margin-top: 10px; transition: 0.2s;" 
             onclick="showNewContentSection()" onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='#f1f5f9'">
            + تعریف محتوای جدید
        </div>
    `;
}

        function showNewContentSection() {
    document.getElementById('newContentSection').style.display = 'flex';
    document.querySelectorAll('.org-content-item').forEach(el => {
        el.style.border = '1px solid #ddd';
        el.style.background = 'white';
    });
    selectedContentId = null;
}

function selectContent(element, id) {
    document.getElementById('newContentSection').style.display = 'none';
            document.querySelectorAll('.org-content-item').forEach(el => {
                el.style.border = '1px solid #ddd';
                el.style.background = 'white';
            });
            element.style.border = '1px solid #4f46e5';
            element.style.background = '#e0e7ff';
            selectedContentId = id;
            document.getElementById('newScheduleTitle').value = ''; // اگر از موجود انتخاب کرد، عنوان جدید را پاک کن
        }

        function filterOrgContents() {
            const term = document.getElementById('searchOrgContents').value.toLowerCase();
            const filtered = currentOrgContents.filter(c => c.title.toLowerCase().includes(term));
            renderOrgContents(filtered);
        }

                        async function submitSchedule() {
            const orgId = document.getElementById('scheduleOrg').value;
            if (!orgId) return alert('لطفاً سازمان را انتخاب کنید.');
            const newTitle = document.getElementById('newScheduleTitle').value.trim();
            const publishTime = document.getElementById('newScheduleTime').value;

            const isRecurring = document.getElementById('isRecurring').checked;
            const recurrenceInterval = parseInt(document.getElementById('recurrenceInterval').value) || 7;
            const recurrenceCount = parseInt(document.getElementById('recurrenceCount').value) || 12;
            const countInStats = document.getElementById('countInStats').checked;
            
            const recurrenceData = isRecurring ? {
                is_recurring: true,
                recurrence_interval_days: recurrenceInterval,
                recurrence_count: recurrenceCount,
                count_in_stats: countInStats
            } : {};

            if (selectedContentId && !newTitle) {
                // برنامه‌ریزی محتوای موجود
                try {
                    const res = await fetch('/api/schedule_content.php', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({ id: selectedContentId, publish_date: selectedDayStr,
                            publish_time: publishTime, ...recurrenceData })
                    });
                    const result = await res.json();
                    if (result.status === 'success') {
                        closeScheduleModal(true);
                        renderCalendar(); // آپدیت تقویم
                    } else alert('خطا: ' + result.message);
                } catch(e) { console.error(e); alert('خطا در ارتباط با سرور'); }
            } else if (newTitle) {
                // ایجاد محتوای جدید
                const type = document.getElementById('newScheduleType').value;
                const project_manager = document.getElementById('newScheduleManager').value;
                const assigned_colleagues = Array.from(document.querySelectorAll('input[name="newScheduleTeam_cb"]:checked')).map(cb => cb.value);
                const stageBoxes = document.querySelectorAll('#newScheduleStages input[type="checkbox"]:checked');
                const stages = Array.from(stageBoxes).map(cb => cb.value);

                const components_count = {};
                document.querySelectorAll('.comp-count-sched').forEach(input => {
                    const val = parseInt(input.value);
                    if (val > 0) components_count[input.dataset.name] = val;
                });

                try {
                    const res = await fetch('/api/add_content.php', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({
                            title: newTitle, 
                            type, 
                            org_id: orgId,
                            publish_date: selectedDayStr,
                            publish_time: publishTime,
                            project_manager,
                            assigned_colleagues,
                            stages,
                            components_count,
                            ...recurrenceData
                        })
                    });
                    const result = await res.json();
                    if (result.status === 'success') {
                        closeScheduleModal(true);
                        renderCalendar(); // آپدیت تقویم
                    } else alert('خطا: ' + result.message);
                } catch(e) { console.error(e); alert('خطا در ارتباط با سرور'); }
            } else {
                alert('لطفاً یک محتوا از لیست انتخاب کنید یا عنوان محتوای جدید را وارد نمایید.');
            }
        }

        async function initCalendar() {
            try {
                if (!window.allOrgs) {
                    const orgRes = await fetch('/api/get_orgs.php');
                    const colRes = await fetch('/api/get_colleagues.php');
                    const setRes = await fetch('/api/manage_settings.php');
                    window.allOrgs = (await orgRes.json()).data || [];
                    window.allColleagues = (await colRes.json()).users || [];
                    window.allSettings = (await setRes.json()).data || {};
                }
                const filter = document.getElementById('orgFilter');
                filter.innerHTML = '<option value="all">همه تیم‌ها</option>';
                window.allOrgs.forEach(org => {
                    filter.innerHTML += `<option value="${org.id}">${org.org_name}</option>`;
                });
                
                const tFilter = document.getElementById('typeFilter');
                tFilter.innerHTML = '<option value="all">همه محتواها</option>';
                if (window.allSettings && window.allSettings.content_type) {
                    window.allSettings.content_type.forEach(t => {
                        tFilter.innerHTML += `<option value="${t.setting_key}">${t.setting_key}</option>`;
                    });
                }
            } catch(e) { console.log(e); }
            renderCalendar();
        }
        document.addEventListener("DOMContentLoaded", () => { applyViewMode(); initCalendar(); });
