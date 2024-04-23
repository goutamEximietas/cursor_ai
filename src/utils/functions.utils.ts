//functions
import ExcelJS, { Worksheet } from 'exceljs';
import { IRequisition } from '../database/models/Requisition.models';
import { applicationStatus, roles, STATUS_VIEW } from './constants.utils';
// import { User } from '../database/models/User.models';
const User = require("../database/models/User.models")
import { envConfiguration } from '../configs/env.config';

export let panelistEmails: any;
export async function fetchPanelistEmails() {
    try {
        const panelists = await User.findAll({
            where: {
                role: 'PANELIST',
            },
            attributes: ['email'],
        });
        panelistEmails = panelists.map((user: any) => user.getDataValue('email'));
    } catch (error) {
        panelistEmails = [];
    }
}

export function getEmailBodyAndSubject(
    response: IRequisition,
    name: String,
    role: string,
) {
    let subject, body;
    if (role !== roles.HIRING_MANAGER) {
        subject = `Review New Requisition - ${response.requisitionID}`;
        body = `
<html>
<style>
    table {
        width: 100%;
        table-layout: auto;
        border-collapse: collapse;
    }
    td {
        padding: 8px;
        border: 1px solid #ddd;
        text-align: left;
    }
</style>
<p>Dear ${name},</p>
<p>A new requisition is created for your review. Below are the high level details for your reference.</p>
<table>
    <tr>
        <td><strong>Requisition ID</strong></td>
        <td>${response.requisitionID}</td>
    </tr>
    <tr>
        <td><strong>Title</strong></td>
        <td>${response.title}</td>
    </tr>
    <tr>
        <td><strong>Business Unit</strong></td>
        <td>${response.businessUnit}</td>
    </tr>
    <tr>
        <td><strong>Submitted By</strong></td>
        <td>${response.createdBy}</td>
    </tr>
    <tr>
        <td><strong>Submitted Date</strong></td>
        <td>${new Date(response.createdAt as any).toLocaleString(undefined, { timeZone: 'Asia/Kolkata' })}</td>
    </tr>
</table>
${envConfiguration.ENVIRONMENT === 'development' ?
                `<p>Please click <a href="https://dev.stovl.co.in/ApprovalFlow/${response.requisitionID}">here</a> to approve/reject.</p><p>-- XceedHire</p>` :
                `<p>Please click <a href="https://xceedhire.eximietasdesign.online/ApprovalFlow/${response.requisitionID}">here</a> to approve/reject.</p><p>-- XceedHire</p>`}
</html>
`;
    } else {
        subject = `Assigned to New Requisition - ${response.requisitionID}`;
        body = `
<html>
<style>
    table {
        width: 100%;
        table-layout: auto;
        border-collapse: collapse;
    }
    td {
        padding: 8px;
        border: 1px solid #ddd;
        text-align: left;
    }
</style>
<p>Dear ${name},</p>
<p>You have been assigned to a new requisition. Below are the high level details for your reference.</p>
<table>
    <tr>
        <td><strong>Requisition ID</strong></td>
        <td>${response.requisitionID}</td>
    </tr>
    <tr>
        <td><strong>Title</strong></td>
        <td>${response.title}</td>
    </tr>
    <tr>
        <td><strong>Business Unit</strong></td>
        <td>${response.businessUnit}</td>
    </tr>
    <tr>
        <td><strong>Submitted By</strong></td>
        <td>${response.createdBy}</td>
    </tr>
    <tr>
        <td><strong>Submitted Date</strong></td>
        <td>${new Date(response.createdAt as any).toLocaleString(undefined, { timeZone: 'Asia/Kolkata' })}</td>
    </tr>
</table>
${envConfiguration.ENVIRONMENT === 'development' ?
                `<p>Please click <a href="https://dev.stovl.co.in/requisitionDetails/${response.requisitionID}">here</a> to see full details.</p><p>-- XceedHire</p>` :
                `<p>Please click <a href="https://xceedhire.eximietasdesign.online/requisitionDetails/${response.requisitionID}">here</a> to see full details.</p><p>-- XceedHire</p>`}
</html>
`;
    }

    return { subject, body };
}
export function compareTimes(time1: string, time2: string) {
    const [hours1, minutes1, seconds1] = time1.split(':').map(Number);
    const [hours2, minutes2, seconds2] = time2.split(':').map(Number);

    if (hours1 !== hours2) {
        return hours1 < hours2;
    } else if (minutes1 !== minutes2) {
        return minutes1 < minutes2;
    } else {
        return seconds1 < seconds2;
    }
}


