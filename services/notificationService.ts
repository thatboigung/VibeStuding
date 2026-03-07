
/**
 * Service to handle browser notifications for Study Mate
 */

const REMINDER_SETTING_KEY = 'study_mate_reminders_enabled';
const LAST_REMINDER_DATE_KEY = 'study_mate_last_reminder_date';

export const notificationService = {
    /**
     * Check if notifications are supported and if we have permission
     */
    getPermissionStatus: (): NotificationPermission => {
        if (!('Notification' in window)) {
            return 'denied';
        }
        return Notification.permission;
    },

    /**
     * Request permission from the user
     */
    requestPermission: async (): Promise<boolean> => {
        if (!('Notification' in window)) return false;

        const permission = await Notification.requestPermission();
        return permission === 'granted';
    },

    /**
     * Set user preference in localStorage
     */
    setRemindersEnabled: (enabled: boolean) => {
        localStorage.setItem(REMINDER_SETTING_KEY, JSON.stringify(enabled));
    },

    /**
     * Check if reminders are enabled in user settings
     */
    areRemindersEnabled: (): boolean => {
        const saved = localStorage.getItem(REMINDER_SETTING_KEY);
        return saved ? JSON.parse(saved) : false;
    },

    /**
     * Check if we should send a reminder today and send it if so
     */
    checkAndSendDailyReminder: () => {
        if (!notificationService.areRemindersEnabled()) return;
        if (notificationService.getPermissionStatus() !== 'granted') return;

        const today = new Date().toDateString();
        const lastReminder = localStorage.getItem(LAST_REMINDER_DATE_KEY);

        if (lastReminder !== today) {
            // It's a new day, send the reminder
            notificationService.sendStudyReminder();
            localStorage.setItem(LAST_REMINDER_DATE_KEY, today);
        }
    },

    /**
     * Actually trigger the browser notification
     */
    sendStudyReminder: () => {
        const title = 'Time for Study Mate! 📚';
        const options = {
            body: "Keep the momentum going! Ready for a quick study session?",
            icon: '/vite.svg', // Fallback to vite icon or app icon if available
            badge: '/vite.svg',
            tag: 'study-mate-daily-reminder'
        };

        try {
            new Notification(title, options);
        } catch (err) {
            console.error('Failed to send notification:', err);
        }
    }
};
