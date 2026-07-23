document.addEventListener("DOMContentLoaded", () => {
    loadDepot().then(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const openId = urlParams.get('open');
        if (openId) {
            setTimeout(() => openContentDetails(openId), 500);
        }
    });
});

async function loadDepot() {
    const board = document.getElementById('kanbanBoard');
    board.innerHTML = '<div style="padding:120px; text-align:center; color:#64748b;">در حال لود...</div>';
    
    try {
        if (!window.allOrgs) {
            const [orgRes, colRes, setRes, collectionsRes] = await Promise.all([
                fetch('/api/get_orgs.php'),
                fetch('/api/get_colleagues.php'),
                fetch('/api/manage_settings.php'),
                fetch('/api/get_collections.php')
            ]);
            window.allOrgs = (await orgRes.json()).data || [];
            window.allColleagues = (await colRes.json()).users || [];
            window.allSettings = (await setRes.json()).data || {};
            window.allCollections = (await collectionsRes.json()).data || [];
        } else {
            const collectionsRes = await fetch('/api/get_collections.php');
            window.allCollections = (await collectionsRes.json()).data || [];
        }
        const res = await fetch('/api/get_depot_contents.php');
        const result = await res.json();
        const items = result.data || [];
        window.allDepotItems = items;
        
        // Populate org filter
        const orgSelect = document.getElementById('orgFilter');
        const orgs = new Set();
        items.forEach(i => { if(i.org_name) orgs.add(i.org_name); });
        
        let orgHtml = '<option value="">همه کارفرماها</option>';
        Array.from(orgs).sort().forEach(o => {
            orgHtml += `<option value="${o}">${o}</option>`;
        });
        orgSelect.innerHTML = orgHtml;

        renderKanban(items);
    } catch(e) {
        board.innerHTML = '<div style="color:red; text-align:center;">خطا در لود</div>';
    }
}

