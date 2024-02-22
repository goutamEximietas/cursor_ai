// export interface Requisition {
//   id?: string;
//   name?: string;
// }
interface interviewRoundInterface {
  name?: string;
  interviewers?: string[];
}

export interface Requisition {
  requisitionID?: string;
  jobDescription?: string;
  band?: string;
  grade?: string;
  title?: string;
  skills?: string[];
  businessUnit?: string;
  panelists?: string[];
  interviewRounds?: interviewRoundInterface[];
  location?: string;
  hrRecruiter?: string;
  requisitionStatus?: "INITIATED"|"PENDING"|"APPROVED"|"HR_RECRUITER_ASSIGNED"|"REJECTED"|"DELETED";
  hrApprovalStatus?: "PENDING"|"APPROVED"|"REJECTED";
  buApprovalStatus?: "PENDING"|"APPROVED"|"REJECTED";
  financeApprovalStatus?: "PENDING"|"APPROVED"|"REJECTED";
  createdAt?: string;
  createdBy?: string;
}
