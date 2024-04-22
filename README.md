
# Project Title: XceedHire Backend
# Overview

Welcome to the XceedHire Backend! This backend code is designed to power the internal operations of xceedHire hiring portal. It provides robust functionality to manage job requisitions, candidate & application data, interviews and collaboration among panelists teams along with other higher order authorities in the organization.


## Features

- Role based User login
An user can login and access the features based upon its role (e.g Hiring manager, Hr recruiter, Bu owner, Finance, Head hr, Panelists)
- Creating a job requisition
An user except panelist role, can create a job requisition by providing necessary details like band, grade, title, panelists etc.
- Reading job requisitions
An user based upon its role can read all requisitions or details of a specific requisition. You can also filter requisitions according to the some specific fields like dates, requisition status and business units.
- Updating the requisition status and assigning Hr recruiter
An user having role Head hr, Finance and Bu owner can only update their specific approval status. While Head HR is able to assign the recuriter to a requisition after all the required approval
- Updating and deleting a requisition
An user based upon its role can update and do soft deletion of a job requisition.

- Creating a candidate
An user having role hr-recruiter can create a candidate profile by providing necessary details.
- Reading candidate
An user can read a specific as well as all candidates with pagination depending on its role. You can also filter candidates according to the some specific fields like notice period, minimum and maximum experience, candidateID.
- updating and deleting a candidate
An user having hr recruiter role can update and do soft deletion of a candidate.
- Simultaneous creation of candidate and application.
An hr recruiter assigned to a partcular requisition can create a new candidate profile as well as an application by providing requisitionID and other details of candidate.

- Creating an application
A Hr recruiter assigned to a particular requisition can create an application by providing the requisitionID and candidateID.
- Reading applications
An user can read details of a single application as well as all application details includes the filter feature.
- Update the application status
An user based on its role (e.g Head hr , Hr recruiter) can update the application staus within different states that includes SCREEN SELECT,Dynamic interview rounds cleared states(e.g IIP1_SELECT), JOINED, OFFERED, DIDNOT JOINED, REJECTED etc
- Reading Interviews of an application
An user can read all interviews of a single application.

- Schedule an interview
The Hr recruiter can scheule an interview by specifying panelists and sending them interview details along with interview link. The number of interviews is limited to the number rounds mentioned in the requisition details
- Reading interviews
An user based on its role can read a specific and all interviews. A panelist assigned to an interview can read that interview details.
- Updating the feedback
A panelist can update the feedbacks for a particular interview round of a specific application.
- Reading feedbacks
An user can read feedbacks for a particular interviews.

- Reading reports
HeadHr and finance can check all the requisition reports where as other roles except Panelist, can view requisition of their department or on which they are assigned.


## Getting started

First, clone the remote repository :

```bash
  https://github.com/eximietasdesign/xceedhire-backend.git
```
Then change branch from main to dev:

```bash
  git checkout dev
```

To run the backend

```bash
  npm run dev
```