function renderKanban(items) {
    const board = document.getElementById('kanbanBoard');
    board.innerHTML = '';

    // Group items by status
    const statuses = {
        'raw': { title: 'ورودی خام 📥', items: [] },
        'todo': { title: 'در صف انتظار 📋', items: [] },
        'doing': { title: 'در حال تولید ⚙️', items: [] },
        'done': { title: 'تکمیل شده ✅', items: [] }
    };

    items.forEach(item => {
        let status = item.status || 'raw';
        // Normalize status
        if (status === 'raw_event') status = 'raw';
        if (status === 'in_production') status = 'doing';
        if (status === 'approved_by_client') status = 'done';
        if (status === 'needs_revision') status = 'todo';
        if (status === 'published' || status === 'archived') {
            return; // Skip rendering in the depot board columns
        }
        if (statuses[status]) {
            statuses[status].items.push(item);
        } else {
            statuses['raw'].items.push(item);
        }
    });

    let html = '';
    Object.keys(statuses).forEach(statusKey => {
        const col = statuses[statusKey];
        let cardsHtml = '';
        if (col.items.length === 0) {
            cardsHtml = '<div style="text-align:center; color:#94a3b8; padding:20px; font-size:0.9rem;">خالی</div>';
        } else {
            col.items.forEach(item => {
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
                
                let mgrHtml = '';
                if (item.project_manager) {
                    const mgrObj = (window.allColleagues || []).find(c => c.full_name === item.project_manager);
                    const av = mgrObj && mgrObj.avatar_url ? mgrObj.avatar_url : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';
                    mgrHtml = `<div style="margin-top: 8px; font-size: 0.75rem; color: #64748b; display:flex; align-items:center; gap:4px;">👤 مدیر: <img src="${av}" style="width:16px;height:16px;border-radius:50%;object-fit:cover;"> ${item.project_manager}</div>`;
                }
                
                
    let mgrDisplay = '<span style="color:#94a3b8">تعیین نشده</span>';
    if (item.project_manager) {
        const mgr = (window.allColleagues || []).find(c => c.full_name === item.project_manager);
        const mAvatar = mgr && mgr.avatar_url ? mgr.avatar_url : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';
        mgrDisplay = `<span style="display:inline-flex; align-items:center; gap:4px;"><img src="${mAvatar}" style="width:20px; height:20px; border-radius:50%; object-fit:cover;"> ${item.project_manager}</span>`;
    }
    
    let teamHtml = '';
                if (item.assigned_colleagues && item.assigned_colleagues.length > 0) {
                    teamHtml = `<div style="margin-top: 4px; font-size: 0.75rem; color: #64748b;">👥 تیم: ${item.assigned_colleagues.join('، ')}</div>`;
                }

                const isEvent = item.title && item.title.includes('پست مناسبتی');
                const cardColor = item.org_color || '#4f46e5';
                const bgStyle = isEvent 
                    ? `background: linear-gradient(135deg, #fdf4ff 0%, #fae8ff 100%); border-right: 4px solid #d946ef; box-shadow: 0 4px 6px -1px rgba(217, 70, 239, 0.2); border-left: 1px solid #f0abfc; border-top: 1px solid #f0abfc; border-bottom: 1px solid #f0abfc;` 
                    : `border-right: 4px solid ${cardColor}; background: white;`;
                const orgBadgeStyle = `background: ${cardColor}15; color: ${cardColor}; padding:3px 8px; border-radius:6px; font-size:0.75rem; font-weight:bold; display:inline-block; margin-bottom:8px;`;

                cardsHtml += `
                    <div class="task-card" draggable="true" ondragstart="drag(event)" data-id="${item.id}" onmousedown="openContentDetails(${item.id})" style="cursor: pointer; position:relative; ${bgStyle} transition: transform 0.2s, box-shadow 0.2s; border-radius: 12px; margin-bottom: 12px; padding: 16px;">
                        ${isEvent ? '<span style="position:absolute; top:-10px; right:-10px; background:linear-gradient(135deg, #d946ef, #a855f7); color:white; font-size:0.7rem; padding:4px 10px; border-radius:12px; box-shadow:0 2px 4px rgba(0,0,0,0.15); font-weight:bold;">🎉 مناسبت تقویمی</span>' : ''}
                        <div style="${orgBadgeStyle}; display:flex; align-items:center; gap:6px;">
                            ${item.org_logo ? `<img src="${item.org_logo}" style="width:20px; height:20px; border-radius:50%; object-fit:cover;">` : '🏢'} 
                            <span>${item.org_name || 'بدون سازمان'}</span>
                        </div>
                        <div style="font-size:1rem; font-weight:bold; color:#1e293b; line-height:1.4;">${item.title}</div>
                        ${stagesHtml}
                        ${mgrHtml}
                        ${teamHtml}
                        ${(()=>{
                            let warningHtml = '';
                            if (item.content_type && item.content_type.includes('ویدئو') || item.content_type.includes('ویدیو')) {
                                let missing = [];
                                if (!item.caption) missing.push('کپشن');
                                if (!item.video_link) missing.push('فایل ویدئو');
                                if (!item.cover_link) missing.push('کاور');
                                
                                if (missing.length > 0) {
                                    warningHtml = `<div style="margin-top:8px; background:#fef2f2; border:1px solid #fecaca; color:#ef4444; padding:6px 8px; border-radius:6px; font-size:0.75rem; font-weight:bold; display:flex; align-items:center; gap:4px;">
                                        ⚠️ نقص فایل: ${missing.join('، ')}
                                    </div>`;
                                }
                            }
                            return warningHtml;
                        })()}
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px; border-top: 1px solid #f1f5f9; padding-top: 10px;">
                            <small style="background:#e0e7ff; color:#4f46e5; padding:4px 8px; border-radius:6px; font-size:0.75rem; font-weight:bold;">${item.content_type || 'نامشخص'}</small>
                            <span style="font-size:0.75rem; color:#94a3b8; font-weight:bold;">کد #${window.toPersianDigits(item.id)}</span>
                        </div>
                    </div>
                `;
            });
        }

        html += `
            <div class="kanban-column" style="display:flex; flex-direction:column; max-height:100%; overflow:hidden;">
                <div class="column-header" style="display:flex; justify-content:space-between; align-items:center;">
                    <span>${col.title}</span>
                    <span style="background:#e2e8f0; color:#475569; border-radius:50%; width:24px; height:24px; display:inline-flex; align-items:center; justify-content:center; font-size:0.8rem; font-weight:bold;">${col.items.length}</span>
                </div>
                <div class="column-body" style="flex:1; overflow-y:auto; padding:8px;" ondrop="drop(event, '${statusKey}')" ondragover="allowDrop(event)">
                    ${cardsHtml}
                </div>
            </div>
        `;
    });

    board.innerHTML = html;
}

