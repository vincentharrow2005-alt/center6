document.addEventListener("DOMContentLoaded", function() {
    function fetchNotifications() {
        fetch('api/get_notifications.php')
            .then(response => {
                if (!response.ok) throw new Error("Network response was not ok");
                return response.json();
            })
            .then(data => {
                if(data.status === 'success') {
                    const badge = document.getElementById('notification-badge');
                    if(badge) {
                        if(data.unread_count > 0) {
                            badge.textContent = data.unread_count;
                            badge.style.display = 'inline-block';
                        } else {
                            badge.style.display = 'none';
                        }
                    }
                }
            })
            .catch(error => { /* Ignore polling errors during dev server restarts */ });
    }

    fetchNotifications();
    setInterval(fetchNotifications, 60000);
});