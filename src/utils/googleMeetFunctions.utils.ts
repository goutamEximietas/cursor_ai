import { v4 as uuid } from 'uuid';
import { calendar as googleCalender } from '@googleapis/calendar';
import {
  convertToLocalTimeStamp,
  getFormattedDateForMail,
} from './functions.utils';

export async function createGoogleMeetEvent(
  auth: any,
  startTime: any,
  endTime: any,
  attendees: Array<Record<string, string>>,
  date: string,
  roundNumber: number,
  designation: string,
  candidateName: string,
  title: string,
  requisitionID: any,
  applicationId: any,
  hrRecruiter: any,
) {
  const calendar = googleCalender({ version: 'v3', auth });
  const startTimeArray = startTime.split(':');
  const endTimeArray = endTime.split(':');
  const startHour = startTimeArray[0];
  const startMinute = startTimeArray[1];
  const endHour = endTimeArray[0];
  const endMinute = endTimeArray[1];

  const interviewStartTimeA: any = new Date(
    new Date(new Date(date).setHours(startHour)).setMinutes(startMinute),
  ).toISOString();
  const interviewEndTimeA: any = new Date(
    new Date(new Date(date).setHours(endHour)).setMinutes(endMinute),
  ).toISOString();
  const interviewStartTime = convertToLocalTimeStamp(
    interviewStartTimeA,
  ) as any;
  const interviewEndTime = convertToLocalTimeStamp(interviewEndTimeA) as any;
  const interviewDate = getFormattedDateForMail(date);
  // console.log({ interviewEndTime, interviewStartTime })
  const event = {
    // summary: `${designation}-${title}-Round${roundNumber}`,
    summary: `Eximietas Design Interview_${candidateName}_${designation}`,
    location: 'Online',
    description: `Hello ${candidateName} \nYou have been invited for Interview with Eximietas Design.\nThe Interview details are as follows:\nMode of interview: Video Conference \nDate and time: ${interviewDate} ${startTime} \nName of the Interviewee: ${candidateName}\n\nDetails For Panelist:\nRequisition ID : ${requisitionID},\nApplication ID : ${applicationId} \n\nRegards, \n${hrRecruiter?.name ?? 'HR Recruiter'} `,
    start: {
      dateTime: interviewStartTime,
      timeZone: 'Asia/Kolkata',
    },
    end: {
      dateTime: interviewEndTime,
      timeZone: 'Asia/Kolkata',
    },
    attendees: attendees,
    conferenceData: {
      createRequest: {
        requestId: uuid(),
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    },
    guestsCanSeeOtherGuests: false,
    guestsCanInviteOthers: false,
    // attachments: [
    //     {
    //         fileUrl: resumeFileKey.key,
    //         title: `${resumeFileKey.name}.pdf`,
    //         mimeType: resumeFileKey.type,
    //     },
    // ],
  };
  try {
    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
      conferenceDataVersion: 1,
      sendNotifications: true, //TODO:This is deprecated use sendUpdates="all"
      supportsAttachments: true,
    });

    return {
      hangoutLink: response.data.hangoutLink,
      id: response.data.id,
    };
  } catch (error) {
    throw error;
  }
}

export async function rescheduleGoogleMeetEvent(
  auth: any,
  eventId: any,
  newStartTime: any,
  newEndTime: any,
  newDate: string,
  newAttendees: Array<Record<string, string>>,
  modeOfInterview: string,
  requisitionId: any,
  applicationId: any,
  hrRecruiter: any,
  candidateName: string,
) {
  const calendar = googleCalender({ version: 'v3', auth });

  const event = await calendar.events.get({
    calendarId: 'primary',
    eventId: eventId,
  });

  const newStartTimeArray = newStartTime.split(':');
  const newEndTimeArray = newEndTime.split(':');
  const newStartHour = newStartTimeArray[0];
  const newStartMinute = newStartTimeArray[1];
  const newEndHour = newEndTimeArray[0];
  const newEndMinute = newEndTimeArray[1];

  const interviewNewStartTimeA: any = new Date(
    new Date(new Date(newDate).setHours(newStartHour)).setMinutes(
      newStartMinute,
    ),
  ).toISOString();
  const interviewNewEndTimeA: any = new Date(
    new Date(new Date(newDate).setHours(newEndHour)).setMinutes(newEndMinute),
  ).toISOString();
  const interviewNewStartTime = convertToLocalTimeStamp(
    interviewNewStartTimeA,
  ) as any;
  const interviewNewEndTime = convertToLocalTimeStamp(
    interviewNewEndTimeA,
  ) as any;
  const interviewdate = getFormattedDateForMail(newDate);
  if (event.data.start) {
    event.data.start.dateTime = interviewNewStartTime;
  }
  if (event.data.end) {
    event.data.end.dateTime = interviewNewEndTime;
  }
  event.data.attendees = newAttendees;
  event.data.description = `Hello ${candidateName} \nYou have been invited for Interview with Eximietas Design.\nThe Interview details are as follows:\nMode of interview: ${modeOfInterview} \nDate and time: ${interviewdate} ${newStartTime} \nName of the Interviewee: ${candidateName}\n\nDetails For Panelist:\nRequisition ID : ${requisitionId},\nApplication ID : ${applicationId} \n\nRegards, \n${hrRecruiter?.name ?? 'HR Recruiter'} `;
  event.data.guestsCanSeeOtherGuests = false;
  event.data.guestsCanInviteOthers = false;

  try {
    const response = await calendar.events.update({
      calendarId: 'primary',
      eventId: eventId,
      requestBody: event.data,
      conferenceDataVersion: 1,
      sendNotifications: true, //TODO:This is deprecated use sendUpdates="all"
    });
    return {
      hangsOutLink: response.data.hangoutLink,
      id: response.data.id,
    };
  } catch (error) {
    throw error;
  }
}

