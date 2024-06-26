// import { google } from 'googleapis';
import { v4 as uuid } from 'uuid';
import { calendar as googleCalender } from '@googleapis/calendar';
import { convertToKolkataTimestamp } from './functions.utils';

export async function createGoogleMeetEvent(
  auth: any,
  startTime: any,
  endTime: any,
  attendees: Array<Record<string, string>>,
  date: string,
  roundNumber: number,
  designation: string,
  resumeFileKey: { key: string; type: string; name: string },
  // feedbackLink: string,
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
  const interviewStartTime = convertToKolkataTimestamp(interviewStartTimeA) as any;
  const interviewEndTime = convertToKolkataTimestamp(interviewEndTimeA) as any;

  console.log({ interviewEndTime, interviewStartTime })
  const event = {
    summary: 'Interview Schedule',
    location: 'Online',
    description: `You are invited to this Google Meet interview for ${designation} and the round number is ${roundNumber}.`,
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
    attachments: [
      {
        fileUrl: resumeFileKey.key,
        title: `${resumeFileKey.name}.pdf`,
        mimeType: resumeFileKey.type,
      },
    ],
  };
  try {
    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
      conferenceDataVersion: 1,
      sendNotifications: true,//This is deprecated use sendUpdates="all"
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
  const interviewNewStartTime = convertToKolkataTimestamp(interviewNewStartTimeA) as any;
  const interviewNewEndTime = convertToKolkataTimestamp(interviewNewEndTimeA) as any;

  if (event.data.start) {
    event.data.start.dateTime = interviewNewStartTime;
  }
  if (event.data.end) {
    event.data.end.dateTime = interviewNewEndTime;
  }
  event.data.attendees = newAttendees;
  // event.data.description = `You are invited to this Google Meet interview for ${designation} and the round number is ${roundNumber}`;
  event.data.guestsCanSeeOtherGuests = false;
  event.data.guestsCanInviteOthers = false;

  try {
    const response = await calendar.events.update({
      calendarId: 'primary',
      eventId: eventId,
      requestBody: event.data,
      conferenceDataVersion: 1,
      sendNotifications: true,//This is deprecated use sendUpdates="all"
    });

    //   console.log('Event rescheduled: %s', response.data.htmlLink);
    return {
      hangsOutLink: response.data.hangoutLink,
      id: response.data.id,
    };
  } catch (error) {
    //   console.error('Error rescheduling event:', error);
    throw error;
  }
}

export async function cancelGoogleMeetEvent(
  auth: any,
  eventId: any,
) {
  const calendar = googleCalender({ version: 'v3', auth });

  try {
    const response = await calendar.events.delete({
      calendarId: 'primary',
      eventId: eventId,
      sendUpdates: "all",
    });
    return true;
  } catch (error) {
    //   console.error('Error rescheduling event:', error);
    throw error;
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
  resumeFileKey: { key: string; type: string; name: string },
  // feedbackLink: string,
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
  const interviewStartTime = convertToKolkataTimestamp(interviewStartTimeA) as any;
  const interviewEndTime = convertToKolkataTimestamp(interviewEndTimeA) as any;

  console.log({ test: 'WalkIn', interviewEndTime, interviewStartTime })


  const event = {
    summary: 'Interview Schedule',
    // location: 'Walk-In-Interview',
    description: `You are invited to this walk in Interview for ${designation} for the round number ${roundNumber}.`,
    start: {
      dateTime: interviewStartTime,
      timeZone: 'Asia/Kolkata',
    },
    end: {
      dateTime: interviewEndTime,
      timeZone: 'Asia/Kolkata',
    },
    attendees: attendees,
    attachments: [
      {
        fileUrl: resumeFileKey.key,
        title: `${resumeFileKey.name}.pdf`,
        mimeType: resumeFileKey.type,
      },
    ],
    guestsCanSeeOtherGuests: false,
    guestsCanInviteOthers: false,
  };
  try {
    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
      sendNotifications: true,//This is deprecated use sendUpdates="all"
      supportsAttachments: true
    })
    return { id: response.data.id };
  } catch (error) {
    throw error;
  }
}

