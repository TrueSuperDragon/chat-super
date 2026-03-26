export const formatTime = (time: string | undefined) => {
    if (!time) {
        return '';
    }
    const date = new Date(time);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const yesterday = now.getDay() - date.getDay() === 1;
    if (isToday) {
        return date.toLocaleTimeString('zh-CN', {hour: '2-digit', minute: '2-digit'});
    } else if (yesterday) {
        return '昨天' + date.toLocaleTimeString('zh-CN', {hour: '2-digit', minute: '2-digit'});
    }
    return date.toLocaleDateString('zh-CN', {month: '2-digit', day: '2-digit'});
}