function drag(ev) { ev.dataTransfer.setData("text", ev.target.dataset.id); }
document.drag = drag;
function allowDrop(ev) { ev.preventDefault(); }
document.allowDrop = allowDrop;

async function drop(ev, newStatus) {
    ev.preventDefault();
    const id = ev.dataTransfer.getData("text");
    if (!id) return;
    
    // Map EJS UI status back to PHP API style status if needed, or update on server
    try {
        const res = await fetch('/api/add_content.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ action: 'update_status', id: parseInt(id), status: newStatus })
        });
        const result = await res.json();
        if (result.status === 'success') {
            loadDepot();
        } else {
            alert('خطا در انتقال کارت');
        }
    } catch(e) {
        alert('خطا در انتقال کارت');
    }
}
document.drop = drop;

let formLoaded = false;
async function openAddContentModal() {
    if (!formLoaded) {
        try {
            // Load organizations
            const orgRes = await fetch('/api/get_orgs.php');
            const orgData = await orgRes.json();
            const orgSelect = document.getElementById('newOrg');
            orgSelect.innerHTML = '<option value="">-- انتخاب سازمان --</option>';
            if (orgData.data) {
                orgData.data.forEach(o => {
                    orgSelect.innerHTML += `<option value="${o.id}">${o.org_name}</option>`;
                });
            }

            // Load colleagues
            const colRes = await fetch('/api/get_colleagues.php');
            const colData = await colRes.json();
            const mgrSelect = document.getElementById('newManager');
            const teamSelect = document.getElementById('newTeamCheckboxes');
            mgrSelect.innerHTML = '<option value="">-- انتخاب مدیر پروژه --</option>';
            teamSelect.innerHTML = '';
            if (colData.users) {
                colData.users.forEach(u => {
                    mgrSelect.innerHTML += `<option value="${u.full_name}">${u.full_name}</option>`;
                    teamSelect.innerHTML += `<label style="display:flex; align-items:center; gap:6px; font-size:0.9rem; cursor:pointer;"><input type="checkbox" name="newTeam_cb" value="${u.full_name}"> ${u.full_name}</label>`;
                });
            }

            // Load dynamic settings (content_type and stages)
            const setRes = await fetch('/api/manage_settings.php');
            const setData = await setRes.json();
            if (setData.data) {
                // Populate content_type
                const typeSelect = document.getElementById('newType');
                if (setData.data.content_type) {
                    typeSelect.innerHTML = '';
                    setData.data.content_type.forEach(t => {
                        typeSelect.innerHTML += `<option value="${t.setting_key}">${t.setting_key}</option>`;
                    });
                }
                
                // Populate stages
                const stagesDiv = document.getElementById('newStages');
                if (setData.data.stages) {
                    stagesDiv.innerHTML = '';
                    setData.data.stages.forEach(s => {
                        stagesDiv.innerHTML += `<label><input type="checkbox" value="${s.setting_key}"> ${s.setting_key}</label>`;
                    });
                }
            }

            formLoaded = true;
        } catch (e) {
            console.error('Failed to load form data', e);
        }
    }
    document.getElementById('addModal').style.display = 'flex';
}
document.openAddContentModal = openAddContentModal;