export async function convertJsonArrayToExcel(jsonArray: any): Promise<any> {
    // Create a new Excel workbook
    const wb = new ExcelJS.Workbook();
    const ws: Worksheet = wb.addWorksheet('Sheet 1'); // Explicitly cast to Worksheet type

    // Write headers
    const headers = Object.keys(jsonArray[0]);
    headers.forEach((header, index) => {
        ws.getCell(1, index + 1).value = header; // Using getCell instead of cell
    });

    // Write data
    jsonArray.forEach((obj: any, rowIndex: any) => {
        headers.forEach((header, colIndex) => {
            const value = obj[header];
            ws.getCell(rowIndex + 2, colIndex + 1).value = value !== null && value !== undefined ? String(value) : ''; // Using getCell instead of cell
        });
    });

    // Create a buffer to store the Excel file
    const buffer = await wb.xlsx.writeBuffer();
    return buffer;
}



export async function createExcelSheet(applications: any[]) {
    try {
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet('Applications');

        // Define headers for application data
        const feedbackHeaders = getFeedbackHeaders(applications);
        const updatedFeedbackHeaders = feedbackHeaders.map(str => str + ' Status');
        const feedbackRemarkHeaders = getFeedbackRemarkHeaders(applications);
        const row1Values = ['Requisition ID','Candidate ID','ApplicationID', 'Name','Email','Phone','Application Status','Skills','Current CTC','Expected CTC','Notice Period','Experience', ...updatedFeedbackHeaders, ...feedbackRemarkHeaders];
        ws.getRow(1).values = row1Values;

        // Set background color of all headers to purple
        ws.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'D3D3D3' } // Light Grey color
        };
        const allColumns = row1Values;
        allColumns.forEach((col, index) => {
            if(col==='Name' || 'Phone' )
                ws.getColumn(index+ 1).width =col.length+10; // Adjust width as needed
            else if(col==='Interview Rounds' || 'Email' || 'Skills')
                ws.getColumn(index+ 1).width =col.length+20;
            else
                ws.getColumn(index+ 1).width =col.length; // Adjust width as needed
        });
        ws.views = [
            {
                state: 'frozen',
                xSplit: 0,
                ySplit: 1, // Freeze the first row
                topLeftCell: 'A2' // Cell below the frozen row
            }
        ];

        
        // Iterate through each application
        applications.forEach((application, rowIndex) => {
            const { applicationID, name, applicationStatus,candidateID,email,phone,skills,currentCTC,expectedCTC,noticePeriod,experience,requisitionID } = application;
            const feedbackValues = getFeedbackValues(application, feedbackHeaders);
            ws.addRow([requisitionID,candidateID,applicationID, name,email,phone.countryCode+phone.number,    STATUS_VIEW?.[applicationStatus] ?? `Round ${applicationStatus.split("-")[0].replace("IIP", "")}-${applicationStatus.split("-")[1].toLowerCase()}`,skills.join(", "),currentCTC,expectedCTC,Number(noticePeriod),experience,...feedbackValues]);
        });

        // Save the workbook to a buffer
        const buffer = await wb.xlsx.writeBuffer();
        return buffer

    } catch (err) {
        return {
            success: false,
            data: null,
            message: 'Error while generating report'
        }
    }
}

// Function to get feedback headers
function getFeedbackHeaders(applications: any[]): string[] {
    const feedbackHeaders = new Set<string>();
    applications.forEach(application => {
        application.Feedbacks.forEach((feedback: any) => {
            feedbackHeaders.add(feedback.dataValues.roundName);
        });
    });
    return [...feedbackHeaders];
}
//Function to get the Feedback Remark Headers
function getFeedbackRemarkHeaders(applications: any[]): string[] {
    const feedbackRemarkHeaders = new Set<string>();
    applications.forEach(application => {
        application.Feedbacks.forEach((feedback: any) => {
            feedbackRemarkHeaders.add(feedback.dataValues.roundName + " Remark");
        });
    });
    return [...feedbackRemarkHeaders];
}

// Helper function to get feedback values for an application
function getFeedbackValues(application: any, feedbackHeaders: string[]): any[] {
    const feedbackValues: any[] = [];
    const feedbacks = application.Feedbacks;
    const feedbackMap = new Map<string, any>();

    // Map feedbacks by roundName
    feedbacks.forEach((feedback: any) => {
        feedbackMap.set(feedback.dataValues.roundName, feedback.dataValues);
    });

    // Populate feedback values array with undefined if feedback is not present for a round
    feedbackHeaders.forEach(header => {
        const feedback = feedbackMap.get(header);
        if (feedback) {
            feedbackValues.push(STATUS_VIEW[feedback.feedbackStatus]); // Put feedbackStatus under roundName
        } else {
            feedbackValues.push(undefined);
        }

        // console.log(STATUS_VIEW[feedback.feedbackStatus]);
    });

    // Add overallRemarks after all feedbackStatus values
    feedbackValues.push(...feedbacks.map((feedback: any) => feedback.overallRemarks));

    return feedbackValues;
}


// export async function createExcelSheetForBU(requisitions: any[]) {
//     // console.log(requisitions)
//     try{
//         const wb = new ExcelJS.Workbook();
//         const ws = wb.addWorksheet('Requisitions');

