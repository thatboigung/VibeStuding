import { useState, useEffect } from 'react';

/**
 * Hook to track session-based activity for Study Mate.
 * Uses sessionStorage to persist upload and quiz counts across page refreshes.
 */
export const useStudyMateAuth = () => {
    const [uploadCount, setUploadCount] = useState<number>(0);
    const [quizCount, setQuizCount] = useState<number>(0);
    const [podcastCount, setPodcastCount] = useState<number>(0);

    useEffect(() => {
        const storedUploads = sessionStorage.getItem('study_mate_upload_count');
        if (storedUploads) setUploadCount(parseInt(storedUploads, 10));

        const storedQuizzes = sessionStorage.getItem('study_mate_quiz_count');
        if (storedQuizzes) setQuizCount(parseInt(storedQuizzes, 10));

        const storedPodcasts = sessionStorage.getItem('study_mate_podcast_count');
        if (storedPodcasts) setPodcastCount(parseInt(storedPodcasts, 10));
    }, []);

    const incrementUploadCount = () => {
        const newCount = uploadCount + 1;
        setUploadCount(newCount);
        sessionStorage.setItem('study_mate_upload_count', newCount.toString());
    };

    const incrementQuizCount = () => {
        const newCount = quizCount + 1;
        setQuizCount(newCount);
        sessionStorage.setItem('study_mate_quiz_count', newCount.toString());
    };

    const incrementPodcastCount = () => {
        const newCount = podcastCount + 1;
        setPodcastCount(newCount);
        sessionStorage.setItem('study_mate_podcast_count', newCount.toString());
    };

    const resetCounts = () => {
        setUploadCount(0);
        setQuizCount(0);
        setPodcastCount(0);
        sessionStorage.removeItem('study_mate_upload_count');
        sessionStorage.removeItem('study_mate_quiz_count');
        sessionStorage.removeItem('study_mate_podcast_count');
    };

    return {
        uploadCount,
        quizCount,
        podcastCount,
        incrementUploadCount,
        incrementQuizCount,
        incrementPodcastCount,
        resetCounts
    };
};