function closeModal() {
    document.getElementById('addModal').style.display = 'none';
}
document.closeModal = closeModal;
function updateTeamCheckboxes() {
    const mgr = document.getElementById('newManager').value;
    const checkboxes = document.querySelectorAll('input[name="newTeam_cb"]');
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


async function saveNewContent() {
    const title = document.getElementById('newTitle').value.trim();
    const type = document.getElementById('newType').value;
    const org_id = document.getElementById('newOrg').value;
    const project_manager = document.getElementById('newManager').value;
    
    const assigned_colleagues = Array.from(document.querySelectorAll('input[name="newTeam_cb"]:checked')).map(cb => cb.value);
    
    const stageBoxes = document.querySelectorAll('#newStages input[type="checkbox"]:checked');
    const stages = Array.from(stageBoxes).map(cb => cb.value);

    if (!title) return alert("عنوان را وارد کنید");
    if (!org_id) return alert("سازمان را انتخاب کنید");
    
    try {
        const res = await fetch('/api/add_content.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                title, 
                type, 
                org_id: org_id, 
                project_manager, 
                assigned_colleagues, 
                stages,
                components_count: (() => {
                    const counts = {};
                    document.querySelectorAll('.comp-count').forEach(input => {
                        const val = parseInt(input.value);
                        if (val > 0) counts[input.dataset.name] = val;
                    });
                    return counts;
                })()
            })
        });
        const result = await res.json();
        if(result.status === 'success') {
            closeModal();
            loadDepot();
        } else alert('خطا در ثبت');
    } catch(e) { alert('خطا در ثبت'); }
}
document.saveNewContent = saveNewContent;

function filterCards() {
    const term = document.getElementById('searchInput').value.toLowerCase();
    const orgFilter = document.getElementById('orgFilter').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    
    document.querySelectorAll('.task-card').forEach(card => {
        const text = card.textContent.toLowerCase();
        const matchesTerm = text.includes(term);
        const matchesOrg = orgFilter === "" || text.includes(orgFilter);
        const matches = matchesTerm && matchesOrg;
        card.style.display = matches ? 'block' : 'none';
    });
    
    document.querySelectorAll('.kanban-column').forEach(col => {
        if (statusFilter === '') {
            col.style.display = 'flex';
        } else {
            // Extract statusKey from ondrop attribute
            const onDrop = col.querySelector('.column-body').getAttribute('ondrop');
            const statusMatch = onDrop && onDrop.includes(statusFilter);
            col.style.display = statusMatch ? 'flex' : 'none';
        }
    });
}
document.filterCards = filterCards;

