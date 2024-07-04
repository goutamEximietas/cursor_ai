import request from 'supertest';
import App from '../app'; // Adjust the path if necessary
import express from 'express';

let app = express();

// global express configuration
app.use(express.json());

describe('Candidate API', () => {
  beforeAll(() => {
    app = App({ app });
  });
  let createdCandidateID: number;
  let existingEmail: string;
  let token =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImF5dXNtYW4ucGFyaWRhQGV4aW1pZXRhcy5kZXNpZ24iLCJuYW1lIjoiYXl1c21hbiIsInJvbGUiOiJIUl9SRUNSVUlURVIiLCJpc1VzZXJWYWxpZCI6dHJ1ZSwiaWF0IjoxNzEwMjM4NTAyLCJleHAiOjE3MTA0MTEzMDJ9.oy6Kb9Cyq770hBbSCuFDpQhhDJ1mCNybCds_28y2XvE';

  // jest.setTimeout(39000);
  // Test creating a new candidate
  test('should create a new candidate', async () => {
    const response = await request(app)
      .post('/candidate')
      .send({
        name: 'John Doe',
        email: 'adadajaoe@example.com',
        phone: { countryCode: '+91', number: '9401233027' },
        location: 'City',
        skills: ['JavaScript', 'Node.js'],
        currentCTC: 50000,
        expectedCTC: 60000,
        noticePeriod: 30,
        experience: 3,
        resumeFileKey: {
          key: 'resume123.pdf',
          type: 'application/pdf',
        },
      })
      .set('Authorization', token);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Candidate added successfully!');
    expect(response.body.data).toHaveProperty('candidateID');
    createdCandidateID = response.body.data.candidateID;
    existingEmail = response.body.data.email;
  });

  //Test for creating candidate and application simultaneously
  test('should create a new candidate and application', async () => {
    const response = await request(app)
      .post('/candidate/orchestrate')
      .send({
        requisitionID: 7, //This Id already approved within my local database
        name: 'John Doe',
        email: 'avcsdsade@example.com',
        phone: { countryCode: '+91', number: '8909676827' },
        location: 'City',
        skills: ['JavaScript', 'Node.js'],
        currentCTC: 50000,
        expectedCTC: 60000,
        noticePeriod: 30,
        experience: 3,
        resumeFileKey: {
          key: 'resume123.pdf',
          type: 'application/pdf',
        },
      })
      .set('Authorization', token);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      'Candidate and Application created successfully!',
    );
  });

  //Test for invalid fields for orchestration layer
  test('Invalid fields for orchestrate layer', async () => {
    const response = await request(app)
      .post('/candidate/orchestrate')
      .send({
        requisitonID: 7, //This Id already approved within my local database
        name: 'John Doe',
      })
      .set('Authorization', token);

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      'Invalid Input or missing required fields',
    );
  });

  //Test for invalid fields
  test('should respond with invalid fields', async () => {
    const response = await request(app)
      .post('/candidate')
      .send({
        name: 'John Doe',
      })
      .set('Authorization', token);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      'Invalid Input or missing required fields',
    );
  });

  // Test getting details of an existing candidate
  test('should get candidate details by ID', async () => {
    const response = await request(app)
      .get(`/candidate/${createdCandidateID}`)
      .set('Authorization', token);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      'Candidate details fetched successfully',
    );
    expect(response.body.data).toHaveProperty('name', 'John Doe');
  });

  // Test for verifying duplicate emails and phone
  test('should get candidate with the input', async () => {
    const response = await request(app)
      .get(`/candidate/${existingEmail}/exists`)
      .set('Authorization', token);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Candidate exists with this input!');
  });

  // Test for ERROR verifying duplicate emails and phone
  test('should not get candidate  with the input', async () => {
    let falseexistingEmail = 'zombie@gmail.com';
    const response = await request(app)
      .get(`/candidate/${falseexistingEmail}/exists`)
      .set('Authorization', token);

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Candidate Does not exist');
  });

  // Test updating an existing candidate
  test('should update an existing candidate', async () => {
    const response = await request(app)
      .put(`/candidate/${createdCandidateID}`)
      .send({
        name: 'Updated John Doe',
        email: 'sdlesadsadra@example.com',
        phone: { countryCode: '+91', number: '9411009016' },
        location: 'Updated City',
        skills: ['JavaScript', 'Node.js', 'React'],
        currentCTC: 60000,
        expectedCTC: 70000,
        noticePeriod: 45,
        experience: 4,
        resumeFileKey: {
          key: 'updated-resume123.pdf',
          type: 'application/pdf',
        },
      })
      .set('Authorization', token);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      'Candidate details updated successfully',
    );
    expect(response.body.data).toHaveProperty('name', 'Updated John Doe');
  });

  //Test for getting invalid fields while updating candidate
  test('should get invalid fields while updating an existing candidate', async () => {
    const response = await request(app)
      .put(`/candidate/${createdCandidateID}`)
      .send({
        name: 'Updated John Doe',
      })
      .set('Authorization', token);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      'Invalid Input or missing required fields',
    );
  });

  // Test getting the downloadable link for the resume
  test('should get the downloadable link for the resume', async () => {
    const response = await request(app)
      .get(`/candidate/${createdCandidateID}/resume`)
      .set('Authorization', token);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Successfully created presigned url');
    // expect(response.body.data).toHaveProperty('url');
  });

  // Cleanup (delete the candidate created during testing)
  afterAll(async () => {
    const response = await request(app)
      .delete(`/candidate/${createdCandidateID}`)
      .set('Authorization', token);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Candidate deleted successfully');
  });
});
