import { UUID } from "crypto"

export interface Candidates{
    candidateID?: UUID;
    name?: string;
    email?: string;
    phone?: string;
    currentCTC?: string;
    expectedCTC?: string;
    noticePeriod?: number;
    resumeFileKey?: string;
    isValid?: boolean;
    createdAt?: string
    updatedAt?: string;
    createdBy?: string;
}