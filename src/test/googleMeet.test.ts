// import { calendar as googleCalendar } from '@googleapis/calendar';
// import {
//   createGoogleMeetEvent,
//   rescheduleGoogleMeetEvent,
//   cancelGoogleMeetEvent,
//   googleCalenderEventForWalkInInterview,
// } from '../utils/googleMeetFunctions.utils';

// jest.mock('@googleapis/calendar', () => {
//   const events = {
//     insert: jest.fn(),
//     get: jest.fn(),
//     update: jest.fn(),
//     delete: jest.fn(),
//   };
//   return {
//     calendar: jest.fn().mockReturnValue({ events }),
//   };
// });

// describe('Google Calendar API', () => {
//   const mockAuth = 'mockAuth';
//   const mockDate = '2024-05-22';
//   const mockStartTime = '10:00';
//   const mockEndTime = '11:00';
//   const mockAttendees = [{ email: 'example@gmail.com' }];
//   const mockRoundNumber = 1;
//   const mockDesignation = 'Node js developer';
//   const mockResumeFileKey = {
//     key: 'http://example.com/resume.pdf',
//     type: 'application/pdf',
//     name: 'resume.pdf',
//   };
//   const mockEventId = 'mockeventId';
//   const mockFeedbackLink = 'https://feedback.com'
//   const mockTitle = 'title',
//   c

//   afterEach(() => {
//     jest.clearAllMocks();
//   });

//   it('should create a google Meet event', async () => {
//     const mockResponse = {
//       data: {
//         htmlLink: 'http://exp.com',
//         id: 'mockeventId',
//         hangoutLink: 'http://expo.com',
//       },
//     };
//     (
//       googleCalendar({ version: 'v3' }).events.insert as jest.Mock
//     ).mockResolvedValue(mockResponse);

//     const result = await createGoogleMeetEvent(
//       mockAuth,
//       mockStartTime,
//       mockEndTime,
//       mockAttendees,
//       mockDate,
//       mockRoundNumber,
//       mockDesignation,
//       mockResumeFileKey,
//       // mockFeedbackLink
//     );

//     expect(result).toEqual({
//       hangoutLink: mockResponse.data.hangoutLink,
//       id: mockResponse.data.id,
//     });
//   });

//   it('should reschedule a google meet event', async () => {
//     const mockEvent = {
//       data: {
//         start: { dateTime: '2024-05-22T10:00:00.000Z' },
//         end: { dateTime: '2024-05-22T11:00:00.000Z' },
//         attendees: [{ email: 'attendee@example.com' }],
//       },
//     };
//     const mockResponse = {
//       data: {
//         htmlLink: 'http://exp.com',
//         id: 'mockeventId',
//         hangoutLink: 'http://rgt.com',
//       },
//     };

//     (
//       googleCalendar({ version: 'v3' }).events.get as jest.Mock
//     ).mockResolvedValue(mockEvent);
//     (
//       googleCalendar({ version: 'v3' }).events.update as jest.Mock
//     ).mockResolvedValue(mockResponse);

//     const result = await rescheduleGoogleMeetEvent(
//       mockAuth,
//       mockEventId,
//       mockStartTime,
//       mockEndTime,
//       mockDate,
//       mockAttendees,
//     );

//     expect(result).toEqual({
//       hangsOutLink: mockResponse.data.hangoutLink,
//       id: mockResponse.data.id,
//     });
//   });

//   it('should cancel the calendar event', async () => {
//     const mockResponse = true;

//     (
//       googleCalendar({ version: 'v3' }).events.delete as jest.Mock
//     ).mockResolvedValue(mockResponse);

//     const response = await cancelGoogleMeetEvent(mockAuth, mockEventId);

//     expect(response).toEqual(true);
//   });

//   it('should create a calendar event without any googlemeet link', async () => {
//     const mockResponse = {
//       data: {
//         id: 'mockeventId',
//       },
//     };

//     (
//       googleCalendar({ version: 'v3' }).events.insert as jest.Mock
//     ).mockResolvedValue(mockResponse);

//     const result = await googleCalenderEventForWalkInInterview(
//       mockAuth,
//       mockStartTime,
//       mockEndTime,
//       mockAttendees,
//       mockDate,
//       mockRoundNumber,
//       mockDesignation,
//       mockResumeFileKey,
//       // mockFeedbackLink
//     );

//     expect(result).toEqual({
//       id: mockResponse.data.id,
//     });
//   });

//   it('should throw error while unable to create a google meet', async () => {
//     const mockError = new Error('Failed to create a google meet event');
//     (
//       googleCalendar({ version: 'v3' }).events.insert as jest.Mock
//     ).mockRejectedValue(mockError);
//     await expect(
//       createGoogleMeetEvent(
//         mockAuth,
//         mockStartTime,
//         mockEndTime,
//         mockAttendees,
//         mockDate,
//         mockRoundNumber,
//         mockDesignation,
//         mockResumeFileKey,
//         // mockFeedbackLink
//       ),
//     ).rejects.toThrow('Failed to create a google meet event');
//   });

//   it('should throw error while unable to reschedule a google meet', async () => {
//     const mockError = new Error('Failed to reschedule event');
//     (
//       googleCalendar({ version: 'v3' }).events.get as jest.Mock
//     ).mockResolvedValue({
//       data: {
//         start: { dateTime: '2024-05-22T10:00:00.000Z' },
//         end: { dateTime: '2024-05-22T11:00:00.000Z' },
//         attendees: [{ email: 'attendee@example.com' }],
//       },
//     });
//     (
//       googleCalendar({ version: 'v3' }).events.update as jest.Mock
//     ).mockRejectedValue(mockError);
//     await expect(
//       rescheduleGoogleMeetEvent(
//         mockAuth,
//         mockEventId,
//         mockStartTime,
//         mockEndTime,
//         mockDate,
//         mockAttendees,
//       ),
//     ).rejects.toThrow('Failed to reschedule event');
//   });

//   it('should throw error while unable to cancel a calendar event', async () => {
//     const mockError = new Error('Failed to cancel the calendar event');
//     (
//       googleCalendar({ version: 'v3' }).events.delete as jest.Mock
//     ).mockRejectedValue(mockError);
//     await expect(cancelGoogleMeetEvent(mockAuth, mockEventId)).rejects.toThrow(
//       'Failed to cancel the calendar event',
//     );
//   });

//   it('should throw error while unable to create a walkin calendar event', async () => {
//     const mockError = new Error('Failed to to create a walkin calendar event');
//     (
//       googleCalendar({ version: 'v3' }).events.insert as jest.Mock
//     ).mockRejectedValue(mockError);
//     await expect(
//       googleCalenderEventForWalkInInterview(
//         mockAuth,
//         mockStartTime,
//         mockEndTime,
//         mockAttendees,
//         mockDate,
//         mockRoundNumber,
//         mockDesignation,
//         mockResumeFileKey,
//         // mockFeedbackLink
//       ),
//     ).rejects.toThrow('Failed to to create a walkin calendar event');
//   });
// });