export async function cancelGoogleMeetEvent(auth: any, eventId: any) {
  const calendar = googleCalender({ version: 'v3', auth });

  try {
    const response = await calendar.events.delete({
      calendarId: 'primary',
      eventId: eventId,
      sendUpdates: 'all',
    });
    return true;
  } catch (error) {
    return false;
  }
}

export async function googleCalenderEventForWalkInInterview(
  auth: any,
  startTime: any,
  endTime: any,
  attendees: Array<Record<string, string>>,
  date: string,
  roundNumber: number,
  designation: string,
  title: string,
  requisitionID: any,
  applicationID: any,
  hrRecruiter: any,
  candidateName: string,
) {
  const calendar = googleCalender({ version: 'v3', auth });
  const startTimeArray = startTime.split(':');
  const endTimeArray = endTime.split(':');
  const startHour = startTimeArray[0];
  const startMinute = startTimeArray[1];
  const endHour = endTimeArray[0];
  const endMinute = endTimeArray[1];

  const interviewStartTimeA: any = new Date(
    new Date(new Date(date).setHours(startHour)).setMinutes(startMinute),
  ).toISOString();
  const interviewEndTimeA: any = new Date(
    new Date(new Date(date).setHours(endHour)).setMinutes(endMinute),
  ).toISOString();
  const interviewStartTime = convertToLocalTimeStamp(
    interviewStartTimeA,
  ) as any;
  const interviewEndTime = convertToLocalTimeStamp(interviewEndTimeA) as any;
  const interviewDate = getFormattedDateForMail(date);

  const event = {
    // summary: `${designation}-${title}-Round${roundNumber}`,
    summary: `Eximietas Design Interview_${candidateName}_${designation}`,
    // location: 'Walk-In-Interview',
    description: `Hello ${candidateName} \nYou have been invited for Interview with Eximietas Design.\nThe Interview details are as follows:\nMode of interview: WalkIn \nDate and time: ${interviewDate} ${startTime} \nName of the Interviewee: ${candidateName}\n\nDetails For Panelist:\nRequisition ID : ${requisitionID},\nApplication ID : ${applicationID} \n\nRegards, \n${hrRecruiter?.name ?? 'HR Recruiter'} `,
    start: {
      dateTime: interviewStartTime,
      timeZone: 'Asia/Kolkata',
    },
    end: {
      dateTime: interviewEndTime,
      timeZone: 'Asia/Kolkata',
    },
    attendees: attendees,
    // attachments: [
    //     {
    //         fileUrl: resumeFileKey.key,
    //         title: `${resumeFileKey.name}.pdf`,
    //         mimeType: resumeFileKey.type,
    //     },
    // ],
    guestsCanSeeOtherGuests: false,
    guestsCanInviteOthers: false,
  };
  try {
    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
      sendNotifications: true, //TODO:This is deprecated use sendUpdates="all"
      supportsAttachments: true,
    });
    return { id: response.data.id };
  } catch (error) {
    throw error;
  }
}

export async function rescheduleGoogleMeetEventForMovedApplication(
  auth: any,
  eventId: any,
  newStartTime: any,
  newEndTime: any,
  newDate: string,
  newAttendees: Array<Record<string, string>>,
  modeOfInterview: string,
  requisitionId: any,
  applicationId: any,
  hrRecruiter: any,
  candidateName: string,
) {
  const calendar = googleCalender({ version: 'v3', auth });

  const event = await calendar.events.get({
    calendarId: 'primary',
    eventId: eventId,
  });

  const newStartTimeArray = newStartTime.split(':');
  const newEndTimeArray = newEndTime.split(':');
  const newStartHour = newStartTimeArray[0];
  const newStartMinute = newStartTimeArray[1];
  const newEndHour = newEndTimeArray[0];
  const newEndMinute = newEndTimeArray[1];

  const interviewNewStartTimeA: any = new Date(
    new Date(new Date(newDate).setHours(newStartHour)).setMinutes(
      newStartMinute,
    ),
  ).toISOString();
  const interviewNewEndTimeA: any = new Date(
    new Date(new Date(newDate).setHours(newEndHour)).setMinutes(newEndMinute),
  ).toISOString();
  const interviewNewStartTime = convertToLocalTimeStamp(
    interviewNewStartTimeA,
  ) as any;
  const interviewNewEndTime = convertToLocalTimeStamp(
    interviewNewEndTimeA,
  ) as any;
  const interviewdate = getFormattedDateForMail(newDate);
  if (event.data.start) {
    event.data.start.dateTime = interviewNewStartTime;
  }
  if (event.data.end) {
    event.data.end.dateTime = interviewNewEndTime;
  }
  event.data.attendees = newAttendees;
  event.data.description = `Hello ${candidateName} \nYou have been invited for Interview with Eximietas Design.\nThe Interview details are as follows:\nMode of interview: ${modeOfInterview} \nDate and time: ${interviewdate} ${newStartTime} \nName of the Interviewee: ${candidateName}\n\nDetails For Panelist:\nRequisition ID : ${requisitionId},\nApplication ID : ${applicationId} \n\nRegards, \n${hrRecruiter?.name ?? 'HR Recruiter'} `;
  event.data.guestsCanSeeOtherGuests = false;
  event.data.guestsCanInviteOthers = false;

  try {
    const response = await calendar.events.update({
      calendarId: 'primary',
      eventId: eventId,
      requestBody: event.data,
      conferenceDataVersion: 1,
      sendNotifications: true, //TODO:This is deprecated use sendUpdates="all"
    });
    return {
      hangsOutLink: response.data.hangoutLink,
      id: response.data.id,
    };
  } catch (error) {
    throw error;
  }
}
