// import { google } from 'googleapis';
// import { createGoogleMeetEvent, rescheduleGoogleMeetEvent } from '../utils/googleMeetFunctions.utils';


// jest.mock('googleapis', () => {
//   const events = {
//     insert: jest.fn(),
//     get: jest.fn(),
//     update: jest.fn(),
//   };
//   return {
//     google: {
//       calendar: jest.fn().mockReturnValue({ events }),
//     },
//   };
// });
  
// describe('Google Calendar API', () => {
//   const mockAuth = 'mockAuth';
//   const mockDate = '2024-05-22';
//   const mockStartTime = '10:00';
//   const mockEndTime = '11:00';
//   const mockAttendees = [{ email: 'attendee@example.com' }];
//   const mockRoundNumber = 1;
//   const mockDesignation = 'Software Engineer';
//   const mockResumeFileKey = { key: 'http://example.com/resume.pdf', type: 'application/pdf', name: 'resume.pdf' };
//   const mockEventId = 'mockEventId';
  
//   afterEach(() => {
//     jest.clearAllMocks();
//   });
  
//   it('should create a Google Meet event', async () => {
//     const mockResponse = {
//       data: {
//         htmlLink: 'http://example.com',
//         id: 'mockEventId',
//         hangoutLink: 'http://hangout.example.com',
//       },
//     };
  
//       (google.calendar({ version: 'v3' }).events.insert as jest.Mock).mockResolvedValue(mockResponse);
  
//       const result = await createGoogleMeetEvent(
//         mockAuth,
//         mockStartTime,
//         mockEndTime,
//         mockAttendees,
//         mockDate,
//         mockRoundNumber,
//         mockDesignation,
//         mockResumeFileKey
//       );
  
//       expect(result).toEqual({
//         hangoutLink: mockResponse.data.hangoutLink,
//         id: mockResponse.data.id,
//       });
  
//       // expect(google.calendar({ version: 'v3' }).events.insert).toHaveBeenCalledWith(
//       //   expect.objectContaining({
//       //     calendarId: 'primary',
//       //     requestBody: expect.objectContaining({
//       //       summary: 'Interview Schedule',
//       //       location: 'Online',
//       //       description: expect.stringContaining('Software Engineer'),
//       //       start: {
//       //         dateTime: expect.any(String),
//       //         timeZone: 'Asia/Kolkata',
//       //       },
//       //       end: {
//       //         dateTime: expect.any(String),
//       //         timeZone: 'Asia/Kolkata',
//       //       },
//       //       attendees: mockAttendees,
//       //       conferenceData: expect.objectContaining({
//       //         createRequest: expect.objectContaining({
//       //           requestId: expect.any(String),
//       //           conferenceSolutionKey: { type: 'hangoutsMeet' },
//       //         }),
//       //       }),
//       //       attachments: [
//       //         {
//       //           fileUrl: mockResumeFileKey.key,
//       //           title: mockResumeFileKey.name,
//       //           mimeType: mockResumeFileKey.type,
//       //         },
//       //       ],
//       //     }),
//       //     conferenceDataVersion: 1,
//       //     sendNotifications: true,
//       //   })
//       // );
//     });
  
//   it('should reschedule a Google Meet event', async () => {
//     const mockEvent = {
//       data: {
//         start: { dateTime: '2024-05-22T10:00:00.000Z' },
//         end: { dateTime: '2024-05-22T11:00:00.000Z' },
//         attendees: [{ email: 'attendee@example.com' }],
//       },
//     };
//     const mockResponse = {
//       data: {
//         htmlLink: 'http://example.com',
//         id: 'mockEventId',
//         hangoutLink: 'http://hangout.example.com',
//       },
//     };
  
//       (google.calendar({ version: 'v3' }).events.get as jest.Mock).mockResolvedValue(mockEvent);
//       (google.calendar({ version: 'v3' }).events.update as jest.Mock).mockResolvedValue(mockResponse);
  
//       const result = await rescheduleGoogleMeetEvent(
//         mockAuth,
//         mockEventId,
//         mockStartTime,
//         mockEndTime,
//         mockDate,
//         mockAttendees
//       );
  
//       expect(result).toEqual({
//         hangsOutLink: mockResponse.data.hangoutLink,
//         id: mockResponse.data.id,
//       });
  
//       expect(google.calendar({ version: 'v3' }).events.get).toHaveBeenCalledWith({
//         calendarId: 'primary',
//         eventId: mockEventId,
//       });
  
//       expect(google.calendar({ version: 'v3' }).events.update).toHaveBeenCalledWith(
//         expect.objectContaining({
//           calendarId: 'primary',
//           eventId: mockEventId,
//           requestBody: expect.objectContaining({
//             start: { dateTime: expect.any(String) },
//             end: { dateTime: expect.any(String) },
//             attendees: mockAttendees,
//             guestsCanSeeOtherGuests: false,
//             guestsCanInviteOthers: false,
//           }),
//           conferenceDataVersion: 1,
//           sendNotifications: true,
//         })
//       );
//     });
  
//   it('should return an error if unable to create an event', async () => {
//     const mockError = new Error('Failed to create event');
//     (google.calendar({ version: 'v3' }).events.insert as jest.Mock).mockRejectedValue(mockError);
  
//       await expect(
//         createGoogleMeetEvent(
//           mockAuth,
//           mockStartTime,
//           mockEndTime,
//           mockAttendees,
//           mockDate,
//           mockRoundNumber,
//           mockDesignation,
//           mockResumeFileKey
//         )
//       ).rejects.toThrow('Failed to create event');
//     });
  
//   it('should return an error if unable to reschedule an event', async () => {
//     const mockError = new Error('Failed to reschedule event');
//     (google.calendar({ version: 'v3' }).events.get as jest.Mock).mockResolvedValue({
//       data: {
//         start: { dateTime: '2024-05-22T10:00:00.000Z' },
//         end: { dateTime: '2024-05-22T11:00:00.000Z' },
//         attendees: [{ email: 'attendee@example.com' }],
//       },
//     });
//     (google.calendar({ version: 'v3' }).events.update as jest.Mock).mockRejectedValue(mockError);
  
//       await expect(
//         rescheduleGoogleMeetEvent(
//           mockAuth,
//           mockEventId,
//           mockStartTime,
//           mockEndTime,
//           mockDate,
//           mockAttendees
//         )
//       ).rejects.toThrow('Failed to reschedule event');
//     });
// });
