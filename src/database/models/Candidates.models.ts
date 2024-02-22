import { UUID } from "crypto"

export interface Candidates{
    candidateID?: UUID;
    name?: string;
    email?: string;
    phone?: object;
    currentCTC?: number;
    expectedCTC?: number;
    noticePeriod?: number;
    resumeFileKey?: string;
    isValid?: boolean;
    createdAt?: string
    updatedAt?: string;
    createdBy?: string;
}