//         // Define headers for application data
//         // const feedbackHeaders = getFeedbackHeaders(applications);
//         // const updatedFeedbackHeaders = feedbackHeaders.map(str => str + ' Status');
//         // const feedbackRemarkHeaders = getFeedbackRemarkHeaders(applications);
//         const row1Values = ['Requisition ID', 'Title', 'Created On','Created By','Requisition Status','Number Of Applications','Requisition Age (in days)'];
//         ws.getRow(1).values = row1Values;

//         // Set background color of all headers to purple
//         ws.getRow(1).fill = {
//             type: 'pattern',
//             pattern: 'solid',
//             fgColor: { argb: 'D3D3D3' } // Light Grey color
//         };
//         const allColumns = row1Values; 
//         allColumns.forEach((col, index) => {
//             if(col==='Title')
//                 ws.getColumn(index+ 1).width =20; // Adjust width as needed
//             else{
//                 ws.getColumn(index + 1).width =col.length+5; // Adjust width as needed
//             }
//         });
//         ws.views = [
//             {
//                 state: 'frozen',
//                 xSplit: 0,
//                 ySplit: 1, // Freeze the first row
//                 topLeftCell: 'A2' // Cell below the frozen row
//             }
//         ];


//         // Iterate through each application
//         requisitions.forEach((requisition, rowIndex) => {
//             const { requisitionID, title, createdAt,createdBy,requisitionStatus,numberOfApplications,numberOfDaysOpen } = requisition.dataValues;
//             ws.addRow([requisitionID, title, createdAt,createdBy,requisitionStatus,numberOfApplications,Number(numberOfDaysOpen)]);
//         });

//         // Save the workbook to a buffer
//         const buffer = await wb.xlsx.writeBuffer();
//         return buffer
        
//     } catch (err) {
//         return {
//             success: false,
//             data: null,
//             message: 'Error while generating report'
//         }
//     }
// }
export async function createRequisitionExcelSheet(requisitions: any[]) {
    try {
        requisitions.sort((a, b) => a.dataValues.requisitionID - b.dataValues.requisitionID);
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet('Requisitions');
        let maxRounds = 0;
        requisitions.forEach(requisition => {
            if (requisition.dataValues.interviewRounds.length > maxRounds) {
                maxRounds = requisition.dataValues.interviewRounds.length;
            }
        });

        // Define headers for requisition data
        const row1Values = ['RequisitionID', 'Title', 'Requisition Status', 'createdAt', 'Active days', 'No of applications', 'Number of screen_selected', 'No of interview rounds'];
        for (let i = 1; i <= maxRounds; i++) {
            row1Values.push(`Round ${i} cleared`);
        }
        row1Values.push('Offered','Join status');
        ws.getRow(1).values = row1Values;

        ws.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'D3D3D3' }
        };

        // Adjust column widths
        const allColumns = row1Values;
        allColumns.forEach((col, index) => {
            if (col === 'Title') {
                ws.getColumn(index + 1).width = 40; // Adjust width as needed
            } else {
                ws.getColumn(index + 1).width = col.length + 5; // Adjust width as needed
            }
        });
        ws.views = [
            {
                state: 'frozen',
                xSplit: 0,
                ySplit: 1,
                topLeftCell: 'A2'
            }
        ];
        // Iterate through each requisition
        requisitions.forEach(async(requisition, rowIndex) => {
            const { requisitionID, title, requisitionStatus, createdAt, numberOfApplications, noOfSelected, interviewRounds,applicationData,offered } = requisition.dataValues;
            const days = getDaysDifference(createdAt);
            const roundNumber = interviewRounds.length
            const lowerRequisitionStatus=requisitionStatus.toLowerCase();
            const rowData = [requisitionID, title, lowerRequisitionStatus, createdAt, days, numberOfApplications, noOfSelected, roundNumber];

            // Fill in interview round data dynamically
            for (let i = 1; i <= maxRounds; i++) {
                if (i <= roundNumber) {
                    let selectedApplicationsCount = 0;
                    applicationData.forEach((application: any) => {
                        if (application.applicationStatus === `IIP${i}-SELECTED`) {
                            selectedApplicationsCount++;
                        }
                    });
                    rowData.push(selectedApplicationsCount);
                }
                else
                    rowData.push("N/A")
            }
            let joinStatus="No"
            applicationData.forEach((application:any)=>{
                if(application.applicationStatus===applicationStatus.JOINED)
                    joinStatus="yes"
            })
            rowData.push(offered,joinStatus)

            ws.addRow(rowData);
        });

        // Save the workbook to a buffer
        const buffer = await wb.xlsx.writeBuffer();
        return buffer;
    } catch (err) {
        return {
            success: false,
            data: null,
            message: 'Error while generating requisition report'
        };
    }
}

function getDaysDifference(createdAt: any) {
    const createdAtDate = new Date(createdAt);
    const currentDate = new Date();
    const timeDifference = currentDate.getTime() - createdAtDate.getTime();
    const daysDifference = Math.floor(timeDifference / (1000 * 60 * 60 * 24));

    return daysDifference;
}
