const fs = require('fs');
let file = fs.readFileSync('views/calendar.ejs', 'utf-8');

file = file.replace(
    '<select id="newScheduleType" style="padding: 14px; border: 1px solid #ddd; border-radius: 8px;">\n                </select>',
    '<select id="newScheduleType" style="padding: 14px; border: 1px solid #ddd; border-radius: 8px;">\n                </select>\n                <label style="font-weight: bold;">تعداد ایجاد (تکرار در همین روز)</label>\n                <input type="number" id="newScheduleCount" value="1" min="1" style="padding: 14px; border: 1px solid #ddd; border-radius: 8px;">'
);

file = file.replace(
    'document.getElementById(\'newScheduleType\').value = content_type;',
    'document.getElementById(\'newScheduleType\').value = content_type;\n                    document.getElementById(\'newScheduleCount\').value = count || 1;'
);

const originalNewContentCreation = `
                const type = document.getElementById('newScheduleType').value;
                const manager = document.getElementById('newScheduleManager').value;
                
                // Collect selected team members
                const teamChecks = document.querySelectorAll('#newScheduleTeamContainer input[type="checkbox"]:checked');
                const team = Array.from(teamChecks).map(cb => cb.value);

                try {
                    const res = await fetch('/api/create_content.php', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({
                            title: newTitle,
                            org_id: orgId,
                            content_type: type,
                            publish_date: selectedDayStr,
                            publish_time: publishTime,
                            project_manager: manager,
                            team: team,
                            ...recurrenceData
                        })
                    });
                    const result = await res.json();
                    if (result.status === 'success') {
                        closeScheduleModal(true);
                        renderCalendar();
                    } else {
                        alert(result.message);
                    }
                } catch (e) { console.error(e); }
`;

const newNewContentCreation = `
                const type = document.getElementById('newScheduleType').value;
                const manager = document.getElementById('newScheduleManager').value;
                const createCount = parseInt(document.getElementById('newScheduleCount').value) || 1;
                
                // Collect selected team members
                const teamChecks = document.querySelectorAll('#newScheduleTeamContainer input[type="checkbox"]:checked');
                const team = Array.from(teamChecks).map(cb => cb.value);

                try {
                    for(let i=0; i<createCount; i++) {
                        let finalTitle = newTitle;
                        if(createCount > 1) finalTitle = newTitle + " (" + (i+1) + ")";
                        const res = await fetch('/api/create_content.php', {
                            method: 'POST',
                            headers: {'Content-Type': 'application/json'},
                            body: JSON.stringify({
                                title: finalTitle,
                                org_id: orgId,
                                content_type: type,
                                publish_date: selectedDayStr,
                                publish_time: publishTime,
                                project_manager: manager,
                                team: team,
                                ...recurrenceData
                            })
                        });
                        const result = await res.json();
                        if (result.status !== 'success') {
                            alert(result.message);
                            break;
                        }
                    }
                    closeScheduleModal(true);
                    renderCalendar();
                } catch (e) { console.error(e); }
`;

file = file.replace(originalNewContentCreation, newNewContentCreation);
fs.writeFileSync('views/calendar.ejs', file);
