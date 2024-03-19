interface IInterviewReschedule {
    panelistName: string;
    interviewLink: string;
    date: string,
    startTime: string;
    endTime: string;
}
export function getRescheduleInterviewTemplate({ panelistName, interviewLink, date, startTime, endTime }: IInterviewReschedule) {
    return `<p>Hello ${panelistName},</p><p> Your interview has been rescheduled. Here are the details:</p><p>Interview Link: ${interviewLink}</p><p>Date: ${date}</p><p>Time: ${startTime} - ${endTime}</p>`;
}
export function getScheduleInterviewTemplate({ panelistName, interviewLink, date, startTime, endTime }: IInterviewReschedule) {
    return `<p>Hello ${panelistName},</p><p> You have a new interview scheduled. Here are the details:</p><p>Interview Link: ${interviewLink}</p><p>Date: ${date}</p><p>Time: ${startTime} - ${endTime}</p>`;
}