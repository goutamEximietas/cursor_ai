import request from 'supertest';
import App from '../app'; // Adjust the path if necessary
import express from 'express';

let app = express();

// global express configuration
app.use(express.json());

describe('Application API', () => {
  beforeAll(() => {
    app = App({ app });
  });
  afterEach(async () => {});
  // HR_RECRUITER
  // let token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImdhbmVzaC5iZWhlcmFAZXhpbWlldGFzLmRlc2lnbiIsIm5hbWUiOiJHYW5lc2ggQmVoZXJhIiwicm9sZSI6IkhSX1JFQ1JVSVRFUiIsImlzVXNlclZhbGlkIjp0cnVlLCJpYXQiOjE3MTA0MTc3NjIsImV4cCI6MTcxMDU5MDU2Mn0.suoEw2Nt0EOlK8ZHCQ5oRlou9T0LtqzuPBEI44dug8k'
  // HR_MANAGER
  // let token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImdhbmVzaC5iZWhlcmFAc3RvdmwuaW8iLCJuYW1lIjoiR2FuZXNoIEJlaGVyYSIsInJvbGUiOiJISVJJTkdfTUFOQUdFUiIsImlzVXNlclZhbGlkIjp0cnVlLCJpYXQiOjE3MTA0MTc3ODcsImV4cCI6MTcxMDU5MDU4N30.3vBg9lwOeClZT3PGjtdkwjeTBvapFXzK5lAO-PBrNhY';
  let token =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImdhbmVzaC5iZWhlcmFAZXhpbWlldGFzLmRlc2lnbiIsIm5hbWUiOiJHYW5lc2ggQmVoZXJhIiwicm9sZSI6IkhJUklOR19NQU5BR0VSIiwiaXNVc2VyVmFsaWQiOnRydWUsImlhdCI6MTcxMDQxNzc2MiwiZXhwIjoxNzEwNTkwNTYyfQ.SoOjHvip5Kox6yRabsdJv0VZdhmrIs9RIi2si3_YwKQ';
  // Unauthorized Access
  test('Unauthorized Access: No Authorization Token', async () => {
    const response = await request(app).post('/application').send({
      requisitionID: 1,
      candidateID: 1,
    });
    expect(response.status).toBe(401);
  });
  // Test creating a new Application
  test('Create a new application', async () => {
    const response = await request(app)
      .post('/application')
      .send({
        requisitionID: 1,
        candidateID: 3,
      })
      .set('Authorization', token);
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Application created successfully');
  });
  // Test for the Hiring manager will try it or any other having token try this one
  test('Create a new application other than hr recruiter', async () => {
    const response = await request(app)
      .post('/application')
      .send({
        requisitionID: 1,
        candidateID: 3,
      })
      .set('Authorization', token);
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      'You are not a Authenticate User to access things',
    );
  });
  // Test for the same candidate exists for the same requisition
  test('Create a new application having the candidate in one requisition', async () => {
    const response = await request(app)
      .post('/application')
      .send({
        requisitionID: 1,
        candidateID: 1,
      })
      .set('Authorization', token);
    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Validation error');
  });
  // Test for Missing fields
  test('Missing Fields in application post', async () => {
    const response = await request(app)
      .post('/application')
      .send({})
      .set('Authorization', token);
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Missing fields');
  });
  // Test for invalid requisition id
  test('Invalid Requisition id', async () => {
    const response = await request(app)
      .post('/application')
      .send({
        requisitionID: 2,
        candidateID: 1,
      })
      .set('Authorization', token);

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Error in fetching requisition details');
  });
  // Test for some invalid candidate id
  test('invalid candidate id', async () => {
    const response = await request(app)
      .post('/application')
      .send({
        requisitionID: 1,
        candidateID: 2,
      })
      .set('Authorization', token);

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Error in reading candidate details');
  });
  // PATCH /application
  // Test for missing fields
  test('Missing Fields in application patch', async () => {
    const response = await request(app)
      .patch('/application')
      .send({})
      .set('Authorization', token);
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Missing Fields');
  });
  // Test for status provided is not valid
  test('Invalid Status', async () => {
    const response = await request(app)
      .patch('/application')
      .send({
        applicationID: 6,
        status: 'TO',
      })
      .set('Authorization', token);
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Invalid Status');
  });
  // Test for Successfully Patch the Application status
  test('Successfully Patch the Application status', async () => {
    const response = await request(app)
      .patch('/application')
      .send({
        applicationID: 6,
        status: 'SCREEN_SELECT',
      })
      .set('Authorization', token);
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Updated successfully');
  });
  // Test for unauthorized access
  test('unauthorized access for other than hiring manager and hr recruiter', async () => {
    const response = await request(app)
      .patch('/application')
      .send({
        applicationID: 6,
        status: 'SCREEN_SELECT',
      })
      .set('Authorization', token);
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Unauthorized to this route');
  });
  // GET /application/:applicationID
  // Test for missing parameter
  test('Missing parameter', async () => {
    const response = await request(app)
      .get('/application/')
      .set('Authorization', token);
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Parameter application id is missing');
  });
  // Test for not having a application with the given id
  test('Applications with not having the id', async () => {
    const response = await request(app)
      .get('/application/4')
      .set('Authorization', token);
    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Unable to read application');
  });
  // Test for having a application with the given id
  test('Application with the given id', async () => {
    const response = await request(app)
      .get('/application/1')
      .set('Authorization', token);
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Application fetched Successfully');
  });
  // Test for unauthorized access
  test('Unauthorized access to different hr recruiter,panelist and hr manager', async () => {
    const response = await request(app)
      .get('/application/1')
      .set('Authorization', token);
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      'You are a unauthorized Person to access this route',
    );
  });
  // GET application/:applicationID/interviews
  // Test for missing parameter
  test('Missing parameter', async () => {
    const response = await request(app)
      .get('/application//interviews')
      .set('Authorization', token);
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('id is not provided');
  });
  // Test for not having a application with the given id
  test('Applications with not having the id', async () => {
    const response = await request(app)
      .get('/application/4/interviews')
      .set('Authorization', token);
    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      'Unable to fetch the application details',
    );
  });
  // Test for having a application with the given id
  test('Application with the given id', async () => {
    const response = await request(app)
      .get('/application/1/interviews')
      .set('Authorization', token);
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Interviews fetched successfully');
  });
  // Test for unauthorized access
  test('Unauthorized access to different hr recruiter,hr manager', async () => {
    const response = await request(app)
      .get('/application/1/interviews')
      .set('Authorization', token);
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Unauthorized to access this route');
  });
});