function openContentDetails(id, editMode = false) {
    const item = window.allDepotItems.find(i => i.id == id);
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
            <div style="display:flex; gap:8px;">
                <button onclick="archiveContent(${item.id})" style="background:#fff7ed; border:1px solid #fed7aa; color:#c2410c; padding:6px 12px; border-radius:6px; font-size:0.9rem; cursor:pointer;">🗄️ آرشیو</button>
                <button onclick="openContentDetails(${item.id}, true)" style="background:#e2e8f0; border:none; padding:6px 12px; border-radius:6px; font-size:0.9rem; cursor:pointer; color:#334155;">✏️ ویرایش کلی</button>
            </div>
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
        const colTitle = item.collection_id ? ((window.allCollections || []).find(c => c.id === item.collection_id)?.title || 'نامشخص') : '<span style="color:#94a3b8">مشخص نشده</span>';
        fieldsHtml = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                <div><strong style="color:#64748b; font-size:0.85rem;">سازمان / کارفرما:</strong> <div style="margin-top:4px; display:flex; align-items:center; gap:6px;">${item.org_logo ? `<img src="${item.org_logo}" style="width:24px; height:24px; border-radius:50%; object-fit:cover;">` : '🏢'} ${item.org_name || '<span style="color:#94a3b8">مشخص نشده</span>'}</div></div>
                <div><strong style="color:#64748b; font-size:0.85rem;">نوع محتوا:</strong> <div style="margin-top:4px;"><span style="background:#e0e7ff; color:#4f46e5; padding:4px 10px; border-radius:6px; font-weight:bold;">${item.content_type || 'نامشخص'}</span></div></div>
                
                <div><strong style="color:#64748b; font-size:0.85rem;">📁 مجموعه (آلبوم):</strong> <div style="margin-top:4px;">${colTitle}</div></div>
                <div><strong style="color:#64748b; font-size:0.85rem;">👤 مدیر پروژه:</strong> <div style="margin-top:4px;">${mgrDisplay}</div></div>
                
                <div><strong style="color:#64748b; font-size:0.85rem;">👥 همکاران تیم:</strong> <div style="margin-top:4px;">${teamHtml}</div></div>
                <div><strong style="color:#64748b; font-size:0.85rem;">📅 تاریخ انتشار:</strong> <div style="margin-top:4px;">${formatPublishDate(item.publish_date, item.publish_time)}</div></div>
                
                <div style="grid-column: 1 / -1;"><strong style="color:#64748b; font-size:0.85rem;">📱 پلتفرم‌های انتشار:</strong> <div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap;">${platformsHtml}</div></div>
            </div>
        `;
    } else {
        const orgOptions = (window.allOrgs || []).map(o => `<option value="${o.id}" ${item.org_id == o.id ? 'selected' : ''}>${o.org_name}</option>`).join('');
        
const currentCollection = (window.allCollections || []).find(c => c.id == item.collection_id);
const currentCollectionTitle = currentCollection ? currentCollection.title : '';
const colOptions = (window.allCollections || []).map(c => `<option value="${c.title}"></option>`).join('');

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
                    <strong style="color:#64748b; font-size:0.85rem;">📁 مجموعه:</strong>
                    <input list="col_list" id="edit_collection_title" value="${currentCollectionTitle}" placeholder="تایپ یا انتخاب مجموعه..." style="width:100%; padding:8px; border:1px solid #ddd; border-radius:6px; margin-top:4px;">
                    <datalist id="col_list">${colOptions}</datalist>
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
    const typedColTitle = document.getElementById('edit_collection_title').value.trim();
    let collection_id = null;
    if (typedColTitle) {
        const found = (window.allCollections || []).find(c => c.title === typedColTitle);
        if (found) collection_id = found.id;
        else collection_id = typedColTitle; // We will pass string to let server know it's a new one
    }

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
            id, title, org_id, collection_id: collection_id, content_type, project_manager, 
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
            await loadDepot();
            openContentDetails(id, false);
        } else {
            alert('خطا در ثبت اطلاعات');
        }
    } catch (e) {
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
            await loadDepot();
            openContentDetails(id);
        } else {
            alert('خطا در ثبت اطلاعات');
        }
    } catch(e) {
        console.error(e);
        alert('خطا در ارتباط با سرور');
    }
}
window.saveField = saveField;

async function archiveContent(id) {
    if(!confirm('آیا از آرشیو کردن این محتوا اطمینان دارید؟ محتوا از دپو خارج شده و به بخش آرشیو می‌رود.')) return;
    try {
        const res = await fetch('/api/add_content.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ action: 'update_status', id: parseInt(id), status: 'archived' })
        });
        const result = await res.json();
        if (result.status === 'success') {
            closeDetailsModal();
            loadDepot(); // reload the board
        } else {
            alert(result.message);
        }
    } catch(e) {
        alert('خطا در ارتباط با سرور');
    }
}
window.archiveContent = archiveContent;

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
            const item = window.allDepotItems.find(i => i.id == id);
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
